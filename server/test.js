import mongoose from "mongoose";
import http from "node:http";
import app from "./server.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const PORT = 3001;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = { ...options.headers };
  if (options.body && typeof options.body === "object" && !(options.body instanceof String)) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(url, {
    ...options,
    headers,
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
  console.log("Starting test suite...");

  // Connect to DB and ensure indexes
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);

  // Start HTTP server on test port
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Test server running on ${BASE_URL}`);

  try {
    // 1. GET /api/authors
    console.log("Testing GET /api/authors...");
    const resAuthors = await request("/api/authors");
    assert(resAuthors.status === 200, "Authors should return 200");
    assert(Array.isArray(resAuthors.data), "Authors data should be an array");
    assert(resAuthors.data.length >= 4, "Should have at least 4 authors from seed");
    const testAuthor = resAuthors.data[0];
    assert(testAuthor.id && !testAuthor._id && !testAuthor.__v, "Author should have id and no _id/__v");

    // 2. GET /api/authors/:id
    console.log("Testing GET /api/authors/:id...");
    const resAuthorById = await request(`/api/authors/${testAuthor.id}`);
    assert(resAuthorById.status === 200, "Get author by id should return 200");
    assert(resAuthorById.data.name === testAuthor.name, "Author name should match");

    const resAuthorMalformed = await request("/api/authors/invalid-id-123");
    assert(resAuthorMalformed.status === 400, "Malformed author id should return 400");

    const fakeObjectId = "507f1f77bcf86cd799439011";
    const resAuthorNotFound = await request(`/api/authors/${fakeObjectId}`);
    assert(resAuthorNotFound.status === 404, "Nonexistent author id should return 404");

    // 3. POST /api/authors
    console.log("Testing POST /api/authors...");
    const uniqueAuthorName = `Test Author ${Date.now()}`;
    const resCreateAuthor = await request("/api/authors", {
      method: "POST",
      body: { name: uniqueAuthorName, born: 1980 },
    });
    assert(resCreateAuthor.status === 201, "POST author should return 201");
    assert(resCreateAuthor.headers.get("location")?.includes("/api/authors/"), "Should include Location header");
    const createdAuthorId = resCreateAuthor.data.id;

    // Duplicate author name -> 409
    const resDupAuthor = await request("/api/authors", {
      method: "POST",
      body: { name: uniqueAuthorName },
    });
    assert(resDupAuthor.status === 409, "Duplicate author should return 409");

    // Invalid author body -> 400 with details
    const resInvalidAuthor = await request("/api/authors", {
      method: "POST",
      body: { name: "", born: 999 },
    });
    assert(resInvalidAuthor.status === 400, "Invalid author should return 400");
    assert(Array.isArray(resInvalidAuthor.data.details), "Details should be an array");

    // 4. PATCH /api/authors/:id
    console.log("Testing PATCH /api/authors/:id...");
    const resPatchAuthor = await request(`/api/authors/${createdAuthorId}`, {
      method: "PATCH",
      body: { born: 1985 },
    });
    assert(resPatchAuthor.status === 200, "PATCH author should return 200");
    assert(resPatchAuthor.data.born === 1985, "Author born year should be updated");

    // 5. DELETE /api/authors/:id without books -> 204
    console.log("Testing DELETE /api/authors/:id (no books)...");
    const resDeleteAuthor = await request(`/api/authors/${createdAuthorId}`, {
      method: "DELETE",
    });
    assert(resDeleteAuthor.status === 204, "DELETE author without books should return 204");

    // DELETE author with books -> 409
    const resDeleteSeedAuthor = await request(`/api/authors/${testAuthor.id}`, {
      method: "DELETE",
    });
    assert(resDeleteSeedAuthor.status === 409, "DELETE author with books should return 409");

    // 6. GET /api/books (filtering, pagination, X-Total-Count)
    console.log("Testing GET /api/books...");
    const resBooks = await request("/api/books");
    assert(resBooks.status === 200, "GET books should return 200");
    assert(Array.isArray(resBooks.data), "Books data should be an array");
    const totalCount = parseInt(resBooks.headers.get("x-total-count"), 10);
    assert(!isNaN(totalCount) && totalCount >= 8, "X-Total-Count header should be >= 8");

    const sampleBook = resBooks.data[0];
    assert(sampleBook.id && !sampleBook._id && !sampleBook.__v, "Book should have id and no _id/__v");
    assert(sampleBook.author && sampleBook.author.id && sampleBook.author.name, "Author should be populated");

    // Combined query params
    const resBooksQuery = await request("/api/books?genre=fiction&limit=2&page=1");
    assert(resBooksQuery.status === 200, "GET books with query should return 200");
    assert(resBooksQuery.data.length <= 2, "Limit 2 should return at most 2 books");
    assert(resBooksQuery.headers.get("x-total-count") !== null, "X-Total-Count should exist");

    // Invalid query parameter
    const resBooksBadQuery = await request("/api/books?invalidParam=123");
    assert(resBooksBadQuery.status === 400, "Invalid query param should return 400");

    const resBooksRepeated = await request("/api/books?genre=fiction&genre=science");
    assert(resBooksRepeated.status === 400, "Repeated query param should return 400");

    // 7. GET /api/books/:id
    console.log("Testing GET /api/books/:id...");
    const resBookById = await request(`/api/books/${sampleBook.id}`);
    assert(resBookById.status === 200, "GET book by id should return 200");
    assert(resBookById.data.title === sampleBook.title, "Book title should match");

    const resBookMalformed = await request("/api/books/123-bad-id");
    assert(resBookMalformed.status === 400, "Malformed book id should return 400");

    const resBookNotFound = await request(`/api/books/${fakeObjectId}`);
    assert(resBookNotFound.status === 404, "Nonexistent book id should return 404");

    // 8. POST /api/books
    console.log("Testing POST /api/books...");
    const newBookTitle = `Unique Test Book ${Date.now()}`;
    const resCreateBook = await request("/api/books", {
      method: "POST",
      body: {
        title: newBookTitle,
        author: testAuthor.id,
        year: 2020,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["test", "e2e"],
      },
    });
    assert(resCreateBook.status === 201, "POST book should return 201");
    assert(resCreateBook.headers.get("location")?.includes("/api/books/"), "Should include Location header");
    assert(resCreateBook.data.author.name === testAuthor.name, "Populated author name should match");
    const createdBookId = resCreateBook.data.id;

    // Duplicate book (same title and author) -> 409
    const resDupBook = await request("/api/books", {
      method: "POST",
      body: {
        title: newBookTitle,
        author: testAuthor.id,
        year: 2021,
      },
    });
    assert(resDupBook.status === 409, "Duplicate book should return 409");

    // Duplicate book with case insensitivity (collation test) -> 409
    const resDupBookCase = await request("/api/books", {
      method: "POST",
      body: {
        title: newBookTitle.toLowerCase(),
        author: testAuthor.id,
        year: 2021,
      },
    });
    assert(resDupBookCase.status === 409, "Case-insensitive duplicate book should return 409");

    // Unread book with rating -> 400 with details
    const resUnreadRating = await request("/api/books", {
      method: "POST",
      body: {
        title: `Invalid Rating Book ${Date.now()}`,
        author: testAuthor.id,
        year: 2021,
        read: false,
        rating: 5,
      },
    });
    assert(resUnreadRating.status === 400, "Unread book with rating should return 400");
    assert(Array.isArray(resUnreadRating.data.details), "Details should be an array");

    // Non-existent author ID -> 400
    const resBadAuthorBook = await request("/api/books", {
      method: "POST",
      body: {
        title: `No Author Book ${Date.now()}`,
        author: fakeObjectId,
        year: 2021,
      },
    });
    assert(resBadAuthorBook.status === 400, "Book with non-existent author should return 400");

    // 9. PUT /api/books/:id
    console.log("Testing PUT /api/books/:id...");
    const resPutBook = await request(`/api/books/${createdBookId}`, {
      method: "PUT",
      body: {
        title: `${newBookTitle} Updated`,
        author: testAuthor.id,
        year: 2022,
        // omitted genre, read, rating, tags should reset to defaults
      },
    });
    assert(resPutBook.status === 200, "PUT book should return 200");
    assert(resPutBook.data.genre === "other", "PUT should reset genre to default 'other'");
    assert(resPutBook.data.read === false, "PUT should reset read to default false");
    assert(resPutBook.data.rating === null, "PUT should reset rating to default null");
    assert(Array.isArray(resPutBook.data.tags) && resPutBook.data.tags.length === 0, "PUT should reset tags to []");

    // 10. PATCH /api/books/:id
    console.log("Testing PATCH /api/books/:id...");
    const resPatchBook = await request(`/api/books/${createdBookId}`, {
      method: "PATCH",
      body: {
        read: true,
        rating: 5,
      },
    });
    assert(resPatchBook.status === 200, "PATCH book should return 200");
    assert(resPatchBook.data.read === true, "PATCH should update read to true");
    assert(resPatchBook.data.rating === 5, "PATCH should update rating to 5");

    // 11. GET /api/stats
    console.log("Testing GET /api/stats...");
    const resStats = await request("/api/stats");
    assert(resStats.status === 200, "GET stats should return 200");
    assert(typeof resStats.data.total === "number", "Stats total should be a number");
    assert(typeof resStats.data.read === "number", "Stats read should be a number");
    assert(typeof resStats.data.unread === "number", "Stats unread should be a number");
    assert(typeof resStats.data.byGenre === "object", "Stats byGenre should be an object");

    // 12. DELETE /api/books/:id
    console.log("Testing DELETE /api/books/:id...");
    const resDeleteBook = await request(`/api/books/${createdBookId}`, {
      method: "DELETE",
    });
    assert(resDeleteBook.status === 204, "DELETE book should return 204");

    // Repeat delete -> 404
    const resDeleteBookRepeat = await request(`/api/books/${createdBookId}`, {
      method: "DELETE",
    });
    assert(resDeleteBookRepeat.status === 404, "Repeat DELETE book should return 404");

    // 13. Malformed JSON -> 400
    console.log("Testing Malformed JSON handling...");
    const resMalformedJson = await request("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ title: broken-json }",
    });
    assert(resMalformedJson.status === 400, "Malformed JSON should return 400");
    assert(typeof resMalformedJson.data.error === "string", "Malformed JSON should return JSON error message");

    // 14. 404 handler for unknown /api route
    console.log("Testing unknown /api route...");
    const resNotFoundRoute = await request("/api/nonexistent-route");
    assert(resNotFoundRoute.status === 404, "Unknown API route should return 404");
    assert(resNotFoundRoute.data.error === "Not found", "Error message should be 'Not found'");

    console.log("\nALL TESTS PASSED SUCCESSFULLY! Everything complies with Assignment 10 specifications.");
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
