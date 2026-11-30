# Reading List Application with MongoDB & Mongoose (Assignment 10)

A full-stack REST API and React single-page application for managing a reading list and its authors, backed by a persistent MongoDB database running locally via Docker Compose and modeled with Mongoose.

Built strictly with Node.js LTS, Express 5, Mongoose 9, and Vite React following ES module standards without UI component libraries, external schema validation libraries, or Vite proxying.

---

## 1. Installation & Running Instructions

### Prerequisites
- **Docker & Docker Compose** (for running MongoDB 8 locally)
- **Node.js LTS** (v20+ or v24+)
- **npm** (v10+)

### Environment Configuration
Both `server/` and `client/` use `.env` files for configuration, documented by committed `.env.example` templates. Neither `.env` file is committed to git.

- **Server (`server/.env.example`)**:
  ```env
  PORT=3000
  CLIENT_ORIGIN=http://localhost:5173
  MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
  ```
- **Client (`client/.env.example`)**:
  ```env
  VITE_API_URL=http://localhost:3000
  ```

### Step 1: Start MongoDB with Docker Compose
At the project root, launch the containerized MongoDB database in the background:
```bash
docker compose up -d
```
MongoDB will start on `127.0.0.1:27017` using the official `mongo:8` image, storing persistent data in the named volume `mongo_data`.

*(Note: If running MongoDB Atlas instead of Docker, set your connection string in `server/.env` as `MONGODB_URI=mongodb+srv://...` without altering `compose.yaml`).*

### Step 2: Install Server Dependencies and Seed the Database
Navigate to `server/`, install dependencies, and run the idempotent database seed script:
```bash
cd server
npm install
npm run seed
```
The seed script connects to `MONGODB_URI`, clears existing `authors` and `books` collections, inserts 5 authors and 8 books across 4 genres (with rated books and tag arrays), logs a summary, and disconnects cleanly.

