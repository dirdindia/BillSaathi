/**
 * Category & Industry Adaptation Helper for BillSaathi Universal POS
 */

export const CATEGORY_TYPES = {
  PHARMACY: "pharmacy",
  ELECTRONICS: "electronics",
  APPAREL: "apparel",
  WHOLESALE: "wholesale",
  HARDWARE: "hardware",
  KIRANA: "kirana",
  GENERAL: "general",
};

/**
 * Normalizes any freeform or standard shop category string into a known Category Type
 */
export const getCategoryType = (rawCategory = "") => {
  if (!rawCategory) return CATEGORY_TYPES.KIRANA;
  const c = String(rawCategory).toLowerCase().trim();

  if (
    c.includes("pharmacy") ||
    c.includes("medical") ||
    c.includes("chemist") ||
    c.includes("drug") ||
    c.includes("health")
  ) {
    return CATEGORY_TYPES.PHARMACY;
  }

  if (
    c.includes("electronic") ||
    c.includes("mobile") ||
    c.includes("phone") ||
    c.includes("computer") ||
    c.includes("gadget") ||
    c.includes("appliance")
  ) {
    return CATEGORY_TYPES.ELECTRONICS;
  }

  if (
    c.includes("apparel") ||
    c.includes("garment") ||
    c.includes("cloth") ||
    c.includes("footwear") ||
    c.includes("shoe") ||
    c.includes("fashion") ||
    c.includes("boutique") ||
    c.includes("textile")
  ) {
    return CATEGORY_TYPES.APPAREL;
  }

  if (
    c.includes("wholesale") ||
    c.includes("distribut") ||
    c.includes("trader") ||
    c.includes("b2b")
  ) {
    return CATEGORY_TYPES.WHOLESALE;
  }

  if (
    c.includes("hardware") ||
    c.includes("paint") ||
    c.includes("sanitary") ||
    c.includes("pipe") ||
    c.includes("electrical") ||
    c.includes("building")
  ) {
    return CATEGORY_TYPES.HARDWARE;
  }

  if (
    c.includes("kirana") ||
    c.includes("general") ||
    c.includes("grocery") ||
    c.includes("supermarket") ||
    c.includes("mart") ||
    c.includes("fmcg")
  ) {
    return CATEGORY_TYPES.KIRANA;
  }

  return CATEGORY_TYPES.GENERAL;
};

/**
 * Derives comprehensive Store Profile based on shopSettings.category and shopSettings.enableWholesale
 */
export const getStoreProfile = (shopSettings = {}) => {
  const rawCat = shopSettings.category || "";
  const type = getCategoryType(rawCat);
  const isWholesaleEnabled = Boolean(
    shopSettings.enableWholesale ||
    type === CATEGORY_TYPES.WHOLESALE ||
    rawCat.toLowerCase().includes("wholesale") ||
    rawCat.toLowerCase().includes("distribut")
  );

  return {
    type,
    categoryName: rawCat || "Kirana & General Store",
    isPharmacy: type === CATEGORY_TYPES.PHARMACY,
    isElectronics: type === CATEGORY_TYPES.ELECTRONICS,
    isApparel: type === CATEGORY_TYPES.APPAREL,
    isHardware: type === CATEGORY_TYPES.HARDWARE,
    isWholesale: isWholesaleEnabled,
    isKirana: type === CATEGORY_TYPES.KIRANA,
    defaultUnit:
      type === CATEGORY_TYPES.PHARMACY
        ? "Tablet"
        : type === CATEGORY_TYPES.KIRANA
        ? "Kg"
        : "Piece",
    defaultPackagingUnit:
      type === CATEGORY_TYPES.PHARMACY
        ? "Box"
        : type === CATEGORY_TYPES.KIRANA
        ? "Bori"
        : type === CATEGORY_TYPES.APPAREL
        ? "Bundle"
        : "Carton",
    defaultSecondaryUnit:
      type === CATEGORY_TYPES.PHARMACY
        ? "Strip"
        : type === CATEGORY_TYPES.APPAREL
        ? "Set"
        : "Packet",
    hasMultiTierDefault: false,
    showWholesaleInPos: isWholesaleEnabled,
    showWholesaleInInventory: isWholesaleEnabled,
  };
};

