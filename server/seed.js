import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

async function seed() {
  try {
    console.log(`Connecting to MongoDB at ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log("Ensuring indexes are initialized...");
    await Promise.all([Author.init(), Book.init()]);

    console.log("Clearing existing data...");
    await Book.deleteMany({});
    await Author.deleteMany({});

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
        title: "To Kill a Mockingbird",
        author: authorMap.get("Harper Lee"),
        year: 1960,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["classic", "courtroom"],
      },
      {
        title: "1984",
        author: authorMap.get("George Orwell"),
        year: 1949,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["dystopia", "classic"],
      },
      {
        title: "Animal Farm",
        author: authorMap.get("George Orwell"),
        year: 1945,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["satire", "politics"],
      },
      {
        title: "A Brief History of Time",
        author: authorMap.get("Stephen Hawking"),
        year: 1988,
        genre: "science",
        read: false,
        rating: null,
        tags: ["cosmology", "physics"],
      },
      {
        title: "The Universe in a Nutshell",
        author: authorMap.get("Stephen Hawking"),
        year: 2001,
        genre: "science",
        read: true,
        rating: 4,
        tags: ["astrophysics"],
      },
      {
        title: "The Hobbit",
        author: authorMap.get("J.R.R. Tolkien"),
        year: 1937,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["adventure", "middle-earth"],
      },
      {
        title: "The Fellowship of the Ring",
        author: authorMap.get("J.R.R. Tolkien"),
        year: 1954,
        genre: "fantasy",
        read: true,
        rating: 5,
        tags: ["fantasy", "epic"],
      },
      {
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
      `Database seeded successfully: ${authors.length} authors, ${books.length} books.`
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
