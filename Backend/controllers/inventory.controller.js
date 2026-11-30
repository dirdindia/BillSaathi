import Product from "../models/Product.js";
import Shop from "../models/Shop.js";
import { parseInvoiceImage } from "../services/imageParser.service.js";
import { uploadFileToCloudinary } from "../services/cloudinary.service.js";
import { parseExcelWorkbook, generateSampleExcelBuffer } from "../services/excelParser.service.js";
import fs from "fs/promises";

/**
 * @desc    Get Paginated Inventory Products for the Authenticated Shop
 * @route   GET /api/inventory
 * @access  Private (Owner / Staff)
 */
export const getProducts = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with this user account",
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const skip = (page - 1) * limit;

    const { search, category, stock: stockFilter } = req.query;

    // Base query scoped to tenant shop
    const query = {
      shop: shopId,
      isActive: true,
    };

    // Category filter
    if (category && category !== "All") {
      query.category = category;
    }

    // Stock status filter
    if (stockFilter === "Low" || stockFilter === "low") {
      query.stock = { $gt: 0, $lte: 10 };
    } else if (stockFilter === "OutOfStock" || stockFilter === "out") {
      query.stock = { $lte: 0 };
    } else if (stockFilter === "InStock" || stockFilter === "in") {
      query.stock = { $gt: 10 };
    }

    // Search filter across Name, Barcode, HSN, and Category
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { name: regex },
        { barcode: regex },
        { hsn: regex },
        { category: regex },
        { brand: regex },
        { batchNumber: regex },
        { imeiSerial: regex },
        { modelNumber: regex },
      ];
    }

    // Execute paginated query and total count
    const [products, total] = await Promise.all([
      Product.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    // Summary analytics for the whole shop catalog
    const allShopProducts = await Product.find({ shop: shopId, isActive: true }).lean();
    const categoriesSet = new Set();
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStockValue = 0;

    for (const p of allShopProducts) {
      if (p.category) categoriesSet.add(p.category);
      if (p.stock <= 0) outOfStockCount++;
      else if (p.stock <= 10) lowStockCount++;
      totalStockValue += (p.stock || 0) * (p.price || 0);
    }

    res.status(200).json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
      categories: ["All", ...Array.from(categoriesSet)],
      summary: {
        totalItems: allShopProducts.length,
        lowStockCount,
        outOfStockCount,
        totalStockValue: Math.round(totalStockValue),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a New Inventory Product
 * @route   POST /api/inventory
 * @access  Private (Owner / Staff)
 */
export const createProduct = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with this user account",
      });
    }

    const {
      name,
      category,
      barcode,
      hsn,
      costPrice,
      price,
      mrp,
      gstRate,
      stock,
      unit,
      minStockAlert,
      brand,
      batchNumber,
      expiryDate,
      composition,
      imeiSerial,
      modelNumber,
      warrantyMonths,
      size,
      color,
      dimensions,
      hasSecondaryUnit,
      secondaryUnit,
      unitsPerSecondary,
      secondaryPrice,
      secondaryWholesalePrice,
      packSize,
      wholesalePrice,
      minWholesaleQty,
      wholesaleUnit,
      discountType,
      discountValue,
      freeItemOffer,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product name is required",
      });
    }

    if (price === undefined || Number(price) < 0) {
      return res.status(400).json({
        success: false,
        message: "A valid selling price is required",
      });
    }

    // Check barcode uniqueness within this shop if provided
    if (barcode && barcode.trim()) {
      const existing = await Product.findOne({
        shop: shopId,
        barcode: barcode.trim(),
        isActive: true,
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: `Product with barcode "${barcode.trim()}" already exists (${existing.name})`,
        });
      }
    }

    const product = await Product.create({
      shop: shopId,
      name: name.trim(),
      category: category ? category.trim() : "General",
      barcode: barcode ? barcode.trim() : "",
      hsn: hsn ? hsn.trim() : "",
      costPrice: Number(costPrice) || 0,
      price: Number(price),
      mrp: Number(mrp) || Number(price),
      gstRate: Number(gstRate) || 0,
      stock: Number(stock) || 0,
      unit: unit ? unit.trim() : "Piece",
      minStockAlert: Number(minStockAlert) || 10,
      brand: brand ? brand.trim() : "",
      batchNumber: batchNumber ? batchNumber.trim() : "",
      expiryDate: expiryDate ? expiryDate.trim() : "",
      composition: composition ? composition.trim() : "",
      imeiSerial: imeiSerial ? imeiSerial.trim() : "",
      modelNumber: modelNumber ? modelNumber.trim() : "",
      warrantyMonths: Number(warrantyMonths) || 0,
      size: size ? size.trim() : "",
      color: color ? color.trim() : "",
      dimensions: dimensions ? dimensions.trim() : "",
      hasSecondaryUnit: Boolean(hasSecondaryUnit),
      secondaryUnit: secondaryUnit ? secondaryUnit.trim() : "Strip",
      unitsPerSecondary: Number(unitsPerSecondary) || 1,
      secondaryPrice: Number(secondaryPrice) || 0,
      secondaryWholesalePrice: Number(secondaryWholesalePrice) || 0,
      packSize: Number(packSize) || 1,
      wholesalePrice: Number(wholesalePrice) || 0,
      minWholesaleQty: Number(minWholesaleQty) || 1,
      wholesaleUnit: wholesaleUnit ? wholesaleUnit.trim() : "Box",
      discountType: discountType || "none",
      discountValue: Number(discountValue) || 0,
      freeItemOffer: freeItemOffer ? freeItemOffer.trim() : "",
    });

    res.status(201).json({
      success: true,
      message: `Product "${product.name}" added to inventory successfully`,
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an Existing Product
 * @route   PUT /api/inventory/:id
 * @access  Private (Owner / Staff)
 */
export const updateProduct = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { id } = req.params;

    const product = await Product.findOne({ _id: id, shop: shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your shop inventory",
      });
    }

    const {
      name,
      category,
      barcode,
      hsn,
      costPrice,
      price,
      mrp,
      gstRate,
      stock,
      unit,
      minStockAlert,
      brand,
      batchNumber,
      expiryDate,
      composition,
      imeiSerial,
      modelNumber,
      warrantyMonths,
      size,
      color,
      dimensions,
      hasSecondaryUnit,
      secondaryUnit,
      unitsPerSecondary,
      secondaryPrice,
      secondaryWholesalePrice,
      packSize,
      wholesalePrice,
      minWholesaleQty,
      wholesaleUnit,
      discountType,
      discountValue,
      freeItemOffer,
    } = req.body;

    // Check if new barcode conflicts with another product in this shop
    if (barcode && barcode.trim() && barcode.trim() !== product.barcode) {
      const conflict = await Product.findOne({
        shop: shopId,
        barcode: barcode.trim(),
        _id: { $ne: id },
        isActive: true,
      });
      if (conflict) {
        return res.status(400).json({
          success: false,
          message: `Another product "${conflict.name}" already has barcode "${barcode.trim()}"`,
        });
      }
    }

    if (name !== undefined) product.name = name.trim();
    if (category !== undefined) product.category = category.trim();
    if (barcode !== undefined) product.barcode = barcode.trim();
    if (hsn !== undefined) product.hsn = hsn.trim();
    if (costPrice !== undefined) product.costPrice = Number(costPrice);
    if (price !== undefined) product.price = Number(price);
    if (mrp !== undefined) product.mrp = Number(mrp);
    if (gstRate !== undefined) product.gstRate = Number(gstRate);
    if (stock !== undefined) product.stock = Number(stock);
    if (unit !== undefined) product.unit = unit.trim();
    if (minStockAlert !== undefined) product.minStockAlert = Number(minStockAlert);
    if (brand !== undefined) product.brand = brand.trim();
    if (batchNumber !== undefined) product.batchNumber = batchNumber.trim();
    if (expiryDate !== undefined) product.expiryDate = expiryDate.trim();
    if (composition !== undefined) product.composition = composition.trim();
    if (imeiSerial !== undefined) product.imeiSerial = imeiSerial.trim();
    if (modelNumber !== undefined) product.modelNumber = modelNumber.trim();
    if (warrantyMonths !== undefined) product.warrantyMonths = Number(warrantyMonths) || 0;
    if (size !== undefined) product.size = size.trim();
    if (color !== undefined) product.color = color.trim();
    if (dimensions !== undefined) product.dimensions = dimensions.trim();
    if (hasSecondaryUnit !== undefined) product.hasSecondaryUnit = Boolean(hasSecondaryUnit);
    if (secondaryUnit !== undefined) product.secondaryUnit = secondaryUnit ? secondaryUnit.trim() : "Strip";
    if (unitsPerSecondary !== undefined) product.unitsPerSecondary = Number(unitsPerSecondary) || 1;
    if (secondaryPrice !== undefined) product.secondaryPrice = Number(secondaryPrice) || 0;
    if (secondaryWholesalePrice !== undefined) product.secondaryWholesalePrice = Number(secondaryWholesalePrice) || 0;
    if (packSize !== undefined) product.packSize = Number(packSize) || 1;
    if (wholesalePrice !== undefined) product.wholesalePrice = Number(wholesalePrice) || 0;
    if (minWholesaleQty !== undefined) product.minWholesaleQty = Number(minWholesaleQty) || 1;
    if (wholesaleUnit !== undefined) product.wholesaleUnit = wholesaleUnit ? wholesaleUnit.trim() : "Box";
    if (discountType !== undefined) product.discountType = discountType;
    if (discountValue !== undefined) product.discountValue = Number(discountValue) || 0;
    if (freeItemOffer !== undefined) product.freeItemOffer = freeItemOffer.trim();

    await product.save();

    res.status(200).json({
      success: true,
      message: `Product "${product.name}" updated successfully`,
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a Product
 * @route   DELETE /api/inventory/:id
 * @access  Private (Owner)
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { id } = req.params;

    const product = await Product.findOneAndDelete({ _id: id, shop: shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or already deleted",
      });
    }

    res.status(200).json({
      success: true,
      message: `Product "${product.name}" deleted from inventory`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Quick Stock Update (Increase / Decrease stock)
 * @route   PATCH /api/inventory/:id/stock
 * @access  Private
 */
export const updateStock = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { id } = req.params;
    const {
      delta,
      newStock,
      costPrice,
      price,
      secondaryPrice,
      wholesalePrice,
      batchNumber,
      expiryDate,
    } = req.body;

    const product = await Product.findOne({ _id: id, shop: shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (newStock !== undefined) {
      product.stock = Math.max(0, Number(newStock));
    } else if (delta !== undefined) {
      product.stock = Math.max(0, product.stock + Number(delta));
    }

    // Optional updates along with new stock shipment
    if (costPrice !== undefined && costPrice !== "" && Number(costPrice) >= 0) {
      product.costPrice = Number(costPrice);
    }
    if (price !== undefined && price !== "" && Number(price) >= 0) {
      product.price = Number(price);
    }
    if (secondaryPrice !== undefined && secondaryPrice !== "" && Number(secondaryPrice) >= 0) {
      product.secondaryPrice = Number(secondaryPrice);
    }
    if (wholesalePrice !== undefined && wholesalePrice !== "" && Number(wholesalePrice) >= 0) {
      product.wholesalePrice = Number(wholesalePrice);
    }
    if (batchNumber && String(batchNumber).trim()) {
      product.batchNumber = String(batchNumber).trim();
    }
    if (expiryDate && String(expiryDate).trim()) {
      product.expiryDate = String(expiryDate).trim();
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: `Stock updated for "${product.name}" (${product.stock} ${product.unit})`,
      stock: product.stock,
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Parse Invoice / Bill / Price list image via Gemini AI Vision or Tesseract OCR
 * @route   POST /api/inventory/parse-image
 * @access  Private
 */
export const parseImageInventory = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { image, mimeType, engine, apiKey } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        message: "No image provided. Please upload or snap a photo of your bill or price list.",
      });
    }

    const shop = await Shop.findById(shopId);

    const result = await parseInvoiceImage({
      base64Image: image,
      mimeType: mimeType || "image/jpeg",
      engine: engine || "auto",
      customApiKey: apiKey,
      shopApiKey: shop?.geminiApiKey,
    });

    res.status(200).json(result);
  } catch (error) {
    console.error("parseImageInventory error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to process image.",
    });
  }
};

/**
 * @desc    Bulk Create or Update Products (Used by Image Upload and Excel Import)
 * @route   POST /api/inventory/bulk
 * @access  Private
 */
export const bulkUpsertProducts = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with user",
      });
    }

    const { products } = req.body;
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid array of products to import",
      });
    }

    let insertedCount = 0;
    let updatedCount = 0;

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      if (!p || !p.name || String(p.name).trim().length < 2) {
        continue;
      }

      const name = String(p.name).trim();
      const costPrice = Math.max(0, Number(p.costPrice) || 0);
      let price = Math.max(0, Number(p.price) || 0);
      let mrp = Math.max(0, Number(p.mrp) || 0);
      if (price === 0 && costPrice > 0) price = Math.round(costPrice * 1.15 * 100) / 100;
      if (mrp === 0) mrp = price;
      if (mrp < price) mrp = price;

      const gstRate = [0, 5, 12, 18, 28].includes(Number(p.gstRate)) ? Number(p.gstRate) : 0;
      const stock = Math.max(0, Number(p.stock) || 0);
      const unit = String(p.unit || "Piece").trim();
      const category = String(p.category || "General").trim();
      const hsn = String(p.hsn || "").trim();

      // Barcode handling: if provided, check if existing item has it in this shop
      let barcode = String(p.barcode || "").trim();
      if (!barcode) {
        // Auto-generate clean 13-digit EAN-like barcode
        const rand = Math.floor(1000000000 + Math.random() * 9000000000);
        barcode = `890${rand}`;
      }

      // Check for existing product with this barcode or identical name in this shop
      const existing = await Product.findOne({
        shop: shopId,
        $or: [
          { barcode: barcode },
          { name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } },
        ],
      });

      if (existing) {
        // Update stock and price
        existing.stock += stock;
        if (price > 0) existing.price = price;
        if (costPrice > 0) existing.costPrice = costPrice;
        if (mrp > 0) existing.mrp = mrp;
        if (gstRate) existing.gstRate = gstRate;
        if (category && category !== "General") existing.category = category;
        if (hsn) existing.hsn = hsn;
        if (p.invoiceUrl) existing.invoiceUrl = p.invoiceUrl;
        if (p.brand) existing.brand = String(p.brand).trim();
        if (p.batchNumber) existing.batchNumber = String(p.batchNumber).trim();
        if (p.expiryDate) existing.expiryDate = String(p.expiryDate).trim();
        if (p.imeiSerial) existing.imeiSerial = String(p.imeiSerial).trim();
        if (p.size) existing.size = String(p.size).trim();
        if (p.color) existing.color = String(p.color).trim();
        await existing.save();
        updatedCount++;
      } else {
        // Create new product
        await Product.create({
          shop: shopId,
          name,
          category,
          barcode,
          hsn,
          costPrice,
          price,
          mrp,
          gstRate,
          stock,
          unit,
          brand: String(p.brand || "").trim(),
          batchNumber: String(p.batchNumber || "").trim(),
          expiryDate: String(p.expiryDate || "").trim(),
          imeiSerial: String(p.imeiSerial || "").trim(),
          size: String(p.size || "").trim(),
          color: String(p.color || "").trim(),
          dimensions: String(p.dimensions || "").trim(),
          packSize: Number(p.packSize) || 1,
          invoiceUrl: p.invoiceUrl || "",
          minStockAlert: Number(p.minStockAlert) || 5,
          isActive: true,
        });
        insertedCount++;
      }
    }

    res.status(200).json({
      success: true,
      message: `Successfully processed ${insertedCount + updatedCount} items (${insertedCount} new added, ${updatedCount} existing stock updated)`,
      insertedCount,
      updatedCount,
      totalSaved: insertedCount + updatedCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload Invoice File (PDF / Image) to Cloudinary and Extract Products
 * @route   POST /api/inventory/upload-invoice
 * @access  Private
 */
export const uploadAndParseInvoice = async (req, res, next) => {
  const file = req.file || (req.files && req.files[0]);

  if (!file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an invoice file (PDF, JPG, PNG, WEBP).",
    });
  }

  try {
    const shopId = req.user.shop;
    const { engine, apiKey } = req.body;
    const shop = await Shop.findById(shopId);

    // 1. Upload to Cloudinary using user's specification
    let cloudUrl = "";
    try {
      cloudUrl = await uploadFileToCloudinary(file, "billsaathi/invoices");
    } catch (cErr) {
      console.warn("[UploadInvoice] Cloudinary upload notice:", cErr.message);
    }

    // 2. Read file to Base64 for AI/OCR extraction
    const fileBuffer = await fs.readFile(file.path);
    const base64Data = fileBuffer.toString("base64");

    // 3. Extract Products via Gemini Vision or OCR
    const extractionResult = await parseInvoiceImage({
      base64Image: base64Data,
      mimeType: file.mimetype,
      engine: engine || "auto",
      customApiKey: apiKey,
      shopApiKey: shop?.geminiApiKey,
    });

    // 4. Attach cloud invoiceUrl to extracted items
    const productsWithUrl = (extractionResult.products || []).map((p) => ({
      ...p,
      invoiceUrl: cloudUrl || "",
    }));

    // 5. Clean up temporary local file safely
    await fs.unlink(file.path).catch(() => {});

    res.status(200).json({
      success: true,
      fileUrl: cloudUrl,
      fileName: file.originalname,
      mimeType: file.mimetype,
      engine: extractionResult.engine,
      model: extractionResult.model,
      products: productsWithUrl,
      message: cloudUrl
        ? `Invoice saved to Cloudinary & extracted ${productsWithUrl.length} products.`
        : `Extracted ${productsWithUrl.length} products from invoice.`,
    });
  } catch (error) {
    console.error("uploadAndParseInvoice error:", error);

    // Clean up temp file on failure
    if (file?.path) {
      await fs.unlink(file.path).catch(() => {});
    }

    res.status(500).json({
      success: false,
      message: error.message || "Failed to process uploaded invoice.",
    });
  }
};

