import mongoose from "mongoose";
import { serviceItemSchema } from "./Service.js";

const formResponseSchema = new mongoose.Schema(
  {
    fieldId: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["text", "textarea", "file", "select"],
      required: true,
    },
    value: {
      type: String,
      trim: true,
      default: "",
    },
    fileUrl: {
      type: String,
      default: "",
    },
    fileName: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

const serviceRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
      index: true,
    },
    studentId: {
      type: String,
      trim: true,
      default: "",
    },
    studentName: {
      type: String,
      trim: true,
      default: "",
    },
    requestNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
    },
    serviceName: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
      minlength: [3, "Service name must be at least 3 characters"],
      maxlength: [200, "Service name cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    services: {
      type: [serviceItemSchema],
      default: [],
    },
    formResponses: {
      type: [formResponseSchema],
      default: [],
    },
    imageUrl: {
      type: String,
      default: "",
    },
    totalFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "In Review",
        "Approved",
        "Rejected",
        "Completed",
        "Cancelled",
      ],
      default: "Pending",
    },
    staffNote: {
      type: String,
      trim: true,
      maxlength: [500, "Staff note cannot exceed 500 characters"],
      default: "",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

const ServiceRequest = mongoose.model("ServiceRequest", serviceRequestSchema);

export default ServiceRequest;