/**
 * Returns configuration settings, badges, and suggested attributes for a shop category
 */
export const getCategoryConfig = (rawCategory = "") => {
  const type = getCategoryType(rawCategory);

  switch (type) {
    case CATEGORY_TYPES.PHARMACY:
      return {
        type,
        label: "Pharmacy & Medical Store",
        badge: "💊 Pharmacy",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20",
        showBatch: true,
        showExpiry: true,
        showComposition: true,
        showDoctor: true,
        showPatient: true,
        showImei: false,
        showSize: false,
        showColor: false,
        showPackSize: false,
        showDimensions: false,
        defaultUnits: ["Strip", "Bottle", "Piece", "Box", "Injection", "Sachet", "Tube"],
        suggestedCategories: ["Tablets & Capsules", "Syrups & Suspensions", "Injections", "Ointments & Creams", "Ayurvedic & Herbal", "Medical Devices & Surgicals", "Personal Care"],
      };

    case CATEGORY_TYPES.ELECTRONICS:
      return {
        type,
        label: "Electronics & Mobile Shop",
        badge: "📱 Electronics",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
        showBatch: false,
        showExpiry: false,
        showComposition: false,
        showDoctor: false,
        showPatient: false,
        showImei: true,
        showWarranty: true,
        showModel: true,
        showSize: false,
        showColor: true,
        showPackSize: false,
        showDimensions: false,
        defaultUnits: ["Piece", "Unit", "Set", "Box", "Pair"],
        suggestedCategories: ["Smartphones & Mobiles", "Accessories & Chargers", "Audio & Earphones", "Laptops & PCs", "Smartwatches", "Home Appliances", "Cables & Adapters"],
      };

    case CATEGORY_TYPES.APPAREL:
      return {
        type,
        label: "Apparel, Garments & Footwear",
        badge: "👕 Garments",
        badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20",
        showBatch: false,
        showExpiry: false,
        showComposition: false,
        showDoctor: false,
        showPatient: false,
        showImei: false,
        showSize: true,
        showColor: true,
        showPackSize: false,
        showDimensions: false,
        defaultUnits: ["Piece", "Pair", "Set", "Meter", "Pack"],
        suggestedCategories: ["Men's Wear", "Women's Wear", "Kids & Infants", "Ethnic & Traditional", "Footwear & Shoes", "Innerwear", "Fabrics & Dress Material"],
        suggestedSizes: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "28", "30", "32", "34", "36", "38", "40", "42"],
      };

    case CATEGORY_TYPES.WHOLESALE:
      return {
        type,
        label: "Wholesaler & Distribution",
        badge: "📦 Wholesale",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
        showBatch: false,
        showExpiry: false,
        showComposition: false,
        showDoctor: false,
        showPatient: false,
        showImei: false,
        showSize: false,
        showColor: false,
        showPackSize: true,
        showWholesalePrice: true,
        showTransport: true,
        showDimensions: false,
        defaultUnits: ["Carton", "Box", "Bag", "Piece", "Dozen", "Quintal", "Kg"],
        suggestedCategories: ["Bulk FMCG", "Confectionery", "Beverages", "Stationery Bulk", "Raw Materials", "Packaged Goods"],
      };

    case CATEGORY_TYPES.HARDWARE:
      return {
        type,
        label: "Hardware, Paint & Sanitary",
        badge: "🔨 Hardware",
        badgeClass: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-white/10 dark:text-slate-200 dark:border-white/20",
        showBatch: false,
        showExpiry: false,
        showComposition: false,
        showDoctor: false,
        showPatient: false,
        showImei: false,
        showSize: false,
        showColor: true,
        showPackSize: false,
        showDimensions: true,
        defaultUnits: [
          "Quintal",
          "Metric Ton",
          "Bag",
          "Bundle",
          "Coil",
          "Roll",
          "Length",
          "Sheet",
          "Square Feet",
          "Cubic Feet",
          "Brass",
          "Piece",
          "Kg",
          "Meter",
          "Litre",
          "Box",
          "Set",
        ],
        suggestedCategories: ["Paints & Primers", "Pipes & Fittings", "Sanitaryware", "Hand Tools & Power Tools", "Electricals & Wires", "Fasteners & Screws"],
      };

    case CATEGORY_TYPES.KIRANA:
    default:
      return {
        type: CATEGORY_TYPES.KIRANA,
        label: "Kirana & General Store",
        badge: "🛒 Kirana",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
        showBatch: false,
        showExpiry: false,
        showComposition: false,
        showDoctor: false,
        showPatient: false,
        showImei: false,
        showSize: false,
        showColor: false,
        showPackSize: false,
        showDimensions: false,
        defaultUnits: ["Piece", "Packet", "Kg", "Gram", "Litre", "Pouch", "Box", "Dozen"],
        suggestedCategories: ["Grocery & Staples", "Dairy & Bakery", "Beverages & Drinks", "Snacks & Namkeen", "Personal Care & Hygiene", "Cleaning & Household", "Spices & Masala"],
      };
  }
};