/**
 * @desc    Upload and Parse Excel / CSV file into Inventory Products
 * @route   POST /api/inventory/upload-excel
 * @access  Private
 */
export const uploadAndParseExcel = async (req, res, next) => {
  const file = req.file || (req.files && req.files[0]);

  if (!file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an Excel spreadsheet (.xlsx, .xls, .csv).",
    });
  }

  try {
    const products = parseExcelWorkbook(file.path);

    // Clean up temp file
    await fs.unlink(file.path).catch(() => {});

    res.status(200).json({
      success: true,
      count: products.length,
      fileName: file.originalname,
      products,
      message: `Successfully parsed ${products.length} products from ${file.originalname}. Please review before saving.`,
    });
  } catch (error) {
    console.error("uploadAndParseExcel error:", error);

    if (file?.path) {
      await fs.unlink(file.path).catch(() => {});
    }

    res.status(400).json({
      success: false,
      message: error.message || "Failed to parse Excel file.",
    });
  }
};

/**
 * @desc    Download Sample Excel Template for Bulk Inventory Upload
 * @route   GET /api/inventory/sample-template
 * @access  Private
 */
export const downloadSampleExcelTemplate = async (req, res, next) => {
  try {
    const buffer = generateSampleExcelBuffer();

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="BillSaathi_Inventory_Template.xlsx"'
    );
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};





