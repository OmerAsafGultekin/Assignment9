import mongoose from "mongoose";
import http from "node:http";
import jwt from "jsonwebtoken";
import app from "./server.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { User } from "./models/User.js";

const PORT = 3001;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@example.com").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = { ...options.headers };
  let body = options.body;
  if (body && typeof body === "object" && !(body instanceof String)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    body,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }

  return {
    status: res.status,
    headers: res.headers,
    data: json,
  };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  console.log("Starting Assignment 11 test suite...");

  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.syncIndexes(), Book.syncIndexes(), User.syncIndexes()]);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Test server running on ${BASE_URL}`);

  try {
    // 1. Unauthenticated requests return 401 + WWW-Authenticate: Bearer
    const unauthMe = await request("/api/me");
    assert(unauthMe.status === 401, "GET /api/me without token should return 401");
    assert(
      unauthMe.headers.get("www-authenticate") === "Bearer",
      "401 should include WWW-Authenticate: Bearer"
    );

    const unauthBooks = await request("/api/books");
    assert(unauthBooks.status === 401, "GET /api/books without token should return 401");

    // 2. Registration: role ignored, 409 duplicate, 400 validation (72-byte limit)
    const uniqueEmail = `user_${Date.now()}@example.com`;
    const regOk = await request("/api/auth/register", {
      method: "POST",
      body: { email: uniqueEmail, password: "Password123!", role: "admin" },
    });
    assert(regOk.status === 201, "Registration should return 201");
    assert(regOk.data.role === "user", "Registration must ignore role and create user");
    assert(!("passwordHash" in regOk.data), "Response must not contain passwordHash");

    const regDup = await request("/api/auth/register", {
      method: "POST",
      body: { email: uniqueEmail, password: "Password123!" },
    });
    assert(regDup.status === 409, "Duplicate email should return 409");

    const reg73Bytes = await request("/api/auth/register", {
      method: "POST",
      body: { email: `long_${Date.now()}@example.com`, password: "a".repeat(73) },
    });
    assert(reg73Bytes.status === 400, "Password > 72 bytes should return 400");

    // 3. Login: identical 401 for unknown email and wrong password
    const badEmail = await request("/api/auth/login", {
      method: "POST",
      body: { email: "nobody@example.com", password: "Password123!" },
    });
    const badPass = await request("/api/auth/login", {
      method: "POST",
      body: { email: "alice@example.com", password: "WrongPassword!" },
    });
    assert(badEmail.status === 401 && badPass.status === 401, "Bad login should return 401");
    assert(
      badEmail.headers.get("www-authenticate") === "Bearer" &&
        badPass.headers.get("www-authenticate") === "Bearer",
      "Login 401 must include WWW-Authenticate: Bearer"
    );
    assert(
      JSON.stringify(badEmail.data) === JSON.stringify(badPass.data),
      "Unknown email and wrong password must produce identical 401 JSON"
    );

    // 4. Login as Alice, Bob, and Admin
    const aliceLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ALICE@example.com", password: SEED_PASSWORD },
    });
    assert(aliceLogin.status === 200 && aliceLogin.data.token, "Alice login should succeed case-insensitively");
    const aliceToken = aliceLogin.data.token;

    const bobLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "bob@example.com", password: SEED_PASSWORD },
    });
    assert(bobLogin.status === 200 && bobLogin.data.token, "Bob login should succeed");
    const bobToken = bobLogin.data.token;

    const adminLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    assert(adminLogin.status === 200 && adminLogin.data.token, "Admin login should succeed");
    const adminToken = adminLogin.data.token;

    // 5. GET /api/me
    const meRes = await request("/api/me", {
      headers: { Authorization: `Bearer ${aliceToken}` },
    });
    assert(meRes.status === 200 && meRes.data.email === "alice@example.com", "GET /api/me should return Alice");

    // 6. Tampered and expired tokens -> 401
    const parts = aliceToken.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ sub: aliceLogin.data.user.id, role: "admin" })
    ).toString("base64url");
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
    const tamperedRes = await request("/api/me", {
      headers: { Authorization: `Bearer ${tamperedToken}` },
    });
    assert(tamperedRes.status === 401, "Tampered token should return 401");

    const expiredToken = jwt.sign(
      { sub: aliceLogin.data.user.id, role: "user" },
      process.env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: "-1s" }
    );
    const expiredRes = await request("/api/me", {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert(expiredRes.status === 401, "Expired token should return 401");

    // 7. Book ownership isolation & owner in body ignored
    const aliceBooks = await request("/api/books", {
      headers: { Authorization: `Bearer ${aliceToken}` },
    });
    assert(aliceBooks.status === 200 && aliceBooks.data.length > 0, "Alice should have books");
    const aliceBookId = aliceBooks.data[0].id;

    const bobReadsAliceBook = await request(`/api/books/${aliceBookId}`, {
      headers: { Authorization: `Bearer ${bobToken}` },
    });
    assert(bobReadsAliceBook.status === 404, "Bob accessing Alice's book must return 404");

    const bobDeletesAliceBook = await request(`/api/books/${aliceBookId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${bobToken}` },
    });
    assert(bobDeletesAliceBook.status === 404, "Bob deleting Alice's book must return 404");

    const authorsRes = await request("/api/authors", {
      headers: { Authorization: `Bearer ${aliceToken}` },
    });
    const authorId = authorsRes.data[0].id;

    const createWithSpoofedOwner = await request("/api/books", {
      method: "POST",
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: {
        owner: bobLogin.data.user.id,
        title: `Owned By Alice ${Date.now()}`,
        author: authorId,
        year: 2020,
        genre: "fiction",
      },
    });
    assert(createWithSpoofedOwner.status === 201, "POST /api/books should return 201");
    assert(
      createWithSpoofedOwner.data.owner === aliceLogin.data.user.id,
      "Created book owner must be authenticated user, ignoring body owner"
    );
    await request(`/api/books/${createWithSpoofedOwner.data.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${aliceToken}` },
    });

    // 8. Admin-only author PATCH/DELETE (403 for user, 204/409 for admin)
    const userCreateAuthor = await request("/api/authors", {
      method: "POST",
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: { name: `Temp Author ${Date.now()}`, born: 1975 },
    });
    assert(userCreateAuthor.status === 201, "Regular user can create author");
    const tempAuthorId = userCreateAuthor.data.id;

    const userDeleteAuthor = await request(`/api/authors/${tempAuthorId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${aliceToken}` },
    });
    assert(userDeleteAuthor.status === 403, "Regular user deleting author must return 403");

    const adminPatchAuthor = await request(`/api/authors/${tempAuthorId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { born: 1976 },
    });
    assert(adminPatchAuthor.status === 200 && adminPatchAuthor.data.born === 1976, "Admin can patch author");

    const adminDeleteAuthor = await request(`/api/authors/${tempAuthorId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminDeleteAuthor.status === 204, "Admin can delete unused author");

    // 9. Stats isolation
    const aliceStats = await request("/api/stats", {
      headers: { Authorization: `Bearer ${aliceToken}` },
    });
    const bobStats = await request("/api/stats", {
      headers: { Authorization: `Bearer ${bobToken}` },
    });
    assert(aliceStats.status === 200 && bobStats.status === 200, "Stats should return 200");
    assert(
      JSON.stringify(aliceStats.data) !== JSON.stringify(bobStats.data),
      "Alice and Bob should have different user-scoped stats"
    );

    // Clean up test user
    await User.deleteOne({ email: uniqueEmail });

    console.log("ALL ASSIGNMENT 11 TESTS PASSED SUCCESSFULLY!");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

runTests().catch((err) => {
  console.error("Test suite failed:", err);
  process.exit(1);
});