/**
 * Returns a short human-readable subtitle tag for an item based on its category attributes
 */
export const getItemAttributeTag = (item = {}) => {
  const parts = [];

  if (item.batchNumber) parts.push(`Batch: ${item.batchNumber}`);
  if (item.expiryDate) parts.push(`Exp: ${item.expiryDate}`);
  if (item.imeiSerial) parts.push(`IMEI: ${item.imeiSerial}`);
  if (item.warrantyMonths) parts.push(`${item.warrantyMonths}m Warranty`);
  if (item.size) parts.push(`Size: ${item.size}`);
  if (item.color) parts.push(`Color: ${item.color}`);
  if (item.dimensions) parts.push(`Dim: ${item.dimensions}`);
  if (item.packSize && item.packSize > 1) parts.push(`${item.packSize} pcs/pack`);

  return parts.join(" • ");
};

/**
 * Standard Universal Product Categories (Grouped for Hardware, Kirana, Electronics, Wholesale, etc.)
 */
export const STANDARD_CATEGORY_GROUPS = [
  {
    group: "Hardware, Building & Sanitary",
    options: [
      "Hardware & Fasteners",
      "Building Materials & Cement",
      "Pipes & Plumbing Fittings",
      "Sanitaryware & Bath Fittings",
      "Paints, Primer & Chemicals",
      "Electricals, Wires & Switches",
      "Tools & Power Equipment",
      "Plywood, Timber & Laminates",
      "Tiles, Granite & Marble",
      "Steel, TMT & Metal",
    ],
  },
  {
    group: "Kirana, Grocery & Supermarket",
    options: [
      "Grocery & Staples",
      "Dairy & Bakery",
      "Beverages & Cold Drinks",
      "Snacks & Confectionery",
      "Spices & Edible Oils",
      "Personal Care & Hygiene",
      "Cleaning & Household",
    ],
  },
  {
    group: "Electronics & Mobiles",
    options: [
      "Smartphones & Mobile Devices",
      "Mobile Accessories & Chargers",
      "Computers, Laptops & IT",
      "Audio & Earphones",
      "Home Appliances & TV",
      "Cables, Adapters & Batteries",
    ],
  },
  {
    group: "Apparel, Garments & Footwear",
    options: [
      "Men's Clothing & Garments",
      "Women's Wear & Ethnic",
      "Kids & Baby Wear",
      "Footwear & Shoes",
      "Fabrics & Dress Material",
    ],
  },
  {
    group: "Pharmacy & Healthcare",
    options: [
      "Tablets, Capsules & Syrups",
      "Ayurvedic & Herbal Medicines",
      "Medical Devices & Surgicals",
      "Baby Care & Nutrition",
    ],
  },
  {
    group: "Automobile & Agriculture",
    options: [
      "Auto Spare Parts & Accessories",
      "Engine Oils & Lubricants",
      "Agriculture Seeds & Fertilizers",
      "Cattle Feed & Animal Care",
    ],
  },
  {
    group: "Stationery & General",
    options: [
      "Stationery & Office Supplies",
      "General Merchandise",
    ],
  },
  {
    group: "Custom / Other",
    options: ["Other"],
  },
];

