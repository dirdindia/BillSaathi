import * as xlsxModule from "xlsx";
import fs from "fs";

const XLSX = xlsxModule.default || xlsxModule;

/**
 * Smart Key Mapping Dictionary
 */
function findValue(row, possibleKeys, defaultValue = "") {
  const normalizedRow = {};
  for (const [k, v] of Object.entries(row)) {
    if (k) {
      const cleanKey = String(k)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      normalizedRow[cleanKey] = v;
    }
  }

  for (const key of possibleKeys) {
    const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalizedRow[cleanKey] !== undefined && normalizedRow[cleanKey] !== null) {
      const val = normalizedRow[cleanKey];
      return typeof val === "string" ? val.trim() : val;
    }
  }

  return defaultValue;
}

/**
 * Parse uploaded Excel / CSV workbook into clean product objects
 */
export function parseExcelWorkbook(filePathOrBuffer) {
  let fileBuffer;
  if (Buffer.isBuffer(filePathOrBuffer)) {
    fileBuffer = filePathOrBuffer;
  } else if (typeof filePathOrBuffer === "string") {
    fileBuffer = fs.readFileSync(filePathOrBuffer);
  } else {
    throw new Error("Invalid file source provided to parseExcelWorkbook");
  }

  const workbook = XLSX.read(fileBuffer, { type: "buffer" });

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("No sheet found in uploaded Excel workbook.");
  }

  const worksheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  if (!rawRows || rawRows.length === 0) {
    throw new Error("Excel sheet is empty. Please add product rows.");
  }

  const products = [];

  for (let idx = 0; idx < rawRows.length; idx++) {
    const row = rawRows[idx];

    // Map Name
    const name = findValue(row, ["productname", "itemname", "name", "product", "item", "description", "title"]);
    if (!name || String(name).trim().length < 2) {
      continue; // skip empty or invalid rows
    }

    // Map Category
    const category = findValue(row, ["category", "cat", "group", "department", "type"], "General");

    // Map Barcode
    const barcode = String(findValue(row, ["barcode", "barcodenumber", "upc", "ean", "code"], "")).trim();

    // Map HSN
    const hsn = String(findValue(row, ["hsn", "hsncode", "sac", "hsnsac"], "")).trim();

    // Map Cost Price
    const costPrice = Math.max(
      0,
      Number(findValue(row, ["costprice", "cost", "purchaseprice", "purchaserate", "buyprice", "cp"], 0)) || 0
    );

    // Map Selling Price
    let price = Math.max(
      0,
      Number(findValue(row, ["sellingprice", "saleprice", "price", "rate", "sp", "salerate"], 0)) || 0
    );

    // Map MRP
    let mrp = Math.max(
      0,
      Number(findValue(row, ["mrp", "maximumretailprice", "maxprice"], 0)) || 0
    );

    // Sensible defaults
    if (price === 0 && costPrice > 0) {
      price = Math.round(costPrice * 1.15 * 100) / 100;
    }
    if (mrp === 0) {
      mrp = price > 0 ? price : costPrice;
    }
    if (mrp < price) {
      mrp = price;
    }

    // Map GST Slab
    let rawGst = findValue(row, ["gstrate", "gst", "gstpercent", "tax", "taxrate", "taxpercent"], 0);
    let gstRate = Number(String(rawGst).replace(/[^0-9.]/g, "")) || 0;
    if (![0, 5, 12, 18, 28].includes(gstRate)) {
      if (gstRate > 20) gstRate = 28;
      else if (gstRate > 15) gstRate = 18;
      else if (gstRate > 8) gstRate = 12;
      else if (gstRate > 2) gstRate = 5;
      else gstRate = 0;
    }

    // Map Stock
    const stock = Math.max(
      0,
      Number(findValue(row, ["stock", "quantity", "qty", "openingstock", "count", "inventory"], 10)) || 0
    );

    // Map Unit
    const unit = String(findValue(row, ["unit", "uom", "measurement", "packtype"], "Piece")).trim() || "Piece";

    // Map Min Stock Alert
    const minStockAlert = Math.max(
      0,
      Number(findValue(row, ["minstockalert", "minstock", "lowstock", "reorderlevel", "alertlevel"], 5)) || 5
    );

    // Map Category-Specific Attributes (Batch, Expiry, Brand, IMEI, Size, Color)
    const brand = String(findValue(row, ["brand", "manufacturer", "mfg", "company", "make"], "")).trim();
    const batchNumber = String(findValue(row, ["batch", "batchnumber", "batchno", "lot", "lotno"], "")).trim();
    const expiryDate = String(findValue(row, ["expiry", "expdate", "expirydate", "exp"], "")).trim();
    const imeiSerial = String(findValue(row, ["imei", "serial", "serialno", "serialnumber"], "")).trim();
    const size = String(findValue(row, ["size", "tagsize"], "")).trim();
    const color = String(findValue(row, ["color", "colour", "shade"], "")).trim();

    products.push({
      id: `excel-${Date.now()}-${idx}`,
      name: String(name).trim(),
      category: String(category).trim(),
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
      imeiSerial,
      size,
      color,
      isActive: true,
    });
  }

  return products;
}

