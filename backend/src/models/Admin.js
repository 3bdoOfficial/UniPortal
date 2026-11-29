import mongoose from "mongoose";
import User from "./User.js";

const adminSchema = new mongoose.Schema({
  adminId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
  },
});

const Admin = User.discriminator("Admin", adminSchema, "admin");

export default Admin;