/**
 * Standard Universal Units of Measurement (Grouped for Bulk, Weight, Liquid, Hardware, Pharmacy)
 */
export const STANDARD_UNIT_GROUPS = [
  {
    group: "Heavy & Bulk (Hardware, Agro & Wholesale)",
    options: [
      { label: "Quintal (Qtl / 100 kg)", value: "Quintal" },
      { label: "Metric Ton (MT / Tonne)", value: "Metric Ton" },
      { label: "Bag (Bags - Cement / Grains / Fertilizer)", value: "Bag" },
      { label: "Bundle (Bundle - TMT / Pipes / Bars)", value: "Bundle" },
      { label: "Coil (Coil - Wire / Cable / Rope)", value: "Coil" },
      { label: "Roll (Roll - Sheet / Mesh / Mat)", value: "Roll" },
      { label: "Length (Length / Bar - Pipes / Angles)", value: "Length" },
      { label: "Sheet (Sheet - Plywood / Glass / Sunmica)", value: "Sheet" },
      { label: "Brass (100 CFT - Sand / Aggregate / Gitti)", value: "Brass" },
      { label: "Cubic Feet (CFT)", value: "Cubic Feet" },
      { label: "Cubic Meter (Cu.Mtr)", value: "Cubic Meter" },
      { label: "Square Feet (Sq.Ft)", value: "Square Feet" },
      { label: "Square Meter (Sq.Mtr)", value: "Square Meter" },
      { label: "Square Yard (Sq.Yd / Gaj)", value: "Square Yard" },
      { label: "Drum (Drum / Barrel)", value: "Drum" },
      { label: "Bucket (Bucket - Paint / Grease)", value: "Bucket" },
    ],
  },
  {
    group: "Retail & Packaging",
    options: [
      { label: "Piece / Pcs", value: "Piece" },
      { label: "Box / Dabba", value: "Box" },
      { label: "Carton / Peti", value: "Carton" },
      { label: "Packet / Pkt", value: "Packet" },
      { label: "Pouch", value: "Pouch" },
      { label: "Pack / Pkg", value: "Pack" },
      { label: "Set", value: "Set" },
      { label: "Pair", value: "Pair" },
      { label: "Dozen (12 Pcs)", value: "Dozen" },
    ],
  },
  {
    group: "Weight & Mass",
    options: [
      { label: "Kg (Kilogram)", value: "Kg" },
      { label: "Gram (gm)", value: "Gram" },
      { label: "Milligram (mg)", value: "Milligram" },
    ],
  },
  {
    group: "Liquid & Volume",
    options: [
      { label: "Litre (L)", value: "Litre" },
      { label: "Millilitre (ml)", value: "Millilitre" },
    ],
  },
  {
    group: "Length & Dimension",
    options: [
      { label: "Meter (m)", value: "Meter" },
      { label: "Running Feet (Rft)", value: "Running Feet" },
      { label: "Centimeter (cm)", value: "Centimeter" },
      { label: "Millimeter (mm)", value: "Millimeter" },
      { label: "Inch (in)", value: "Inch" },
      { label: "Yard (Gaj)", value: "Yard" },
    ],
  },
  {
    group: "Pharmacy & Medical",
    options: [
      { label: "Tablet / Capsule (गोली / कैप्सूल)", value: "Tablet" },
      { label: "Strip (Strip / Leaf / पत्ता)", value: "Strip" },
      { label: "Bottle (Syrup / Solution)", value: "Bottle" },
      { label: "Vial (Vial / Ampoule)", value: "Vial" },
      { label: "Tube (Ointment / Cream)", value: "Tube" },
      { label: "Sachet", value: "Sachet" },
    ],
  },
  {
    group: "Custom / Other",
    options: [{ label: "Other (Type custom unit...)", value: "Other" }],
  },
];

