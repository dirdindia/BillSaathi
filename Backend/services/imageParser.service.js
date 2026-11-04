import { createWorker } from "tesseract.js";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

/**
 * Filter out non-product text (addresses, terms, headers, footers)
 */
const JUNK_KEYWORDS = [
  "place of supply", "main road", "station road", "surajpur", "raipur",
  "chhattisgarh", "terms & conditions", "terms and conditions",
  "manufacturing defect", "returned only", "goods once", "inventory record",
  "declaration", "authorised signatory", "authorized signatory",
  "bank name", "ifsc code", "account no", "sub total", "grand total",
  "cgst", "sgst", "igst", "tax invoice", "cash memo", "bill of supply",
  "for Ramesh", "for store", "customer copy", "original for recipient"
];

/**
 * Clean & validate products extracted by AI, PDF parser, or OCR
 */
function normalizeProducts(items = []) {
  if (!Array.isArray(items)) return [];

  return items
    .filter((p) => {
      if (!p || typeof p !== "object" || !p.name) return false;
      const name = String(p.name).trim();
      if (name.length < 3) return false;

      const lower = name.toLowerCase();
      // Reject any non-product headers or terms
      if (JUNK_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()))) {
        return false;
      }

      // Reject concatenated string of codes like "SmartphonesPiece Pcs8806..."
      if (/^[a-zA-Z]+Piece\s*Pcs\d+/i.test(name)) {
        return false;
      }

      return true;
    })
    .map((p, idx) => {
      let name = String(p.name).trim();

      // Clean up common OCR/parser artifacts from name
      name = name
        .replace(/^[\d\s.\-•*#)]+/, "")
        .replace(/Piece\s*Pcs\d+.*$/i, "")
        .trim();

      const costPrice = Math.max(0, Number(p.costPrice) || 0);
      let price = Math.max(0, Number(p.price) || 0);
      let mrp = Math.max(0, Number(p.mrp) || 0);

      // Sensible price defaults
      if (price === 0 && costPrice > 0) {
        price = Math.round(costPrice * 1.15 * 100) / 100; // 15% default margin
      }
      if (mrp === 0) {
        mrp = price > 0 ? price : costPrice;
      }
      if (mrp < price) {
        mrp = price;
      }

      // Valid GST slabs: 0, 5, 12, 18, 28
      let gstRate = Number(p.gstRate);
      if (![0, 5, 12, 18, 28].includes(gstRate)) {
        if (gstRate > 20) gstRate = 28;
        else if (gstRate > 15) gstRate = 18;
        else if (gstRate > 8) gstRate = 12;
        else if (gstRate > 2) gstRate = 5;
        else gstRate = 0;
      }

      const stock = Math.max(1, Number(p.stock) || 1);
      const unit = String(p.unit || "Piece").trim();
      const category = String(p.category || "General").trim();
      const barcode = String(p.barcode || "").trim();
      const hsn = String(p.hsn || "").trim();

      return {
        id: `extracted-${Date.now()}-${idx}`,
        name: name || "Item " + (idx + 1),
        category,
        barcode,
        hsn,
        costPrice,
        price,
        mrp,
        gstRate,
        stock,
        unit,
        invoiceUrl: p.invoiceUrl || "",
        minStockAlert: 5,
        isActive: true,
      };
    });
}

/**
 * Intelligent rule-based text parser for Indian invoices & PDF text lines
 */
function parseTextToProducts(rawText = "") {
  if (!rawText) return [];

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const extracted = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    // Skip obvious non-product lines
    if (JUNK_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()))) {
      continue;
    }

    // Must contain letters (at least 3 characters)
    const lettersMatch = line.match(/[a-zA-Z\u0900-\u097F]{3,}/g);
    if (!lettersMatch) continue;

    // Detect unit in line
    let detectedUnit = "Piece";
    const unitMatch = line.match(/\b(box|boxes|pkt|pkts|packet|packets|pcs|piece|pieces|kg|kgs|ltr|litre|litres|gm|grams|bottle|bottles|bag|bags|nos|ctn|carton|pouch|pouches|strip|strips)\b/i);
    if (unitMatch) {
      const u = unitMatch[1].toLowerCase();
      if (u.startsWith("box")) detectedUnit = "Box";
      else if (u.startsWith("pkt") || u.startsWith("packet")) detectedUnit = "Packet";
      else if (u.startsWith("kg")) detectedUnit = "Kg";
      else if (u.startsWith("ltr") || u.startsWith("litre")) detectedUnit = "Litre";
      else if (u.startsWith("bottle")) detectedUnit = "Bottle";
      else if (u.startsWith("bag")) detectedUnit = "Bag";
      else if (u.startsWith("pouch")) detectedUnit = "Pouch";
      else if (u.startsWith("strip")) detectedUnit = "Strip";
      else detectedUnit = "Piece";
    }

    // Detect GST slab
    let gstRate = 0;
    const gstMatch = line.match(/\b(0|5|12|18|28)\s*%/);
    if (gstMatch) {
      gstRate = Number(gstMatch[1]);
    }

    // Search for numbers in line (quantities, prices, HSNs)
    const allNumbers = (line.match(/\b\d+(?:\.\d{1,2})?\b/g) || []).map(Number);
    if (allNumbers.length === 0) continue;

    // Look for 4 to 8 digit HSN code
    let hsn = "";
    const hsnMatch = line.match(/\b([1-9]\d{3,7})\b/);
    if (hsnMatch && Number(hsnMatch[1]) > 999 && Number(hsnMatch[1]) < 99999999) {
      if (![2023, 2024, 2025, 2026, 2027].includes(Number(hsnMatch[1]))) {
        hsn = hsnMatch[1];
      }
    }

    // Extract product name
    let candidateName = line
      .replace(/^[\d\s.\-•*#)]+/, "")
      .replace(/\b(0|5|12|18|28)\s*%/g, "")
      .replace(/\b(box|boxes|pkt|pkts|packet|packets|pcs|piece|pieces|kg|kgs|ltr|litre|litres|gm|grams|bottle|bottles|bag|bags|nos|ctn|carton|pouch|pouches|strip|strips)\b/gi, "")
      .replace(/\b\d+(?:\.\d{1,2})?\b/g, "")
      .replace(/[|/\\@#$%^&*_=+~`]/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();

    if (candidateName.length < 3) continue;

    // Filter numbers for price & quantity
    const numbers = allNumbers.filter((n) => {
      if (hsn && n === Number(hsn)) return false;
      if (n === gstRate) return false;
      return true;
    });

    let stock = 1;
    let costPrice = 0;

    if (numbers.length >= 3) {
      stock = Math.max(1, Math.round(numbers[0]));
      costPrice = numbers[1];
    } else if (numbers.length === 2) {
      const [n1, n2] = numbers;
      if (n1 <= 500 && n2 > n1) {
        stock = Math.max(1, Math.round(n1));
        costPrice = n2;
      } else if (n2 <= 500 && n1 > n2) {
        costPrice = n1;
        stock = Math.max(1, Math.round(n2));
      } else {
        costPrice = Math.max(n1, n2);
      }
    } else if (numbers.length === 1) {
      costPrice = numbers[0];
    }

    const price = Math.round(costPrice * 1.15 * 100) / 100;

    extracted.push({
      name: candidateName,
      category: "General",
      barcode: "",
      hsn,
      costPrice,
      price,
      mrp: price,
      gstRate,
      stock,
      unit: detectedUnit,
    });
  }

  return normalizeProducts(extracted);
}

/**
 * Call Google Gemini Vision API via native fetch with auto-retry
 */
async function callGeminiVision(cleanBase64, mimeType, apiKey) {
  const prompt = `You are a high-accuracy Indian retail inventory and billing assistant.
Analyze this invoice / purchase bill (which may be a PDF or photo of an Indian retail or mobile store bill).

CRITICAL INSTRUCTIONS:
1. ONLY extract actual merchandise / product line items from the bill table.
2. STRICTLY DO NOT extract store address, customer address, place of supply, GSTIN, invoice date/number, terms & conditions, warranty statements, or footer notes as products!
3. For each real product item, extract:
- name: string (Clean product title, e.g. "Redmi 13C (4GB 128GB)", "Mobile Charger 20W Type-C", "USB Data Cable Type-C 1m", "Power Bank 10000mAh", "Tempered Glass Screen Protector", "Mobile Back Cover")
- category: string (Appropriate retail category, e.g. "Smartphones", "Chargers", "Cables", "Power Banks", "Accessories", "General")
- barcode: string (Pure numeric barcode if printed, e.g. "8806095321012", "8901234567890", else empty string "")
- hsn: string (4 to 8 digit HSN/SAC code, e.g. "85171300", "85044090", "85444299", else empty string "")
- costPrice: number (Wholesale / purchase price per unit before tax)
- price: number (Retail selling price or MRP)
- mrp: number (MRP if mentioned, else equal to selling price)
- gstRate: number (GST tax rate: 0, 5, 12, 18, or 28)
- stock: number (Quantity purchased / received)
- unit: string (Piece, Pcs, Packet, Box, etc.)

Return ONLY a valid JSON array of these product objects. No commentary or markdown backticks.`;

  // Active models in Google AI Studio
  const models = [
    "gemini-2.5-flash",
    "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-pro",
  ];

  let lastError = null;

  for (const model of models) {
    try {
      console.log(`[Gemini Vision] Attempting model: ${model}...`);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: mimeType || "application/pdf",
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error?.message || `Status ${response.status}`;
        console.warn(`[Gemini Vision] Model ${model} returned error: ${errMsg}`);

        // If 503 (high demand), short pause then continue to next model
        if (response.status === 503 || response.status === 429) {
          await new Promise((r) => setTimeout(r, 1000));
        }

        throw new Error(errMsg);
      }

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";

      // Clean potential code fences if returned
      const cleanJson = rawText.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
      const parsed = JSON.parse(cleanJson);
      const normalized = normalizeProducts(parsed);

      console.log(`[Gemini Vision] Successfully extracted ${normalized.length} products using ${model}!`);

      return {
        success: true,
        modelUsed: model,
        products: normalized,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Gemini Vision API request failed on all models.");
}

/**
 * Call Tesseract OCR on Image Buffer
 */
async function callTesseractOCR(imageBuffer) {
  let worker = null;
  try {
    worker = await createWorker("eng");
    const ret = await worker.recognize(imageBuffer);
    const rawText = ret.data?.text || "";
    const products = parseTextToProducts(rawText);

    return {
      success: true,
      rawText,
      products,
    };
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

/**
 * Main Controller Service for Image/PDF-to-Inventory
 */
export async function parseInvoiceImage({
  base64Image,
  mimeType = "image/jpeg",
  engine = "auto", // "gemini" | "tesseract" | "auto"
  customApiKey = "",
  shopApiKey = "",
}) {
  if (!base64Image) {
    throw new Error("No invoice data provided. Please upload a clear image or PDF.");
  }

  // Strip data URL prefix if present ("data:image/jpeg;base64,....")
  let cleanBase64 = base64Image;
  let detectedMime = mimeType;
  if (base64Image.includes(",")) {
    const parts = base64Image.split(",");
    const header = parts[0];
    cleanBase64 = parts[1];
    const mimeMatch = header.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64/);
    if (mimeMatch) {
      detectedMime = mimeMatch[1];
    }
  }

  const isPdf =
    detectedMime === "application/pdf" ||
    detectedMime.includes("pdf");

  // Determine Gemini API key
  const effectiveApiKey =
    (customApiKey && customApiKey.trim()) ||
    (shopApiKey && shopApiKey.trim()) ||
    (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) ||
    "";

  // 1. If Gemini Vision requested or available, try Gemini first (Works on both Images & PDFs)
  if ((engine === "gemini" || engine === "auto") && effectiveApiKey) {
    try {
      const geminiResult = await callGeminiVision(cleanBase64, isPdf ? "application/pdf" : detectedMime, effectiveApiKey);
      return {
        success: true,
        engine: "gemini",
        model: geminiResult.modelUsed,
        products: geminiResult.products,
        message: `Extracted ${geminiResult.products.length} product(s) using Google Gemini AI Vision.`,
      };
    } catch (geminiError) {
      console.error("[ImageParser] Gemini Vision Error:", geminiError.message);

      // If user specifically asked for Gemini, rethrow error so they know why
      if (engine === "gemini") {
        throw new Error(`Gemini AI Vision failed: ${geminiError.message}`);
      }

      console.info("[ImageParser] Falling back to local parser...");
    }
  }

  // 2. Handle PDF Document fallback via Local PDF Text Engine (Zero Key Required)
  if (isPdf) {
    try {
      const pdfBuffer = Buffer.from(cleanBase64, "base64");
      const pdfData = await pdfParse(pdfBuffer);
      const rawText = pdfData.text || "";

      if (rawText.trim().length > 20) {
        const products = parseTextToProducts(rawText);
        if (products.length > 0) {
          return {
            success: true,
            engine: "pdf-local",
            model: "Local PDF Text Engine",
            products,
            rawText,
            message: `Extracted ${products.length} product(s) from PDF invoice.`,
          };
        }
      }

      throw new Error(
        "This PDF appears to be an image scan with no digital text layer. For scanned photo PDFs, please provide a working Gemini API Key or upload a JPG/PNG photo."
      );
    } catch (pdfErr) {
      console.error("[ImageParser] Local PDF parsing error:", pdfErr.message);
      throw new Error(`PDF extraction error: ${pdfErr.message}`);
    }
  }

  // 3. Handle Image files via Local Tesseract OCR
  try {
    const imageBuffer = Buffer.from(cleanBase64, "base64");
    const tesseractResult = await callTesseractOCR(imageBuffer);

    return {
      success: true,
      engine: "tesseract",
      model: "Local Tesseract OCR",
      products: tesseractResult.products,
      rawText: tesseractResult.rawText,
      message: `Extracted ${tesseractResult.products.length} candidate product(s) using Local OCR.`,
    };
  } catch (tesseractError) {
    console.error("[ImageParser] Tesseract OCR Error:", tesseractError.message);
    throw new Error(
      `Image OCR failed: ${tesseractError.message}. For best results, configure a free Google Gemini API Key.`
    );
  }
}
