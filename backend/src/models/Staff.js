import mongoose from "mongoose";
import User from "./User.js";
import { ACADEMIC_TEXT_RE } from "../utils/userHelpers.js";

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
