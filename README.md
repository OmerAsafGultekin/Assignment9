# Multi-User Reading List Application with JWT & Role-Based Access Control (Assignment 11)

A multi-user REST API and React single-page application for managing personal reading lists and shared authors, secured with `bcrypt` password hashing, `HS256` JSON Web Tokens (`jsonwebtoken`), and role-based access control (`user` and `admin`), backed by MongoDB 8 and Mongoose 9.

---

## 1. Installation & Running Instructions

### Prerequisites
- **Docker & Docker Compose** (for running MongoDB 8 locally)
- **Node.js LTS** (v20+ or v24+)
- **npm** (v10+)

### Environment Variables
Both `server/` and `client/` use `.env` files (gitignored) documented by `.env.example` templates. Node loads `server/.env` natively via `--env-file=.env` (no `dotenv` package).

- **`server/.env.example`**:
  ```env
  PORT=3000
  CLIENT_ORIGIN=http://localhost:5173
  MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
  JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
  JWT_EXPIRES_IN=1h
  SEED_PASSWORD=replace-with-seed-password-at-least-8-chars
  ADMIN_EMAIL=admin@example.com
  ADMIN_PASSWORD=replace-with-admin-password-at-least-8-chars
  ```
- **`client/.env.example`**:
  ```env
  VITE_API_URL=http://localhost:3000
  ```

### Step 1: Start MongoDB (Port `27017`)
```bash
docker compose up -d
```

### Step 2: Install Server Dependencies, Seed Data, and Create Admin
```bash
cd server
npm install
cp .env.example .env   # then set JWT_SECRET (>= 32 chars), SEED_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD
npm run seed           # seeds 2 regular users, 1 admin, 5 authors, and 8 books
npm run seed-admin     # creates or replaces the admin from ADMIN_EMAIL and ADMIN_PASSWORD
npm start              # starts API server on http://localhost:3000
```

### Step 3: Install Client Dependencies and Start Vite (Port `5173`)
```bash
cd client
npm install
cp .env.example .env
npm run dev            # starts React client on http://localhost:5173
```

### Running Automated Tests
```bash
cd server
npm test
```

---

## 2. File Organization

```text
/
├── compose.yaml                 # Local MongoDB 8 Docker Compose service
├── server/
│   ├── models/
│   │   ├── toJSONTransform.js   # Shared transform: exposes id, strips _id, __v, passwordHash
│   │   ├── User.js              # User schema (email, passwordHash select:false, role)
│   │   ├── Author.js            # Shared Author schema
│   │   └── Book.js              # Book schema with required owner ref & per-owner unique index
│   ├── middleware/
│   │   ├── auth.js              # requireAuth (JWT verify + DB user load) & requireRole(...roles)
│   │   ├── logger.js            # Request logger (method, URL, status, duration; no body/auth)
│   │   └── validateId.js        # Reusable ObjectId validation for :id routes
│   ├── server.js                # Express 5 app, startup JWT_SECRET check, middleware & routes
│   ├── seed.js                  # Idempotent seed script for users, authors, and books
│   ├── seed-admin.js            # Admin creation/update script from ADMIN_EMAIL/ADMIN_PASSWORD
│   ├── test.js                  # End-to-end multi-user API test suite
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── request.js       # Shared fetch wrapper with Bearer token & 401 handler
│   │   │   ├── auth.js          # login, register, getMe
│   │   │   ├── books.js         # Books & stats API calls
│   │   │   └── authors.js       # Authors API calls
│   │   ├── components/          # AuthorManager (role-aware), BookForm, BookList, FilterBar, Pagination, StatsPanel
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx    # Login / Registration toggle with error & loading states
│   │   │   └── BooksPage.jsx    # Authenticated reading list workspace with user header & logout
│   │   ├── AuthContext.jsx      # Session state, localStorage persistence, 401 expiry redirect
│   │   ├── ProtectedRoute.jsx   # Redirects unauthenticated users to /login with return path
│   │   ├── App.jsx              # BrowserRouter routes
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   └── package.json
├── .gitignore
└── README.md
```

