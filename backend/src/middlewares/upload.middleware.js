import multer from "multer";

// Store incoming files in memory first so auth, roles, and payloads are verified before uploading to Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error("Only JPG, PNG, and WEBP images are allowed.");
    error.statusCode = 400;
    cb(error);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
    files: 30,
  },
});

export const uploadRequestImage = upload.single("image");
export const uploadAnnouncementImage = upload.single("image");
export const uploadProfileAvatar = upload.single("image");
export const uploadRequestFiles = upload.any();