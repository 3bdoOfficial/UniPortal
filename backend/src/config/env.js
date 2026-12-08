import "dotenv/config";

export const PORT = process.env.PORT || 5000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
export const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
if (!process.env.JWT_SECRET?.trim()) {
  throw new Error("JWT_SECRET environment variable is required.");
}

export const JWT_SECRET = process.env.JWT_SECRET.trim();
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export const ADMIN_FIRST_NAME = process.env.ADMIN_FIRST_NAME || "System";
export const ADMIN_LAST_NAME = process.env.ADMIN_LAST_NAME || "Admin";
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
export const ADMIN_ID = process.env.ADMIN_ID;

export const CLOUDINARY_URL = process.env.CLOUDINARY_URL?.trim() || "";
export const CLOUDINARY_CLOUD_NAME =
  process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY?.trim() || "";
export const CLOUDINARY_API_SECRET =
  process.env.CLOUDINARY_API_SECRET?.trim() || "";
export const CLOUDINARY_FOLDER =
  process.env.CLOUDINARY_FOLDER?.trim() || "uniportal";
