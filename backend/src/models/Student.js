import mongoose from "mongoose";
import User from "./User.js";
import {
  ACADEMIC_TEXT_RE,
  STUDENT_ID_RE,
  isValidPhone,
} from "../utils/userHelpers.js";

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: [true, "Student ID is required"],
    unique: true,
    sparse: true,
    trim: true,
    match: [STUDENT_ID_RE, "Student ID must be exactly 7 digits"],
  },
  faculty: {
    type: String,
    required: [true, "Faculty is required"],
    trim: true,
    minlength: [2, "Faculty must be at least 2 characters"],
    maxlength: [100, "Faculty cannot exceed 100 characters"],
    match: [
      ACADEMIC_TEXT_RE,
      "Faculty must contain letters only (numbers are not allowed)",
    ],
  },
  department: {
    type: String,
    required: [true, "Department is required"],
    trim: true,
    minlength: [2, "Department must be at least 2 characters"],
    maxlength: [100, "Department cannot exceed 100 characters"],
    match: [
      ACADEMIC_TEXT_RE,
      "Department must contain letters only (numbers are not allowed)",
    ],
  },
  academicYear: {
    type: String,
    required: [true, "Academic year is required"],
    enum: {
      values: ["First Year", "Second Year", "Third Year", "Fourth Year"],
      message:
        "Academic year must be First Year, Second Year, Third Year, or Fourth Year",
    },
  },
  phone: {
    type: String,
    required: [true, "Phone number is required"],
    trim: true,
    validate: {
      validator: isValidPhone,
      message:
        "Please provide a valid phone number (7-15 digits, optional country code)",
    },
  },
});

const Student = User.discriminator("Student", studentSchema, "student");

export default Student;