---

## 3. Middleware Order & Rationale

Registered in `server/server.js` in this exact order:

1. **`requestLogger`** — Logs method, URL, status code, and duration when `res` finishes, without ever logging request bodies or `Authorization` headers.
2. **`cors({ origin: CLIENT_ORIGIN, exposedHeaders: ["X-Total-Count", "Location"] })`** — Must run before `requireAuth` so browser `OPTIONS` preflight requests succeed without a token, and restricts origins strictly to `CLIENT_ORIGIN`.
3. **`express.json()`** — Parses JSON request bodies once for all public and protected routes.
4. **Malformed JSON error middleware** — Catches `SyntaxError` body-parsing errors and returns a clean `400` JSON response instead of Express's default HTML error page.
5. **Public auth routes (`POST /api/auth/register`, `POST /api/auth/login`)** — Registered before prefix-level `requireAuth` so unauthenticated visitors can register and log in.
6. **`GET /api/me` with `requireAuth`** — Verifies the `Bearer` token and returns the authenticated user's profile.
7. **Prefix-level `requireAuth` (`app.use("/api/authors", requireAuth)`, `app.use("/api/books", requireAuth)`, `app.use("/api/stats", requireAuth)`)** — Protects all current and future endpoints under these prefixes automatically.
8. **Route-level `requireRole("admin")`** — Applied to `PATCH /api/authors/:id` and `DELETE /api/authors/:id` after `requireAuth` so `req.user` is already populated and non-admins receive `403`.
9. **Route-level `validateId`** — Validates `:id` as a MongoDB `ObjectId` and returns `400` before any database query runs.
10. **`404` fallback for `/api`** — Returns JSON `{ error: "Not found" }` for unmatched `/api/*` paths.
11. **Global four-parameter error handler `(err, req, res, next)`** — Catches unexpected server/database errors (including DB failures during `requireAuth`) and returns JSON `500`.

---

## Testing Evidence (Section 7)

All outputs below were captured against the live Express 5 server (`http://127.0.0.1:3000`) and Docker MongoDB 8 container (`mongodb`).

### 1. `201 Created` — User Registration (No `passwordHash` in Response)
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 170
ETag: W/"aa-fKxcrYGudSEw0Na/E1MxORiU8lQ"
Date: Sun, 06 Dec 2026 23:27:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"testuser_1796599664664@example.com","role":"user","createdAt":"2026-12-06T23:27:44.893Z","updatedAt":"2026-12-06T23:27:44.893Z","id":"6b15ef70463d74b685a91ad7"}
```

### 2. `201 Created` — Registration Ignoring `"role": "admin"` in Request Body
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 171
ETag: W/"ab-O37yMvgHvGv48wjX3jGXipxdkVo"
Date: Sun, 06 Dec 2026 23:27:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"testadmin_1796599664664@example.com","role":"user","createdAt":"2026-12-06T23:27:45.135Z","updatedAt":"2026-12-06T23:27:45.135Z","id":"6b15ef71463d74b685a91ad8"}
```

### 3. `409 Conflict` — Duplicate Email Registration (from MongoDB Unique Index `11000`)
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 81
ETag: W/"51-QYiawib+qeU2P71JW0o6jIJNPO0"
Date: Sun, 06 Dec 2026 23:27:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Duplicate resource: a record with these unique details already exists"}
```

### 4. `400 Bad Request` — Too-Short Password
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 81
ETag: W/"51-sCsQmc3Zp+R1RxBy7gjTUnTyH7M"
Date: Sun, 06 Dec 2026 23:27:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation error","details":["Password must be at least 8 characters"]}
```

