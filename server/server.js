import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ["X-Total-Count", "Location"],
  })
);

app.use(express.json());

// Handle malformed JSON request bodies
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  next(err);
});

// Centralized error translation helper
export function handleDbError(err, res, next) {
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: "Validation error",
      details,
    });
  }
  if (err.name === "CastError") {
    return res.status(400).json({
      error: `Invalid ${err.path || "id"}: ${err.value}`,
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({
      error:
        "Duplicate resource: a record with these unique details already exists",
    });
  }
  return next(err);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ALLOWED_BOOK_QUERY_PARAMS = [
  "genre",
  "read",
  "author",
  "tag",
  "q",
  "sort",
  "order",
  "limit",
  "page",
];
const VALID_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];
const ALLOWED_SORT_FIELDS = ["title", "year", "rating", "createdAt"];
const ALLOWED_SORT_ORDERS = ["asc", "desc"];

// --- Author Routes ---

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    const author = new Author({
      name: req.body.name,
      born: req.body.born,
    });
    await author.save();
    res.setHeader("Location", `/api/authors/${author.id}`);
    return res.status(201).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.patch("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    if (req.body.name !== undefined) author.name = req.body.name;
    if (req.body.born !== undefined) author.born = req.body.born;

    await author.save();
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.delete("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const hasBooks = await Book.exists({ author: req.params.id });
    if (hasBooks) {
      return res.status(409).json({
        error: "Cannot delete author who still has books",
      });
    }

    await author.deleteOne();
    return res.status(204).end();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

// --- Book Routes ---

app.get("/api/books", async (req, res, next) => {
  try {
    for (const key of Object.keys(req.query)) {
      if (!ALLOWED_BOOK_QUERY_PARAMS.includes(key)) {
        return res
          .status(400)
          .json({ error: `Invalid query parameter: "${key}"` });
      }
      if (Array.isArray(req.query[key])) {
        return res
          .status(400)
          .json({ error: `Repeated query parameter: "${key}"` });
      }
    }

    const { genre, read, author, tag, q, sort, order, limit, page } =
      req.query;

    if (genre !== undefined && !VALID_GENRES.includes(genre)) {
      return res.status(400).json({
        error: `Invalid genre parameter. Allowed: ${VALID_GENRES.join(", ")}`,
      });
    }

    if (read !== undefined && read !== "true" && read !== "false") {
      return res
        .status(400)
        .json({ error: 'Invalid read parameter. Must be "true" or "false"' });
    }

    if (author !== undefined && !mongoose.isValidObjectId(author)) {
      return res
        .status(400)
        .json({ error: "Invalid author parameter: must be a valid ObjectId" });
    }

    if (sort !== undefined && !ALLOWED_SORT_FIELDS.includes(sort)) {
      return res.status(400).json({
        error: `Invalid sort parameter. Allowed: ${ALLOWED_SORT_FIELDS.join(", ")}`,
      });
    }

    if (order !== undefined && !ALLOWED_SORT_ORDERS.includes(order)) {
      return res
        .status(400)
        .json({ error: 'Invalid order parameter. Must be "asc" or "desc"' });
    }

    let parsedLimit = 10;
    if (limit !== undefined) {
      if (!/^\d+$/.test(limit)) {
        return res.status(400).json({
          error: "Invalid limit parameter: must be an integer between 1 and 50",
        });
      }
      parsedLimit = Number(limit);
      if (parsedLimit < 1 || parsedLimit > 50) {
        return res.status(400).json({
          error: "Invalid limit parameter: must be an integer between 1 and 50",
        });
      }
    }

    let parsedPage = 1;
    if (page !== undefined) {
      if (!/^\d+$/.test(page)) {
        return res.status(400).json({
          error: "Invalid page parameter: must be an integer >= 1",
        });
      }
      parsedPage = Number(page);
      if (parsedPage < 1) {
        return res.status(400).json({
          error: "Invalid page parameter: must be an integer >= 1",
        });
      }
    }

    const filter = {};
    if (genre !== undefined) filter.genre = genre;
    if (read !== undefined) filter.read = read === "true";
    if (author !== undefined) filter.author = author;
    if (tag !== undefined && tag.trim() !== "") {
      filter.tags = tag.trim().toLowerCase();
    }
    if (q !== undefined && q.trim() !== "") {
      filter.title = { $regex: escapeRegex(q.trim()), $options: "i" };
    }

    const sortField = sort || "createdAt";
    const sortDir = order === "desc" ? -1 : 1;
    const sortObj = { [sortField]: sortDir };

    const skip = (parsedPage - 1) * parsedLimit;

    const [books, total] = await Promise.all([
      Book.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(parsedLimit)
        .populate("author", "name"),
      Book.countDocuments(filter),
    ]);

    res.setHeader("X-Total-Count", total);
    return res.status(200).json(books);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }
    const book = await Book.findById(req.params.id).populate("author", "name");
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    if (!req.body.author || !mongoose.isValidObjectId(req.body.author)) {
      return res.status(400).json({
        error: "Author must be a valid ObjectId of an existing author",
      });
    }
    const authorExists = await Author.exists({ _id: req.body.author });
    if (!authorExists) {
      return res.status(400).json({
        error: "Referenced author does not exist",
      });
    }

    const book = new Book({
      title: req.body.title,
      author: req.body.author,
      year: req.body.year,
      genre: req.body.genre,
      read: req.body.read,
      rating: req.body.rating,
      tags: req.body.tags,
    });

    await book.save();
    await book.populate("author", "name");
    res.setHeader("Location", `/api/books/${book.id}`);
    return res.status(201).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.put("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    if (!req.body.author || !mongoose.isValidObjectId(req.body.author)) {
      return res.status(400).json({
        error: "Author must be a valid ObjectId of an existing author",
      });
    }
    const authorExists = await Author.exists({ _id: req.body.author });
    if (!authorExists) {
      return res.status(400).json({
        error: "Referenced author does not exist",
      });
    }

    // Complete replacement: optional fields omitted in PUT payload return to schema defaults
    book.title = req.body.title;
    book.author = req.body.author;
    book.year = req.body.year;
    book.genre = req.body.genre !== undefined ? req.body.genre : "other";
    book.read = req.body.read !== undefined ? req.body.read : false;
    book.rating = req.body.rating !== undefined ? req.body.rating : null;
    book.tags = req.body.tags !== undefined ? req.body.tags : [];

    await book.save();
    await book.populate("author", "name");
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    if (req.body.author !== undefined) {
      if (!mongoose.isValidObjectId(req.body.author)) {
        return res.status(400).json({
          error: "Author must be a valid ObjectId of an existing author",
        });
      }
      const authorExists = await Author.exists({ _id: req.body.author });
      if (!authorExists) {
        return res.status(400).json({
          error: "Referenced author does not exist",
        });
      }
      book.author = req.body.author;
    }

    if (req.body.title !== undefined) book.title = req.body.title;
    if (req.body.year !== undefined) book.year = req.body.year;
    if (req.body.genre !== undefined) book.genre = req.body.genre;
    if (req.body.read !== undefined) {
      book.read = req.body.read;
      // If marking as unread and rating not specified, clear rating to maintain valid state
      if (req.body.read === false && req.body.rating === undefined) {
        book.rating = null;
      }
    }
    if (req.body.rating !== undefined) book.rating = req.body.rating;
    if (req.body.tags !== undefined) book.tags = req.body.tags;

    await book.save();
    await book.populate("author", "name");
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    await book.deleteOne();
    return res.status(204).end();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    const books = await Book.find();
    const total = books.length;
    let read = 0;
    let unread = 0;
    let ratedSum = 0;
    let ratedCount = 0;
    const byGenre = {};

    for (const b of books) {
      if (b.read) {
        read++;
      } else {
        unread++;
      }

      if (b.rating !== null && b.rating !== undefined) {
        ratedSum += b.rating;
        ratedCount++;
      }

      byGenre[b.genre] = (byGenre[b.genre] || 0) + 1;
    }

    const averageRating =
      ratedCount > 0 ? Math.round((ratedSum / ratedCount) * 10) / 10 : null;

    return res.status(200).json({
      total,
      read,
      unread,
      averageRating,
      byGenre,
    });
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

// 404 fallback for unmatched /api routes
app.use("/api", (req, res) => {
  return res.status(404).json({ error: "Not found" });
});

// Global error-handling middleware
app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);
  return res.status(500).json({ error: "Something went wrong" });
});

async function startServer() {
  try {
    console.log(`Connecting to MongoDB at ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("Connected to MongoDB.");

    console.log("Ensuring indexes are initialized...");
    await Promise.all([Author.init(), Book.init()]);
    console.log("Indexes initialized.");

    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer();
}

export { app, startServer };
export default app;