/**
 * Generate a pre-formatted Sample Excel Template with realistic sample rows
 */
export function generateSampleExcelBuffer() {
  const sampleData = [
    {
      "Product Name *": "Redmi 13C (4GB 128GB Starshine Green)",
      "Category": "Smartphones",
      "Barcode": "8806095321012",
      "HSN": "85171300",
      "Cost Price (₹)": 7800,
      "Selling Price (₹) *": 8999,
      "MRP (₹)": 9999,
      "GST %": 18,
      "Stock Quantity": 15,
      "Unit": "Piece",
      "Min Stock Alert": 3
    },
    {
      "Product Name *": "Mobile Fast Charger 20W Type-C",
      "Category": "Chargers",
      "Barcode": "8901234567890",
      "HSN": "85044090",
      "Cost Price (₹)": 280,
      "Selling Price (₹) *": 399,
      "MRP (₹)": 499,
      "GST %": 18,
      "Stock Quantity": 50,
      "Unit": "Piece",
      "Min Stock Alert": 10
    },
    {
      "Product Name *": "Braided USB Type-C Cable 1.5m",
      "Category": "Cables",
      "Barcode": "8901234567906",
      "HSN": "85444299",
      "Cost Price (₹)": 90,
      "Selling Price (₹) *": 149,
      "MRP (₹)": 199,
      "GST %": 18,
      "Stock Quantity": 75,
      "Unit": "Piece",
      "Min Stock Alert": 15
    },
    {
      "Product Name *": "Aashirvaad Shudh Chakki Atta 10kg",
      "Category": "Grocery & Staples",
      "Barcode": "8901030841234",
      "HSN": "1101",
      "Cost Price (₹)": 420,
      "Selling Price (₹) *": 480,
      "MRP (₹)": 490,
      "GST %": 0,
      "Stock Quantity": 30,
      "Unit": "Packet",
      "Min Stock Alert": 5
    },
    {
      "Product Name *": "Fortune Sunlite Sunflower Oil 1L",
      "Category": "Edible Oils",
      "Barcode": "8901030845678",
      "HSN": "1512",
      "Cost Price (₹)": 135,
      "Selling Price (₹) *": 165,
      "MRP (₹)": 175,
      "GST %": 5,
      "Stock Quantity": 40,
      "Unit": "Pouch",
      "Min Stock Alert": 8
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);

  // Set column widths for readability
  worksheet["!cols"] = [
    { wch: 38 }, // Product Name
    { wch: 18 }, // Category
    { wch: 16 }, // Barcode
    { wch: 12 }, // HSN
    { wch: 14 }, // Cost Price
    { wch: 16 }, // Selling Price
    { wch: 12 }, // MRP
    { wch: 10 }, // GST %
    { wch: 14 }, // Stock
    { wch: 10 }, // Unit
    { wch: 14 }, // Min Stock Alert
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Inventory Products");

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}

