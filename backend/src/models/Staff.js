import mongoose from "mongoose";
import User from "./User.js";

const staffSchema = new mongoose.Schema({
  staffId: {
    type: String,
    required: [true, "Staff ID is required"],
    unique: true,
    sparse: true,
    trim: true,
  },
});

const Staff = User.discriminator("Staff", staffSchema, "staff");

export default Staff;
