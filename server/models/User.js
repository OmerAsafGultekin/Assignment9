import mongoose from "mongoose";
import { toJSONTransform } from "./toJSONTransform.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
      validate: {
        validator: (v) => EMAIL_REGEX.test(v),
        message: "Email must be a valid email address",
      },
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ["user", "admin"],
        message: "Role must be either user or admin",
      },
      default: "user",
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

export const User = mongoose.model("User", userSchema);
export default User;
