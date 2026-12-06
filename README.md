# Multi-User Reading List Application with JWT & Role-Based Access Control (Assignment 11)

A multi-user REST API and React single-page application for managing personal reading lists and shared authors, secured with `bcrypt` password hashing, `HS256` JSON Web Tokens (`jsonwebtoken`), and role-based access control (`user` and `admin`), backed by MongoDB 8 and Mongoose 9.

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
