import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "./models/User.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@example.com")
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const BCRYPT_COST = 12;

async function seedAdmin() {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    console.error(
      "FATAL: ADMIN_PASSWORD environment variable must be set and at least 8 characters long."
    );
    process.exit(1);
  }
  if (Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72) {
    console.error("FATAL: ADMIN_PASSWORD must be at most 72 UTF-8 bytes.");
    process.exit(1);
  }

  try {
    console.log(`Connecting to MongoDB at ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    await User.init();

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_COST);
    const admin = await User.findOneAndUpdate(
      { email: ADMIN_EMAIL },
      { email: ADMIN_EMAIL, passwordHash, role: "admin" },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    console.log(`Admin user ready: ${admin.email} (role: ${admin.role})`);
  } catch (error) {
    console.error("Error seeding admin:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

seedAdmin();