### Step 3: Run the Server
From the `server/` directory:
- **Development mode** (with Node's native file watcher):
  ```bash
  npm run dev
  ```
- **Standard start**:
  ```bash
  npm start
  ```
- **Run automated end-to-end test suite**:
  ```bash
  npm test
  ```
The Express server connects to MongoDB with a 5000ms selection timeout, verifies and builds model indexes (`Author.init()`, `Book.init()`), and listens on `http://localhost:3000`.

### Step 4: Install Client Dependencies and Run the Client
In a separate terminal, navigate to `client/` and start Vite:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your web browser.

---

## 2. File Organization

```text
/assignment9
 ├─ compose.yaml            # Docker Compose service definition for MongoDB 8 (mongo_data volume)
 ├─ server/
 │   ├─ models/
 │   │   ├─ toJSONTransform.js # Shared toJSON transform exposing id and stripping _id/__v
 │   │   ├─ Author.js       # Author schema & model (unique trimmed name, born year)
 │   │   └─ Book.js         # Book schema & model (compound unique title+author collation index)
 │   ├─ server.js           # Express 5 app, DB connection before listen, routes, error helpers
 │   ├─ seed.js             # Standalone idempotent database seeder script
 │   ├─ test.js             # Comprehensive end-to-end API and database test suite
 │   ├─ package.json        # ES module scripts (start, dev, seed, test) and dependencies
 │   ├─ package-lock.json
 │   ├─ .env.example        # Server environment variables template
 │   └─ .env                # Local active server environment variables (gitignored)
 ├─ client/
 │   ├─ src/
 │   │   ├─ api/
 │   │   │   ├─ client.js   # Shared Fetch API request wrapper with error detail parsing
 │   │   │   ├─ authors.js  # Dedicated API module for author CRUD operations
 │   │   │   └─ books.js    # Dedicated API module for book CRUD, filters, and X-Total-Count
 │   │   ├─ components/
 │   │   │   ├─ AuthorManager.jsx # Panel to add/delete authors with 409 conflict notifications
 │   │   │   ├─ BookForm.jsx      # Create/edit book form with author select & tag inputs
 │   │   │   ├─ BookList.jsx      # Book list rendering with author, badges, inline controls
 │   │   │   ├─ FilterBar.jsx     # Search q, genre, read status, author, and sorting
 │   │   │   ├─ Pagination.jsx    # Server-driven Previous/Next/Page indicator controls
 │   │   │   └─ StatsPanel.jsx    # Live computed reading statistics panel
 │   │   ├─ App.jsx         # Root component with state, effects, and page backtracking
 │   │   ├─ index.css       # Clean semantic CSS styling without UI frameworks
 │   │   └─ main.jsx        # React DOM entrypoint
 │   ├─ .env.example        # Client environment variables template
 │   ├─ .env                # Local active client environment variables (gitignored)
 │   ├─ index.html          # HTML entrypoint
 │   ├─ package.json        # Vite React dependencies and scripts
 │   ├─ package-lock.json
 │   └─ vite.config.js      # Clean Vite config without proxy
 ├─ .gitignore              # Ignores node_modules, .env files, OS artifacts
 └─ README.md               # Complete documentation, curl outputs, reasoning & self-study
```

---

## 3. Testing Evidence (`curl --include`)

Below are authentic terminal outputs captured directly against the running Express 5 server and containerized MongoDB instance.

### 1. `200` List with Combination of at Least Two Query Parameters (Showing `X-Total-Count`)
```http
=== COMMAND: curl.exe -i "http://localhost:3000/api/books?genre=fiction&read=true" ===
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 850
ETag: W/"352-UwE3grXwlHGBz7Z8X361z2taCJA"
Date: Mon, 30 Nov 2026 21:59:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"To Kill a Mockingbird","author":{"name":"Harper Lee","id":"6b0df0288e5f3dcffbf39fdc"},"year":1960,"genre":"fiction","read":true,"rating":5,"tags":["classic","courtroom"],"createdAt":"2026-11-30T21:52:40.028Z","updatedAt":"2026-11-30T21:52:40.028Z","id":"6b0df0288e5f3dcffbf39fe1"},{"title":"1984","author":{"name":"George Orwell","id":"6b0df0288e5f3dcffbf39fdd"},"year":1949,"genre":"fiction","read":true,"rating":4,"tags":["dystopia","classic"],"createdAt":"2026-11-30T21:52:40.028Z","updatedAt":"2026-11-30T21:52:40.028Z","id":"6b0df0288e5f3dcffbf39fe2"},{"title":"Animal Farm","author":{"name":"George Orwell","id":"6b0df0288e5f3dcffbf39fdd"},"year":1945,"genre":"fiction","read":true,"rating":5,"tags":["satire","politics"],"createdAt":"2026-11-30T21:52:40.029Z","updatedAt":"2026-11-30T21:52:40.029Z","id":"6b0df0288e5f3dcffbf39fe3"}]
```

### 2. `200` for One Book (Showing Populated Author)
```http
=== COMMAND: curl.exe -i -s http://localhost:3000/api/books/6b0df0288e5f3dcffbf39fe1 ===
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 290
ETag: W/"122-N14n3bGs8vIo3MPCJ6zawog+qco"
Date: Mon, 30 Nov 2026 21:59:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"To Kill a Mockingbird","author":{"name":"Harper Lee","id":"6b0df0288e5f3dcffbf39fdc"},"year":1960,"genre":"fiction","read":true,"rating":5,"tags":["classic","courtroom"],"createdAt":"2026-11-30T21:52:40.028Z","updatedAt":"2026-11-30T21:52:40.028Z","id":"6b0df0288e5f3dcffbf39fe1"}
```

### 3. `201` for a Book (Showing `Location` Header and Populated Author)
```http
=== COMMAND: curl.exe -i -s -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d "{\"title\":\"The Silmarillion\",\"author\":\"6b0df0288e5f3dcffbf39fdf\",\"year\":1977,\"genre\":\"fantasy\",\"read\":true,\"rating\":5,\"tags\":[\"legendarium\",\"valinor\"]}" ===
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0df2c3660766eb6e6e2213
Content-Type: application/json; charset=utf-8
Content-Length: 291
ETag: W/"123-Q3IFkpA82kyPzWJvTj728719RWg"
Date: Mon, 30 Nov 2026 22:03:47 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"The Silmarillion","author":{"name":"J.R.R. Tolkien","id":"6b0df0288e5f3dcffbf39fdf"},"year":1977,"genre":"fantasy","read":true,"rating":5,"tags":["legendarium","valinor"],"createdAt":"2026-11-30T22:03:47.164Z","updatedAt":"2026-11-30T22:03:47.164Z","id":"6b0df2c3660766eb6e6e2213"}
```

### 4. `400` for an Invalid Body (Showing Field `details`)
```http
=== COMMAND: curl.exe -i -s -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d "{\"title\":\"\",\"year\":800,\"author\":\"6b0df0288e5f3dcffbf39fdf\"}" ===
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 108
ETag: W/"6c-u6Z+1WqFNHkYAI2OaYFXEdES8oM"
Date: Mon, 30 Nov 2026 22:29:12 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation error","details":["Title is required","Year must be an integer between 1000 and 2026"]}
```

### 5. `400` for a Rating Sent for a Book That is Not Read
```http
=== COMMAND: curl.exe -i -s -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d "{\"title\":\"Unread Masterpiece\",\"author\":\"6b0df0288e5f3dcffbf39fdf\",\"year\":2021,\"read\":false,\"rating\":4}" ===
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-ZKWWLp4gHWXhrW83YhxTRWAg7y0"
Date: Mon, 30 Nov 2026 22:29:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation error","details":["A rating is allowed only when read is true"]}
```

### 6. `400` for a Malformed ID, and `404` for a Well-Formed ID That Does Not Exist

#### 6a. Malformed ID (400 Bad Request)
```http
=== COMMAND: curl.exe -i -s http://localhost:3000/api/books/invalid-id-xyz ===
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-b8Y5Y6vo6qbQane07iHn5KJzZdY"
Date: Mon, 30 Nov 2026 22:29:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book ID"}
```

#### 6b. Well-Formed Non-Existent ID (404 Not Found)
```http
=== COMMAND: curl.exe -i -s http://localhost:3000/api/books/507f1f77bcf86cd799439011 ===
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 22:29:34 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 7. `400` for a Book with an Author ID That Does Not Exist
```http
=== COMMAND: curl.exe -i -s -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d "{\"title\":\"Ghost Book\",\"author\":\"507f1f77bcf86cd799439011\",\"year\":2020}" ===
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 44
ETag: W/"2c-N91MBTBU4SWgKjOhc+ObZj6P4Rs"
Date: Mon, 30 Nov 2026 22:31:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Referenced author does not exist"}
```

### 8. `409` for a Duplicate Book (Same Title and Author via Compound Unique Index)
```http
=== COMMAND: curl.exe -i -s -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d "{\"title\":\"1984\",\"author\":\"6b0df0288e5f3dcffbf39fdd\",\"year\":1949}" ===
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 81
ETag: W/"51-QYiawib+qeU2P71JW0o6jIJNPO0"
Date: Mon, 30 Nov 2026 22:32:24 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Duplicate resource: a record with these unique details already exists"}
```

### 9. `409` for Deleting an Author Who Still Has Books
```http
=== COMMAND: curl.exe -i -s -X DELETE http://localhost:3000/api/authors/6b0df0288e5f3dcffbf39fdc ===
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-wFkiFMxrDyZaGPNz+JYMpMzqPLQ"
Date: Mon, 30 Nov 2026 22:32:31 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books"}
```

### 10. `204` for a Delete, Followed by `404` for the Same Delete Repeated

#### 10a. First Delete (204 No Content)
```http
=== COMMAND: curl.exe -i -s -X DELETE http://localhost:3000/api/books/6b0df2c3660766eb6e6e2213 ===
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 30 Nov 2026 22:32:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

#### 10b. Repeated Delete (404 Not Found)
```http
=== COMMAND: curl.exe -i -s -X DELETE http://localhost:3000/api/books/6b0df2c3660766eb6e6e2213 ===
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 22:32:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 11. `GET /api/stats` Before and After a Mutation

#### 11a. Stats Before
```http
=== COMMAND: curl.exe -i -s http://localhost:3000/api/stats ===
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-JKt3B044MpwXY0ArWe1U8TbwrD8"
Date: Mon, 30 Nov 2026 22:33:10 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":6,"unread":2,"averageRating":4.7,"byGenre":{"fiction":3,"science":2,"fantasy":2,"history":1}}
```

#### 11b. Mutation (Marking Book Read with Rating 5 via PATCH)
```http
=== COMMAND: curl.exe -i -s -X PATCH http://localhost:3000/api/books/6b0df0288e5f3dcffbf39fe4 -H "Content-Type: application/json" -d "{\"read\":true,\"rating\":5}" ===
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
...
{"title":"A Brief History of Time","author":{"name":"Stephen Hawking","id":"6b0df0288e5f3dcffbf39fde"},"year":1988,"genre":"science","read":true,"rating":5,"tags":["cosmology","physics"],"createdAt":"2026-11-30T21:52:40.029Z","updatedAt":"2026-11-30T22:33:27.910Z","id":"6b0df0288e5f3dcffbf39fe4"}
```

#### 11c. Stats After
```http
=== COMMAND: curl.exe -i -s http://localhost:3000/api/stats ===
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-uCDJDrSxCmcbPKCLjUWA8tsqu/Y"
Date: Mon, 30 Nov 2026 22:33:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":7,"unread":1,"averageRating":4.7,"byGenre":{"fiction":3,"science":2,"fantasy":2,"history":1}}
```

---

## 4. mongosh Database Inspection Evidence

Commands executed directly inside the `mongodb` Docker container using `docker exec -i mongodb mongosh readinglist --eval "..."`.

### 1. `db.books.findOne()`
```javascript
{
  _id: ObjectId('6b0df0288e5f3dcffbf39fe1'),
  title: 'To Kill a Mockingbird',
  author: ObjectId('6b0df0288e5f3dcffbf39fdc'),
  year: 1960,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'courtroom' ],
  __v: 0,
  createdAt: ISODate('2026-11-30T21:52:40.028Z'),
  updatedAt: ISODate('2026-11-30T21:52:40.028Z')
}
```
**Explanation:**  
In the underlying MongoDB document, `author` is stored purely as a 12-byte BSON `ObjectId('6b0df0288e5f3dcffbf39fdc')` reference referencing the `authors` collection. It is only when the API executes `.populate('author', 'name')` that Mongoose queries the referenced document and transforms it into the nested object `{ "id": "...", "name": "..." }` for client JSON output. Embedded `tags` are persisted directly as an internal array of strings.

### 2. `db.authors.findOne()`
```javascript
{
  _id: ObjectId('6b0df0288e5f3dcffbf39fdc'),
  name: 'Harper Lee',
  born: 1926,
  __v: 0,
  createdAt: ISODate('2026-11-30T21:52:40.019Z'),
  updatedAt: ISODate('2026-11-30T21:52:40.019Z')
}
```
**Explanation:**  
The `authors` collection contains independent documents with `_id`, trimmed `name`, optional integer `born`, and Mongoose-managed `createdAt`/`updatedAt` timestamps.

### 3. `db.books.getIndexes()`
```javascript
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
```
**Explanation:**  
The index list reveals MongoDB's default primary index on `_id` alongside our custom compound index `title_1_author_1` over `{ title: 1, author: 1 }`. The `unique: true` constraint ensures that no two books can share both the same title and author. Crucially, the index is configured with collation `strength: 2`, ensuring case-insensitive uniqueness (e.g., preventing insertion of `"1984"` and `"1984"` or `"the hobbit"` and `"The Hobbit"` under the same author).

---

## 5. Reasoning Questions

### 1. Persistence
> **Question:** Experiment: restart the server, then run docker compose down followed by docker compose up -d, and finally docker compose down -v followed by docker compose up -d (do not seed). What happened to the data each time, and which part of compose.yaml explains it?

**Answer:**  
Restarting the Node.js server preserves all data because the server is completely stateless and stores nothing in process memory. Running `docker compose down` stops and tears down the container and network, but leaves the named volume intact; when `docker compose up -d` is subsequently run, the existing volume is reattached and all 8 books and 5 authors remain untouched. Finally, running `docker compose down -v` destroys the container *and* purges the named volume (`mongo_data`) from host storage; a subsequent `docker compose up -d` boots from a fresh, empty volume containing 0 documents. In `compose.yaml`, this behavior is defined by the service volume mount `mongo_data:/data/db` mapped to the top-level declaration `volumes: mongo_data:`.

### 2. Unique
> **Question:** Experiment: create the same book twice. Which error did Mongoose give you (name and code)? Why is unique not a validator, and how does your code turn it into a 409?

**Answer:**  
Attempting to insert a duplicate book yields a `MongoServerError` with `code: 11000` (`E11000 duplicate key error collection: readinglist.books index: title_1_author_1 dup key`). `unique: true` is not a validator because validators run synchronously in Node.js JavaScript before sending database commands, whereas uniqueness cannot be evaluated in memory and must be enforced by MongoDB's B-tree index at storage write-time. Our centralized error translator `handleDbError(err, res, next)` catches database exceptions and checks `if (err.code === 11000)`: when matched, it intercepts the database error and sends HTTP `409 Conflict` with `{ "error": "Duplicate resource: a record with these unique details already exists" }`.

### 3. Update Validators
> **Question:** Experiment: in a scratch script, update a book’s year to a value in the future with findByIdAndUpdate and no options, then with runValidators: true. What did you observe each time, and why does this assignment ask you to use find → change → save() for PATCH and PUT?

**Answer:**  
With `findByIdAndUpdate` and default options, Mongoose completely bypassed schema validation and persisted an illegal future year (`2099`) directly to the database. Adding `{ runValidators: true }` enforced field-level path validators (catching the year bounds), but still failed to provide document context (`this` points to the query, not the document), rendering cross-field rules—such as requiring `this.read === true` when setting a `rating`—unreliable. Using `findById` -> mutate -> `await doc.save()` executes the full document lifecycle, guarantees `this` refers to the complete document in all custom validators, enforces cross-field business logic, resets omitted fields during `PUT`, and guarantees consistent `toJSON` serialization.

### 4. Not Found vs Invalid
> **Question:** What is the difference between a malformed id and a well-formed id that matches nothing? What does Mongoose do in each case, and what does your API answer?

**Answer:**  
A malformed ID (e.g., `"123-bad-id"`) fails syntactic BSON formatting because it is not a 24-character hexadecimal string; passing it to Mongoose queries causes Mongoose to reject the cast and throw a `CastError`, which our API translates into an HTTP `400 Bad Request` (`Invalid book ID`). In contrast, a well-formed ID (e.g., `"507f1f77bcf86cd799439011"`) is syntactically valid and queries the database normally, but returns `null` because no document in the collection holds that `_id`. Our API checks for `null` and responds with an HTTP `404 Not Found` (`Book not found`).

### 5. Embedding vs Referencing
> **Question:** Why are the tags embedded and the author referenced? Describe one change to the application that would make you choose differently for one of them.

**Answer:**  
Tags are embedded because they are lightweight, bounded values (at most 5 short strings) without independent identity or separate metadata, allowing them to be loaded and updated atomically with the book without join overhead. Authors are referenced because authors are independent domain entities possessing their own lifecycle, attributes (`born`, `createdAt`), and a one-to-many relationship across multiple books, avoiding data duplication and update anomalies across records. If authors were reduced to simple static strings without individual profiles or birth years, they could be embedded directly; conversely, if tags required descriptions, usage metrics, or controlled administrative curation, they would be modeled as a referenced `Tag` collection.

### 6. Integrity and Populate
> **Question:** Experiment: temporarily remove your check and delete an author who has books, then request one of those books. What do you see? Also explain in your own words what populate does when you ask for a list of ten books (how many queries are sent?).

**Answer:**  
When an author with associated books is deleted, the book records remain in MongoDB holding an `author` ObjectId that references a non-existent document. When fetching such an orphaned book with `.populate('author', 'name')`, Mongoose fails to locate the referenced author and resolves the `author` field to `null`, causing unshielded client code accessing `book.author.name` to throw runtime `TypeError` crashes. When requesting a page of ten books with populate, Mongoose sends exactly two database queries: first, `books.find(...).limit(10)` to retrieve the ten book documents, followed by `authors.find({ _id: { $in: [id1, id2, ...] } })` to fetch all referenced authors in a single batch, joining them in memory.

### 7. Secrets and Configuration
> **Question:** Which of your files contain the connection string, which of them are committed, and how does a classmate (or a hosted database) change it without editing code?

**Answer:**  
The connection string is documented in `server/.env.example` using a local placeholder (`mongodb://127.0.0.1:27017/readinglist`) and is committed to git as documentation. The active runtime connection string resides in `server/.env`, which is listed in `.gitignore` and never committed. A classmate or production deployment connects to an external database (such as MongoDB Atlas) without editing code by defining `MONGODB_URI` in their local `server/.env` file or injecting it directly via environment variables (`docker run -e MONGODB_URI=...` or host shell exports), which Node's `--env-file=.env` and `process.env` automatically consume.

