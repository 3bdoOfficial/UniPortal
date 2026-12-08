import mongoose from "mongoose";

/**
 * Reusable sub-schema for service snapshots stored inside a ServiceRequest.
 * Keeps historical request items intact even if a service is later edited or deleted.
 */
export const serviceItemSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
    },
    serviceId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    processingTime: { type: String, trim: true, default: "" },
    fee: { type: Number, default: 0, min: 0 },
    requirements: { type: [String], default: [] },
    requiredDocuments: { type: [String], default: [] },
  },
  { _id: false },
);

/**
 * Sub-schema for custom student input/document/selection fields configured
 * by Staff on each service.
 */
export const serviceFormFieldSchema = new mongoose.Schema(
  {
    fieldId: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: [true, "Field label is required"],
      trim: true,
      maxlength: [120, "Field label cannot exceed 120 characters"],
    },
    type: {
      type: String,
      enum: ["text", "textarea", "file", "select"],
      required: [true, "Field type is required"],
    },
    required: {
      type: Boolean,
      default: true,
    },
    placeholder: {
      type: String,
      trim: true,
      default: "",
      maxlength: [200, "Placeholder cannot exceed 200 characters"],
    },
    helpText: {
      type: String,
      trim: true,
      default: "",
      maxlength: [300, "Help text cannot exceed 300 characters"],
    },
    options: {
      type: [String],
      default: [],
    },
    acceptedFileTypes: {
      type: [String],
      default: [],
    },
  },
  { _id: false },
);

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Service title is required"],
      trim: true,
      minlength: [3, "Service title must be at least 3 characters"],
      maxlength: [120, "Service title cannot exceed 120 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: [80, "Category cannot exceed 80 characters"],
      index: true,
    },
    department: {
      type: String,
      trim: true,
      default: "",
      maxlength: [100, "Department cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Service description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    processingTime: {
      type: String,
      trim: true,
      default: "",
      maxlength: [80, "Processing time cannot exceed 80 characters"],
    },
    fee: {
      type: Number,
      default: 0,
      min: [0, "Fee cannot be negative"],
    },
    keywords: {
      type: [String],
      default: [],
    },
    formFields: {
      type: [serviceFormFieldSchema],
      default: [],
    },
    popular: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["active", "draft"],
      default: "active",
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

const Service = mongoose.model("Service", serviceSchema);

export default Service;
