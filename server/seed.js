import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { User } from "./models/User.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const BCRYPT_COST = 12;

async function seed() {
  if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
    console.error(
      "FATAL: SEED_PASSWORD environment variable must be set and at least 8 characters long."
    );
    process.exit(1);
  }
  if (Buffer.byteLength(SEED_PASSWORD, "utf8") > 72) {
    console.error("FATAL: SEED_PASSWORD must be at most 72 UTF-8 bytes.");
    process.exit(1);
  }

  try {
    console.log(`Connecting to MongoDB at ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log("Synchronizing indexes...");
    await Promise.all([
      Author.syncIndexes(),
      Book.syncIndexes(),
      User.syncIndexes(),
    ]);

    console.log("Clearing existing data...");
    await Book.deleteMany({});
    await Author.deleteMany({});
    await User.deleteMany({});

    console.log("Creating users...");
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, BCRYPT_COST);
    const [alice, bob, admin] = await User.insertMany([
      { email: "alice@example.com", passwordHash, role: "user" },
      { email: "bob@example.com", passwordHash, role: "user" },
      { email: "admin@example.com", passwordHash, role: "admin" },
    ]);

    console.log("Inserting authors...");
    const authors = await Author.insertMany([
      { name: "Harper Lee", born: 1926 },
      { name: "George Orwell", born: 1903 },
      { name: "Stephen Hawking", born: 1942 },
      { name: "J.R.R. Tolkien", born: 1892 },
      { name: "Yuval Noah Harari", born: 1976 },
    ]);

    const authorMap = new Map();
    for (const author of authors) {
      authorMap.set(author.name, author._id);
    }

    console.log("Inserting books...");
    const books = await Book.insertMany([
      {
        owner: alice._id,
        title: "To Kill a Mockingbird",
        author: authorMap.get("Harper Lee"),
        year: 1960,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["classic", "courtroom"],
      },
      {
        owner: alice._id,
        title: "1984",
        author: authorMap.get("George Orwell"),
        year: 1949,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["dystopia", "classic"],
      },
      {
        owner: alice._id,
        title: "A Brief History of Time",
        author: authorMap.get("Stephen Hawking"),
        year: 1988,
        genre: "science",
        read: false,
        rating: null,
        tags: ["cosmology", "physics"],
      },
      {
        owner: alice._id,
        title: "The Hobbit",
        author: authorMap.get("J.R.R. Tolkien"),
        year: 1937,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["adventure", "middle-earth"],
      },
      {
        owner: bob._id,
        title: "Animal Farm",
        author: authorMap.get("George Orwell"),
        year: 1945,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["satire", "politics"],
      },
      {
        owner: bob._id,
        title: "The Universe in a Nutshell",
        author: authorMap.get("Stephen Hawking"),
        year: 2001,
        genre: "science",
        read: true,
        rating: 4,
        tags: ["astrophysics"],
      },
      {
        owner: bob._id,
        title: "The Fellowship of the Ring",
        author: authorMap.get("J.R.R. Tolkien"),
        year: 1954,
        genre: "fantasy",
        read: true,
        rating: 5,
        tags: ["fantasy", "epic"],
      },
      {
        owner: bob._id,
        title: "Sapiens: A Brief History of Humankind",
        author: authorMap.get("Yuval Noah Harari"),
        year: 2011,
        genre: "history",
        read: true,
        rating: 5,
        tags: ["anthropology"],
      },
    ]);

    console.log(
      `Database seeded successfully: 3 users (${alice.email}, ${bob.email}, ${admin.email}), ${authors.length} authors, ${books.length} books.`
    );
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

seed();
