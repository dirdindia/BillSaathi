import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import fs from "fs/promises";
import path from "path";

/**
 * Upload single or multiple files to Cloudinary
 * Uses the exact logic provided with ES module adaptation
 */
export const uploadFileToCloudinary = async (file, customFolder = "billsaathi/invoices") => {
  if (!file || !file.path) {
    throw new Error("No file provided for Cloudinary upload");
  }

  // If Cloudinary is not configured, return null gracefully without throwing fatal error
  if (!isCloudinaryConfigured()) {
    console.warn("[Cloudinary] Credentials not configured in .env. Skipping cloud upload.");
    return null;
  }

  const originalName =
    path.parse(file.originalname).name.replace(/\s/g, "_") + "_" + Date.now();

  // Detect type based on file mimetype
  let resourceType = "auto";
  if (file.mimetype.startsWith("video/")) resourceType = "video";
  else if (file.mimetype.startsWith("image/")) resourceType = "image";
  else if (file.mimetype.startsWith("audio/")) resourceType = "video";
  else resourceType = "raw"; // for PDFs, docs, etc.

  const options = {
    folder: customFolder,
    resource_type: resourceType,
    public_id: originalName,
    use_filename: true,
    unique_filename: false,
    overwrite: false,
  };

  if (resourceType === "image") {
    options.transformation = [
      { width: 1600, crop: "limit" },
      { quality: "auto" },
      { fetch_format: "auto" },
    ];
  }

  if (resourceType === "video") {
    options.format = "mp4";
    options.video_codec = "h264";
    options.chunk_size = 6000000;
  }

  const uploadResult = await cloudinary.uploader.upload(file.path, options);
  return uploadResult.secure_url;
};

/**
 * Multi-file upload helper matching user's exact specification
 */
export const uploadMultipleToCloudinary = async (files, customFolder = "billsaathi/invoices") => {
  const fileArray = Array.isArray(files) ? files : [files];
  const urls = [];

  for (const file of fileArray) {
    try {
      const url = await uploadFileToCloudinary(file, customFolder);
      if (url) urls.push(url);
    } catch (err) {
      console.error(`[Cloudinary] Failed to upload ${file.originalname}:`, err.message);
    }
  }

  return urls;
};