---

## 6. Self-Study Notes

### 1. Case-Insensitive Title Uniqueness with Collation
MongoDB indexes are binary by default, meaning `"1984"` and `"1984"` or `"dune"` and `"Dune"` are treated as distinct values. Rather than storing redundant normalized/lowercased fields, Mongoose schemas can define indexes with collation rules. By adding:
```javascript
bookSchema.index(
  { title: 1, author: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);
```
MongoDB uses collation `strength: 2` (which evaluates base characters and diacritics while ignoring case differences). We tested this in `server/test.js` by inserting `"Unique Book"` and asserting that an immediate follow-up insertion of `"unique book"` under the same author throws duplicate key error `11000`.

### 2. Computing Statistics with Aggregation Pipeline ($group) vs JavaScript
Statistics can be aggregated on the database server using MongoDB's `$facet` and `$group` pipeline operators:
```javascript
const stats = await Book.aggregate([
  {
    $facet: {
      totals: [
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ["$read", 1, 0] } },
            unread: { $sum: { $cond: ["$read", 0, 1] } },
            avgRating: { $avg: "$rating" }
          }
        }
      ],
      byGenre: [
        { $group: { _id: "$genre", count: { $sum: 1 } } }
      ]
    }
  }
]);
```
While this assignment computes statistics via a single `Book.find()` and JavaScript reduce loop to maintain readable logic suited to small collections, the aggregation pipeline is vastly superior for production-scale databases: it computes counts and averages entirely inside MongoDB's storage engine in $O(1)$ memory, avoiding the need to serialize and transmit thousands of book documents over the network to Node.js.

