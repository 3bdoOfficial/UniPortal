import { v2 as cloudinary } from "cloudinary";
import {
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_FOLDER,
  CLOUDINARY_URL,
} from "../config/env.js";

let configured = false;

export const isCloudinaryConfigured = () =>
  Boolean(
    CLOUDINARY_URL ||
    (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET),
  );

const ensureCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    const error = new Error(
      "Cloudinary image storage is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.",
    );
    error.statusCode = 500;
    throw error;
  }

  if (!configured) {
    if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
      cloudinary.config({
        cloud_name: CLOUDINARY_CLOUD_NAME,
        api_key: CLOUDINARY_API_KEY,
        api_secret: CLOUDINARY_API_SECRET,
        secure: true,
      });
    } else {
      cloudinary.config({ secure: true });
    }
    configured = true;
  }
};

export const uploadImageBufferToCloudinary = (file, subfolder = "general") => {
  if (!file?.buffer) {
    const error = new Error("Uploaded file buffer is missing.");
    error.statusCode = 400;
    return Promise.reject(error);
  }

  ensureCloudinaryConfigured();

  const cleanSubfolder = String(subfolder || "general")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  const folder = cleanSubfolder
    ? `${CLOUDINARY_FOLDER}/${cleanSubfolder}`
    : CLOUDINARY_FOLDER;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        use_filename: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          const uploadError = new Error(
            error?.message || "Failed to upload image to Cloudinary.",
          );
          uploadError.statusCode = 502;
          reject(uploadError);
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.end(file.buffer);
  });
};

/**
 * Extracts the Cloudinary public_id from a stored Cloudinary secure_url.
 */
export const extractCloudinaryPublicId = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  if (!/^https?:\/\//i.test(imageUrl)) return null;

  try {
    const parsed = new URL(imageUrl);
    if (!parsed.hostname.endsWith("cloudinary.com")) return null;

    // Matches /image/upload/(optional transformations)/(optional v12345/)public_id.ext
    const match = parsed.pathname.match(
      /\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(.+)$/,
    );
    if (!match?.[1]) return null;

    const decodedPath = decodeURIComponent(match[1]);
    return decodedPath.replace(/\.[^./]+$/, "");
  } catch {
    return null;
  }
};

/**
 * Permanently deletes an image stored on Cloudinary by its stored secure_url.
 */
export const deleteImageByUrl = async (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") {
    return { deleted: false, reason: "missing_url" };
  }

  const publicId = extractCloudinaryPublicId(imageUrl);
  if (!publicId) {
    console.warn(
      "[Cloudinary] Could not extract public_id from URL:",
      imageUrl,
    );
    return { deleted: false, reason: "invalid_public_id" };
  }

  if (!isCloudinaryConfigured()) {
    console.warn(
      "[Cloudinary] Service is not configured; skipped deletion:",
      publicId,
    );
    return { deleted: false, reason: "not_configured" };
  }

  try {
    ensureCloudinaryConfigured();
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });

    const isDeleted = result?.result === "ok" || result?.result === "not found";
    if (!isDeleted) {
      console.warn("[Cloudinary] Unexpected destroy response:", {
        publicId,
        result,
      });
    }

    return { deleted: isDeleted, publicId, result: result?.result };
  } catch (error) {
    console.error("[Cloudinary] Failed to delete image:", {
      publicId,
      message: error?.message,
    });
    return { deleted: false, publicId, error };
  }
};

/**
 * Deletes newly uploaded Cloudinary assets during rollback on failure.
 */
export const deleteCloudinaryAssets = async (assets = []) => {
  if (!Array.isArray(assets) || assets.length === 0) return;
  if (!isCloudinaryConfigured()) return;

  ensureCloudinaryConfigured();

  await Promise.all(
    assets
      .filter((asset) => asset?.publicId)
      .map(async (asset) => {
        try {
          await cloudinary.uploader.destroy(asset.publicId, {
            resource_type: "image",
            invalidate: true,
          });
        } catch (error) {
          console.error("[Cloudinary] Rollback deletion failed:", {
            publicId: asset.publicId,
            message: error?.message,
          });
        }
      }),
  );
};
