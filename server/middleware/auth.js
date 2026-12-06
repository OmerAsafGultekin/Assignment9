import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/User.js";

function sendUnauthorized(res) {
  res.setHeader("WWW-Authenticate", "Bearer");
  return res.status(401).json({ error: "Authentication required" });
}

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendUnauthorized(res);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendUnauthorized(res);
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return sendUnauthorized(res);
  }

  if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
    return sendUnauthorized(res);
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return sendUnauthorized(res);
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: insufficient permissions" });
    }
    return next();
  };
}