### 3. Difference Between `mongoose.isValidObjectId` and `mongoose.isObjectIdOrHexString`
- `mongoose.isValidObjectId(val)`: Returns `true` if `val` can be cast to an ObjectId. However, this method returns `true` for 12-character strings (e.g. `"123456789012"`) because BSON permits 12-byte raw strings.
- `mongoose.isObjectIdOrHexString(val)`: A stricter validator that returns `true` exclusively if `val` is already an instance of `mongoose.Types.ObjectId` or a valid 24-character hexadecimal representation of an ObjectId. In route parameters (`req.params.id`), using strict hex regex validation or `isObjectIdOrHexString` ensures that arbitrary 12-character strings are rejected immediately with `400 Bad Request`.

### 4. Query Logging with `mongoose.set('debug', true)`
Enabling Mongoose debugging via `mongoose.set("debug", true)` causes Mongoose to print every outgoing MongoDB driver command to `stdout`:
```text
Mongoose: books.find({}, { skip: 0, limit: 10, sort: { createdAt: 1 } })
Mongoose: authors.find({ _id: { '$in': [ ObjectId('6b0df0288...'), ObjectId('6b0df0288...') ] } })
```
This logging visually confirms that `.populate()` never issues an $N+1$ query loop; Mongoose gathers all foreign keys and dispatches a single `$in` query against the referenced collection.

