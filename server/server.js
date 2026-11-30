import express from "express";
import cors from "cors";
import mongoose from "mongoose";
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

if (process.env.NODE_ENV !== "test") {
  startServer();
}

export { app, startServer };
export default app;