/**
 * Returns grouped product categories tailored to the store's industry category.
 * Store-specific categories are placed in the first optgroup, followed by other groups.
 */
export const getCategoriesForStore = (rawCategory = "") => {
  const type = getCategoryType(rawCategory);

  const primaryGroupName =
    type === CATEGORY_TYPES.PHARMACY
      ? "Pharmacy & Healthcare"
      : type === CATEGORY_TYPES.ELECTRONICS
      ? "Electronics & Mobiles"
      : type === CATEGORY_TYPES.APPAREL
      ? "Apparel, Garments & Footwear"
      : type === CATEGORY_TYPES.HARDWARE
      ? "Hardware, Building & Sanitary"
      : "Kirana, Grocery & Supermarket";

  const primaryGroup = STANDARD_CATEGORY_GROUPS.find((g) => g.group === primaryGroupName);
  const otherGroups = STANDARD_CATEGORY_GROUPS.filter(
    (g) => g.group !== primaryGroupName && g.group !== "Custom / Other"
  );

  return [
    ...(primaryGroup ? [{ ...primaryGroup, group: `🎯 ${primaryGroup.group} (Store Primary)` }] : []),
    ...otherGroups.map((g) => ({ ...g, group: `🌐 Other Industry (${g.group})` })),
    { group: "Custom / Other", options: ["Other"] },
  ];
};

/**
 * Returns grouped units of measurement tailored to the store's industry category.
 */
