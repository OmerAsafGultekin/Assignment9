import mongoose from "mongoose";
import { toJSONTransform } from "./toJSONTransform.js";

const currentYear = new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [1, "Title must be between 1 and 100 characters"],
      maxlength: [100, "Title must be between 1 and 100 characters"],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author reference is required"],
    },
    year: {
      type: Number,
      required: [true, "Year is required"],
      validate: {
        validator: function (v) {
          return Number.isInteger(v) && v >= 1000 && v <= currentYear;
        },
        message: () => `Year must be an integer between 1000 and ${currentYear}`,
      },
    },
    genre: {
      type: String,
      enum: {
        values: [
          "fiction",
          "non-fiction",
          "science",
          "history",
          "fantasy",
          "other",
        ],
        message:
          "Genre must be one of: fiction, non-fiction, science, history, fantasy, other",
      },
      default: "other",
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator: function (v) {
            if (v === null || v === undefined) return true;
            return Number.isInteger(v) && v >= 1 && v <= 5;
          },
          message: "Rating must be an integer between 1 and 5, or null",
        },
        {
          validator: function (v) {
            if (v === null || v === undefined) return true;
            return this.read === true;
          },
          message: "A rating is allowed only when read is true",
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, "Tag must be between 1 and 20 characters"],
          maxlength: [20, "Tag must be between 1 and 20 characters"],
        },
      ],
      default: [],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length <= 5;
        },
        message: "A book can have at most 5 tags",
      },
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: {
      transform: toJSONTransform,
    },
  }
);

bookSchema.index(
  { owner: 1, title: 1, author: 1 },
  {
    unique: true,
    collation: { locale: "en", strength: 2 },
  }
);

export const Book = mongoose.model("Book", bookSchema);
export default Book;