### 5. `200 OK` — Login (`POST /api/auth/login`)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 364
ETag: W/"16c-6y0vfre1NjKV+OgC+mc7lcQ+zVg"
Date: Sun, 06 Dec 2026 23:27:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE1ZTk2NDY1NTU3MWI2MTdlZGYxMTgiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjU5OTY2NSwiZXhwIjoxNzk2NjAzMjY1fQ.o6Gs4lFMGpBE6SrfupeHZCAVV5sYDUFyAiNajVNhQ-Q","user":{"email":"alice@example.com","role":"user","createdAt":"2026-12-06T23:01:56.086Z","updatedAt":"2026-12-06T23:01:56.086Z","id":"6b15e964655571b617edf118"}}
```

### 6. `401 Unauthorized` — Wrong Password
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 7. `401 Unauthorized` — Unknown Email (Identical Status, Headers, and Body)
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 8. `200 OK` — `GET /api/me` with Valid Token
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 153
ETag: W/"99-PN2/OkyJVORnPgdu/4viXYO9L/w"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"alice@example.com","role":"user","createdAt":"2026-12-06T23:01:56.086Z","updatedAt":"2026-12-06T23:01:56.086Z","id":"6b15e964655571b617edf118"}
```

### 9. `401 Unauthorized` — `GET /api/me` Without a Token
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 10. `401 Unauthorized` — Tampered Token
Produced by taking Alice's valid JWT, replacing the middle Base64URL payload segment with `{"sub":"6b15e964655571b617edf118","role":"admin"}`, and keeping the original signature unchanged.
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 11. `401 Unauthorized` — Expired Token
Produced with `jwt.sign({ sub: aliceId, role: "user" }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "-1s" })` so its `exp` claim is in the past.
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 12. `404 Not Found` — Accessing Another User's Book (Bob requesting Alice's book)
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 13. `201 Created` — Creating a Book with Spoofed `owner` in Body
Alice sent Bob's user ID (`"owner"`) in the request body; the server ignored it and set `owner` to Alice's ID (`6b15e964655571b617edf118`).
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b15ef72463d74b685a91ada
Content-Type: application/json; charset=utf-8
Content-Length: 314
ETag: W/"13a-RX04mtpUNjwhnhdIYStmPC4TVdo"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"owner":"6b15e964655571b617edf118","title":"Spoof Test 1796599664664","author":{"name":"George Orwell","id":"6b15e964655571b617edf11c"},"year":2021,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-12-06T23:27:46.759Z","updatedAt":"2026-12-06T23:27:46.759Z","id":"6b15ef72463d74b685a91ada"}
```

### 14. Author Deletion — `403 Forbidden` (Regular User) vs. `204 No Content` (Admin)
Normal user (`alice@example.com`) attempting `DELETE /api/authors/:id`:
```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 47
ETag: W/"2f-Ie/d1BAZp7sDtV+/veRU8FT6f6g"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Forbidden: insufficient permissions"}
```
Administrator (`admin@readinglist.local`) deleting the same unused author:
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### 15. `200 OK` — Per-User `GET /api/stats` (Alice vs. Bob)
Alice's stats:
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-daMCN4Yuhq6bUWVT/ebjXYQJBj8"
Date: Sun, 06 Dec 2026 23:27:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":4,"read":2,"unread":2,"averageRating":4.5,"byGenre":{"fiction":2,"science":1,"fantasy":1}}
```
Bob's stats:
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-4VMUNf2pjwWX98UMXodX6Z1CjTw"
Date: Sun, 06 Dec 2026 23:27:47 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":4,"read":4,"unread":0,"averageRating":4.8,"byGenre":{"fiction":1,"history":1,"fantasy":1,"science":1}}
```

### 16. `OPTIONS` Preflight Request with `Authorization` Header
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin, Access-Control-Request-Headers
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: authorization
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Length: 0
Date: Sun, 06 Dec 2026 23:27:47 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```
Because `cors` is registered before `requireAuth`, the `OPTIONS` preflight receives `204 No Content` with `Access-Control-Allow-Origin: http://localhost:5173` and `Access-Control-Allow-Headers: authorization`, allowing the browser to send the subsequent `GET /api/books` request with `Authorization: Bearer <token>`.

### 17. `mongosh` Inspection Output
Run inside the `mongodb` container (`docker compose exec -T mongodb mongosh readinglist`):