export const getUnitsForStore = (rawCategory = "") => {
  const type = getCategoryType(rawCategory);

  if (type === CATEGORY_TYPES.PHARMACY) {
    return [
      {
        group: "💊 Pharmacy & Medical Units",
        options: [
          { label: "Tablet / Capsule (गोली / कैप्सूल)", value: "Tablet" },
          { label: "Strip (पत्ता / लीफ)", value: "Strip" },
          { label: "Bottle (शीशी / सिरप / सस्पेंशन)", value: "Bottle" },
          { label: "Piece / Pcs (पीस)", value: "Piece" },
          { label: "Box / Dabba (डिब्बा)", value: "Box" },
          { label: "Vial / Ampoule (इंजेक्शन)", value: "Vial" },
          { label: "Tube (ऑइंटमेंट / क्रीम ट्यूब)", value: "Tube" },
          { label: "Sachet (पाउच)", value: "Sachet" },
        ],
      },
      {
        group: "🌐 Common Units",
        options: [
          { label: "Packet (पैकेट)", value: "Packet" },
          { label: "Set (सेट)", value: "Set" },
          { label: "Kg (Kilogram)", value: "Kg" },
          { label: "Litre (L)", value: "Litre" },
          { label: "Other (Type custom unit...)", value: "Other" },
        ],
      },
    ];
  }

  if (type === CATEGORY_TYPES.APPAREL) {
    return [
      {
        group: "👕 Apparel & Footwear Units",
        options: [
          { label: "Piece / Pcs (पीस)", value: "Piece" },
          { label: "Pair (जोड़ी - जूते / मोज़े)", value: "Pair" },
          { label: "Set (सेट - सूट / कॉम्बो)", value: "Set" },
          { label: "Meter (मीटर - थान / कपड़ा)", value: "Meter" },
          { label: "Pack (पैकेट)", value: "Pack" },
          { label: "Dozen (दर्जन - 12 Pcs)", value: "Dozen" },
          { label: "Bundle (बंडल)", value: "Bundle" },
          { label: "Box (बॉक्स)", value: "Box" },
        ],
      },
      {
        group: "🌐 Other Units",
        options: [{ label: "Other (Type custom unit...)", value: "Other" }],
      },
    ];
  }

  if (type === CATEGORY_TYPES.ELECTRONICS) {
    return [
      {
        group: "📱 Electronics Units",
        options: [
          { label: "Piece / Pcs (पीस / आइटम)", value: "Piece" },
          { label: "Unit (यूनिट)", value: "Unit" },
          { label: "Set (सेट)", value: "Set" },
          { label: "Box (बॉक्स)", value: "Box" },
          { label: "Pair (जोड़ी)", value: "Pair" },
          { label: "Meter (मीटर - केबल / वायर)", value: "Meter" },
        ],
      },
      {
        group: "🌐 Other Units",
        options: [{ label: "Other (Type custom unit...)", value: "Other" }],
      },
    ];
  }

  if (type === CATEGORY_TYPES.HARDWARE) {
    return [
      {
        group: "🔨 Hardware & Building Units",
        options: [
          { label: "Piece / Pcs (पीस)", value: "Piece" },
          { label: "Kg (Kilogram)", value: "Kg" },
          { label: "Quintal (Qtl / 100 kg)", value: "Quintal" },
          { label: "Metric Ton (MT / टन)", value: "Metric Ton" },
          { label: "Bag (बोरी / कट्टा - सीमेंट)", value: "Bag" },
          { label: "Bundle (बंडल - सरिया / पाइप)", value: "Bundle" },
          { label: "Length (लेंथ / बार)", value: "Length" },
          { label: "Coil (कॉइल - तार)", value: "Coil" },
          { label: "Roll (रोल)", value: "Roll" },
          { label: "Sheet (शीट - प्लाई / ग्लास)", value: "Sheet" },
          { label: "Square Feet (Sq.Ft)", value: "Square Feet" },
          { label: "Litre (लीटर - पेंट / थिनर)", value: "Litre" },
          { label: "Meter (मीटर)", value: "Meter" },
          { label: "Box (बॉक्स)", value: "Box" },
          { label: "Set (सेट)", value: "Set" },
        ],
      },
      {
        group: "🌐 Other Units",
        options: [{ label: "Other (Type custom unit...)", value: "Other" }],
      },
    ];
  }

  // Kirana / Supermarket / General Store (Default)
  return [
    {
      group: "🛒 Kirana & Grocery Units",
      options: [
        { label: "Piece / Pcs (पीस)", value: "Piece" },
        { label: "Kg (Kilogram)", value: "Kg" },
        { label: "Gram (gm)", value: "Gram" },
        { label: "Packet / Pkt (पैकेट)", value: "Packet" },
        { label: "Pouch (पाउच)", value: "Pouch" },
        { label: "Litre (लीटर)", value: "Litre" },
        { label: "Millilitre (ml)", value: "Millilitre" },
        { label: "Box (डिब्बा / बॉक्स)", value: "Box" },
        { label: "Dozen (दर्जन - 12 Pcs)", value: "Dozen" },
        { label: "Bori / Bag (बोरी / कट्टा)", value: "Bag" },
        { label: "Carton / Peti (पेटी / कार्टन)", value: "Carton" },
        { label: "Tin (पीपा / टिन - तेल/घी)", value: "Tin" },
        { label: "Quintal (क्विंटल)", value: "Quintal" },
      ],
    },
    {
      group: "🌐 Other Units",
      options: [{ label: "Other (Type custom unit...)", value: "Other" }],
    },
  ];
};

