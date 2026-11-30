import mongoose from "mongoose";
import { toJSONTransform } from "./toJSONTransform.js";

const currentYear = new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [1, "Author name must be between 1 and 100 characters"],
      maxlength: [100, "Author name must be between 1 and 100 characters"],
      unique: true,
    },
    born: {
      type: Number,
      required: false,
      validate: {
        validator: function (v) {
          if (v === null || v === undefined) return true;
          return Number.isInteger(v) && v >= 1000 && v <= currentYear;
        },
        message: () => `Born year must be an integer between 1000 and ${currentYear}`,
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

export const Author = mongoose.model("Author", authorSchema);
export default Author;