`db.users.findOne()`:
```js
{
  _id: ObjectId('6b15e964655571b617edf118'),
  email: 'alice@example.com',
  passwordHash: '$2b$12$g/s0V.DvLNvMZ.y9uDMO7OzJ9JMxGoIV4YukX9bb4yKOWwiR6aK/a',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-06T23:01:56.086Z'),
  updatedAt: ISODate('2026-12-06T23:01:56.086Z')
}
```
- **What is stored:** `_id`, normalized lowercase `email`, `passwordHash` (a `$2b$12$` bcrypt hash), `role`, `__v`, and `createdAt`/`updatedAt` timestamps.
- **What is not stored:** No plaintext `password` field exists anywhere in the database.

`db.books.findOne()`:
```js
{
  _id: ObjectId('6b15e964655571b617edf120'),
  owner: ObjectId('6b15e964655571b617edf118'),
  title: 'To Kill a Mockingbird',
  author: ObjectId('6b15e964655571b617edf11b'),
  year: 1960,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [
    'classic',
    'courtroom'
  ],
  __v: 0,
  createdAt: ISODate('2026-12-06T23:01:56.095Z'),
  updatedAt: ISODate('2026-12-06T23:01:56.095Z')
}
```
- **How `owner` and `author` are stored:** Both are stored as MongoDB `ObjectId` references pointing to the `users` and `authors` collections respectively (not embedded subdocuments).

---

## 8. Reasoning Questions & Experiments

1. **Order (Experiment: `cors` after `requireAuth`):**
   When `cors` is registered after `requireAuth`, an `OPTIONS` preflight request hits `requireAuth` first and receives `401 Unauthorized` (`{"error":"Authentication required"}`) with no `Access-Control-Allow-Origin` header. In the browser console, the `OPTIONS` preflight request fails first with a CORS policy error, so the browser blocks and never sends the actual `GET`/`POST` API request.

2. **Hashing (`bcrypt` vs `SHA-256` & Experiment cost 10 vs 14):**
   `SHA-256` is designed for speed and lacks per-user salting, allowing GPUs to brute-force billions of guesses per second, whereas `bcrypt` is intentionally slow and salted. On this machine, `bcrypt.hash` took **49.6 ms** at cost 10 and **790.0 ms** at cost 14 (~16× slower). For an attacker, cost 14 raises offline cracking cost 16-fold, but for our login route 790 ms per request would quickly saturate the server under concurrent logins (cost 12 at ~205 ms is a practical balance).

3. **Tampering (Experiment: changing `role` to `admin` without updating signature):**
   Sending Alice's token with the payload changed to `role: "admin"` returned `401 Unauthorized` (`{"error":"Authentication required"}`) because `jwt.verify` recomputed the `HS256` HMAC signature and rejected the mismatch. In contrast, `jwt.decode(tamperedToken)` returned `{"sub":"6b15e964655571b617edf118","role":"admin"}` because it only Base64URL-decodes the payload without verifying the signature. Relying on `jwt.decode` for authorization would let any attacker escalate privileges by editing the payload.

4. **Status codes (`401`, `403`, `404`):**
   - **`401 Unauthorized`:** Calling `GET /api/me` with no token (or an expired/tampered token); `403` would be wrong because the caller's identity is unknown, and `404` would falsely claim the endpoint does not exist.
   - **`403 Forbidden`:** A regular `user` calling `DELETE /api/authors/:id`; `401` would be wrong because the user is authenticated, and `404` would be wrong because the author exists but the user lacks the `admin` role.
   - **`404 Not Found`:** Bob calling `GET /api/books/:id` for a book owned by Alice; `401` would be wrong because Bob is authenticated, and `403` would leak that a book with that ID exists for another user.

5. **Login messages (Experiment: wrong password vs unknown email):**
   Both cases returned identical `401 Unauthorized` status, `WWW-Authenticate: Bearer` header, and `{"error":"Invalid email or password"}` body. Across 4 trials, wrong password took `214.0, 215.9, 220.3, 224.7 ms` and unknown email took `217.7, 220.1, 222.3, 233.7 ms` because of the dummy `bcrypt.compare`. Even with constant-time login, email existence could still be inferred from `POST /api/auth/register` returning `409 Conflict` for existing accounts.