### 5. Impact of `.lean()` on `toJSON` Transform
Calling `.lean()` on Mongoose queries (`Book.find().lean()`) returns plain JavaScript objects (POJOs) instead of heavy Mongoose Documents, reducing memory overhead. However, `.lean()` skips document instantiation entirely, meaning schema getters, virtuals, and the `toJSON.transform` hook are completely ignored. Consequently, `.lean()` leaks internal fields (`_id`, `__v`) and fails to generate the virtual `id` property expected by our API specification.

### 6. Reading MongoDB Logs with `docker compose logs`
The runtime activity of the containerized MongoDB database can be monitored directly from the terminal:
- `docker compose logs mongodb`: Outputs complete container logs from startup.
- `docker compose logs -f mongodb`: Streams and follows live logs in real time.
- `docker compose logs --tail 25 mongodb`: Displays only the 25 most recent log entries.
- `docker compose logs -t mongodb`: Prepends ISO timestamps to each line.

### 7. Sorting by Rating with Null Values
In MongoDB's BSON type comparison order, `null` is the lowest-ranking sort type. When querying books sorted by rating:
- **Ascending (`sort=rating&order=asc`)**: Books with `rating: null` sort to the very beginning of the result list, followed by 1, 2, 3, 4, 5.
- **Descending (`sort=rating&order=desc`)**: Books with numerical ratings (5, 4, 3, 2, 1) appear first, and unrated books (`rating: null`) appear at the very end.

