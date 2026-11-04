import { Router } from "express";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  parseImageInventory,
  uploadAndParseInvoice,
  uploadAndParseExcel,
  downloadSampleExcelTemplate,
  bulkUpsertProducts,
} from "../controllers/inventory.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { uploadInvoice } from "../middlewares/upload.middleware.js";

const router = Router();

// All inventory endpoints require authentication
router.use(protect);

// Sample Excel Template Download
router.get("/sample-template", downloadSampleExcelTemplate);

router.route("/")
  .get(getProducts)
  .post(createProduct);

// Multipart Upload to Cloudinary + AI Vision Parsing (PDF or Image)
router.post("/upload-invoice", uploadInvoice.single("invoice"), uploadAndParseInvoice);

// Excel / CSV Spreadsheet Upload
router.post("/upload-excel", uploadInvoice.single("file"), uploadAndParseExcel);

// JSON Base64 Image Parsing
router.post("/parse-image", parseImageInventory);

// Bulk Upload (used by Image & Excel imports)
router.post("/bulk", bulkUpsertProducts);

router.route("/:id")
  .put(updateProduct)
  .delete(deleteProduct);

router.patch("/:id/stock", updateStock);

export default router;