6. **Logout (Experiment: sending the old token with `curl` after client logout):**
   Sending Alice's old token to `GET /api/me` with `curl` still returned `200 OK` with Alice's user object. Because JWTs are stateless, client-side logout only deletes the token from `localStorage` and cannot revoke a signed token before its `exp` timestamp. Making logout immediately invalidate tokens would require a server-side token denylist/revocation store or short-lived access tokens paired with revocable refresh tokens.

7. **Token storage (`localStorage` vs `httpOnly` cookie):**
   Our client stores `{ token, user }` in `localStorage`, which is readable by any JavaScript running on the origin and therefore vulnerable to Cross-Site Scripting (XSS) token theft. Moving the token to an `httpOnly` cookie prevents JavaScript from reading it, but introduces Cross-Site Request Forgery (CSRF) risk because browsers attach cookies automatically to cross-origin requests unless mitigated with `SameSite` flags and CSRF tokens.

---

## 9. Self-Study Notes

- **Why `bcrypt` uses only the first 72 bytes:** The Blowfish-based `eksblowfish` key schedule in `bcrypt` has a 72-byte maximum key length and silently truncates anything beyond 72 bytes. Because multi-byte UTF-8 characters can exceed 1 byte per character, we enforce `Buffer.byteLength(password, "utf8") <= 72` during registration and seeding.
- **Removing the timing difference on login:** When `User.findOne()` returns `null`, `POST /api/auth/login` still executes `await bcrypt.compare(password, DUMMY_HASH)` against a precomputed cost-12 hash so unknown emails take the same ~200 ms as wrong passwords.
- **Generating a strong random secret with `crypto`:** Generated `JWT_SECRET` using Node's built-in `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` (256 bits / 64 hex characters) and enforced `JWT_SECRET.length >= 32` at server startup before `app.listen()`.
- **`jwt.verify` options and error classes:** We pin `{ algorithms: ["HS256"] }` to prevent algorithm-confusion attacks; `jsonwebtoken` throws `TokenExpiredError` for expired tokens and `JsonWebTokenError` for malformed or tampered signatures, both of which `requireAuth` maps to `401`.
- **`WWW-Authenticate: Bearer` header:** Per RFC 6750, `401 Unauthorized` responses on Bearer-protected resources must include `WWW-Authenticate: Bearer` to inform clients of the expected authentication scheme.
- **Producing an expired token for testing:** Signed a test JWT with `jwt.sign({ sub, role }, JWT_SECRET, { algorithm: "HS256", expiresIn: "-1s" })` so `exp` is already in the past when `jwt.verify` runs.
- **Refresh tokens (concept only):** In production systems, short-lived access tokens (e.g., 15 minutes) are paired with long-lived, server-stored refresh tokens so compromised access tokens expire quickly while users stay signed in and sessions can be revoked server-side.

---

## 10. Challenges Faced

- **Mongoose 9 / BSON `ObjectId.id` setter in `toJSONTransform`:** In Mongoose 9, unpopulated `ObjectId` fields (`ret.owner`, `ret.author`) are objects whose BSON prototype exposes `_id` and a setter for `id` expecting a `Uint8Array` buffer. Checking `ret.owner._bsontype !== "ObjectId"` before rewriting `ret.owner.id` prevented a `BSONError: Cannot create Buffer from the passed potentialBuffer` on `GET /api/books`.
- **Stale compound index migration:** Updating `Book`'s unique index from `{ title: 1, author: 1 }` to `{ owner: 1, title: 1, author: 1 }` required calling `syncIndexes()` on startup and in `seed.js` so the old Assignment 10 index is dropped automatically.
- **Synchronous child-process deadlock in test scripts:** Running `curl.exe` via `execFileSync` inside the same Node.js process hosting `http.createServer(app)` blocked the event loop; switching to async `promisify(execFile)` allowed the server and `curl` client to run concurrently.