---

## 7. Challenges Faced & Solutions

1. **Referential Integrity on Author Deletion:**  
   MongoDB does not enforce foreign key cascading or deletion prevention. If an author with books were deleted, subsequent book population would produce `null` authors and crash client components. To guarantee referential integrity, `DELETE /api/authors/:id` executes an explicit `Book.exists({ author: req.params.id })` check before deletion; if any books reference the author, the request is blocked with HTTP `409 Conflict`. On the client, `AuthorManager.jsx` catches this 409 error and alerts the user.

2. **PUT Replacement and Omitted Optional Fields:**  
   RESTful `PUT` semantics require replacing the entire resource. In Mongoose, simply assigning sent fields leaves previously set attributes unchanged. In `PUT /api/books/:id`, omitted optional fields are explicitly reset to their defaults (`genre` to `"other"`, `read` to `false`, `rating` to `null`, `tags` to `[]`) before invoking `doc.save()`, ensuring validation accurately checks the complete new resource state.

3. **Collation-Aware Compound Unique Indexing:**  
   MongoDB indexes are case-sensitive by default, which would permit duplicate book titles differing only by capitalization (e.g., `"1984"` vs `"1984"`). To enforce case-insensitivity without storing redundant normalized fields, a compound index `{ title: 1, author: 1 }` with collation `{ locale: "en", strength: 2 }` was declared on `BookSchema`, and `Book.init()` is awaited prior to listening on the HTTP port.

4. **Server-Driven Pagination and Page Backtracking:**  
   When pagination is driven by the server's `X-Total-Count` header, deleting the sole remaining book on a page (e.g., page 2) leaves the client viewing an empty list. In `App.jsx`, the deletion flow checks if `books.length === 1 && page > 1`; when true, `setPage((prev) => prev - 1)` automatically navigates back to the preceding page, maintaining a seamless user experience.
