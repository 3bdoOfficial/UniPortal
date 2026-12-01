import mongoose from "mongoose";

const serviceItemSchema = new mongoose.Schema(
  {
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
      enum: ["Pending", "In Review", "Approved", "Rejected", "Completed", "Cancelled"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  },
);

const ServiceRequest = mongoose.model("ServiceRequest", serviceRequestSchema);

export default ServiceRequest;
