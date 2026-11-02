// BillSaathi - 2026 Fintech SaaS Data Architecture

export const BRAND = "BillSaathi";
export const TAGLINE = "Smart Billing. Simple Business.";
export const SUBTITLE = "Manage your business, GST billing, inventory and payments – all in one place.";

export const menu = [
  { label: "Home", path: "/" },
  { label: "Features", path: "/features" },
  { label: "Industries", path: "/industries" },
  { label: "Pricing", path: "/pricing" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

export const heroStats = [
  { label: "Active Businesses", value: "25,000+" },
  { label: "Invoices Processed", value: "₹450 Cr+" },
  { label: "App Store Rating", value: "4.9 / 5" },
  { label: "GST Compliance", value: "100% Ready" },
];

export const stats = [
  { value: "15s", label: "Average Invoice Creation Time", detail: "Generate, calculate tax & share in seconds" },
  { value: "100%", label: "Govt. GST & E-Invoice Compliant", detail: "Automated IRN & QR generation on NIC portal" },
  { value: "99.9%", label: "Cloud Sync & Bank Grade Uptime", detail: "Available across Web, Windows, Android & iOS" },
  { value: "₹0", label: "Zero Setup Cost to Start", detail: "Get started free, no credit card required" },
];

export const features = [
  {
    id: "gst-billing",
    tag: "Fintech Core",
    title: "Smart GST & E-Invoicing",
    desc: "Create professional GST invoices with automated HSN lookup, multi-tier tax breakdown (CGST, SGST, IGST) and instantaneous E-Way bill generation.",
    icon: "Receipt",
    highlight: "1-Click IRN Generation",
  },
  {
    id: "inventory",
    tag: "AI Powered",
    title: "Real-Time Smart Inventory",
    desc: "Automated stock tracking with low-stock alerts, barcode scanner integration, batch numbers, serial tracking and multi-warehouse management.",
    icon: "Boxes",
    highlight: "Automated Reorder Alerts",
  },
  {
    id: "whatsapp",
    tag: "Instant Delivery",
    title: "1-Click WhatsApp & Payment Links",
    desc: "Send PDF invoices, estimate copies and automated polite payment reminders straight to customer's WhatsApp with dynamic UPI payment links.",
    icon: "MessageSquareShare",
    highlight: "3x Faster Collections",
  },
  {
    id: "khata",
    tag: "Automated Ledger",
    title: "Party Khata & Smart Receivables",
    desc: "Never lose track of customer credit and supplier payables. Complete automated ledger, interest calculator and 30/60/90 days aging report.",
    icon: "Users2",
    highlight: "Zero Discrepancy Ledger",
  },
  {
    id: "reports",
    tag: "Business Intelligence",
    title: "30+ Real-Time Analytics & Reports",
    desc: "Deep visual insights into profit margins, sales velocity, cash flow, top-performing products and pre-formatted GSTR-1, GSTR-3B filings.",
    icon: "BarChart3",
    highlight: "CA-Friendly Export",
  },
  {
    id: "pos-sync",
    tag: "Omnichannel",
    title: "Multi-Store & Staff Access",
    desc: "Granular role-based permissions for cashier, accountant, and store managers. Cloud sync lets you monitor all branches from your phone.",
    icon: "ShieldCheck",
    highlight: "Bank-Grade Encryption",
  },
];

export const steps = [
  {
    step: "01",
    title: "Setup Business Profile in 60s",
    desc: "Enter your GSTIN or business name; our smart autofill fetches official details, logo and tax rates instantly.",
  },
  {
    step: "02",
    title: "Add Inventory & Customers",
    desc: "Bulk import items and party list from Excel, Tally, or scan barcodes via your mobile camera.",
  },
  {
    step: "03",
    title: "Create Invoices & Collect Payments",
    desc: "Generate bills in 15 seconds, collect via integrated UPI QR and track real-time money in bank.",
  },
];

export const industries = [
  {
    icon: "🛍️",
    name: "Kirana & Retail Supermarkets",
    tag: "High-Speed POS",
    image: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&auto=format&fit=crop&q=80",
    metric: "15-Sec Counter Billing",
    points: ["High-speed counter POS", "Barcode scale integration", "Thermal printing (2-inch & 3-inch)"],
  },
  {
    icon: "👕",
    name: "Textiles & Apparel",
    tag: "Multi-Variant Matrix",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80",
    metric: "Size & Color Matrix",
    points: ["Size, color & matrix variants", "Wholesale vs retail slabs", "Custom garment tags"],
  },
  {
    icon: "📱",
    name: "Electronics & Mobile Stores",
    tag: "Serial Tracking",
    image: "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=800&auto=format&fit=crop&q=80",
    metric: "IMEI Warranty Logs",
    points: ["Serial & IMEI number tracking", "Brand warranty logs", "Finance / EMI calculation"],
  },
  {
    icon: "💊",
    name: "Pharmacies & Healthcare",
    tag: "Batch Compliance",
    image: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&auto=format&fit=crop&q=80",
    metric: "Zero Expiry Losses",
    points: ["Batch & expiry tracking", "Drug license compliance", "Doctor / prescription logs"],
  },
  {
    icon: "🏭",
    name: "Wholesale & Distributors",
    tag: "B2B E-Invoicing",
    image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=80",
    metric: "Instant E-Way Bills",
    points: ["Multi-warehouse transfers", "Credit limit controls", "Delivery challans & E-Way bills"],
  },
  {
    icon: "🔧",
    name: "Hardware & Electricals",
    tag: "Quotation & Units",
    image: "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?w=800&auto=format&fit=crop&q=80",
    metric: "Contractor Quotes",
    points: ["Metric / unit conversions", "Contractor quotes", "Job-work & service billing"],
  },
];

export const plans = [
  {
    id: "starter",
    name: "Starter Free",
    monthly: 0,
    yearly: 0,
    desc: "Essential billing toolkit for micro businesses and solopreneurs.",
    tag: "Free Forever",
    popular: false,
    cta: "Start Free",
    items: [
      "Up to 100 GST / Non-GST Invoices/mo",
      "Digital Quotations & Estimates",
      "WhatsApp Invoice Sharing",
      "Customer & Supplier Khata",
      "Standard UPI QR Code on Bills",
      "Basic Sales & Stock Reports",
    ],
    features: [
      "Up to 100 GST / Non-GST Invoices/mo",
      "Digital Quotations & Estimates",
      "WhatsApp Invoice Sharing",
      "Customer & Supplier Khata",
      "Standard UPI QR Code on Bills",
      "Basic Sales & Stock Reports",
    ],
  },
  {
    id: "pro",
    name: "Pro Growth",
    monthly: 299,
    yearly: 2990,
    desc: "Designed for ambitious retail shops, distributors & service businesses.",
    tag: "Most Popular",
    popular: true,
    cta: "Start 14-Day Free Trial",
    items: [
      "Unlimited GST & E-Invoices",
      "Automated E-Way Bill Generation",
      "Full Inventory with Barcode & Batches",
      "Automated WhatsApp Payment Reminders",
      "Multi-User Access (Up to 3 Logins)",
      "GSTR-1, GSTR-2B & GSTR-3B Exports",
      "Dedicated Phone & Chat Support",
    ],
    features: [
      "Unlimited GST & E-Invoices",
      "Automated E-Way Bill Generation",
      "Full Inventory with Barcode & Batches",
      "Automated WhatsApp Payment Reminders",
      "Multi-User Access (Up to 3 Logins)",
      "GSTR-1, GSTR-2B & GSTR-3B Exports",
      "Dedicated Phone & Chat Support",
    ],
  },
  {
    id: "business",
    name: "Business Scale",
    monthly: 699,
    yearly: 6990,
    desc: "Full-scale enterprise automation for multi-branch companies.",
    tag: "For Growing Enterprises",
    popular: false,
    cta: "Get Business Scale",
    items: [
      "Everything in Pro Growth plan",
      "Unlimited Multiple Warehouses / Branches",
      "Role-Based Access for 15+ Staff",
      "Staff Attendance, Commission & Payroll",
      "Custom Branded Online Store / E-Catalog",
      "Dedicated Account Manager & Priority API",
      "Custom Thermal & Letterhead Formats",
    ],
    features: [
      "Everything in Pro Growth plan",
      "Unlimited Multiple Warehouses / Branches",
      "Role-Based Access for 15+ Staff",
      "Staff Attendance, Commission & Payroll",
      "Custom Branded Online Store / E-Catalog",
      "Dedicated Account Manager & Priority API",
      "Custom Thermal & Letterhead Formats",
    ],
  },
];

export const faqs = [
  {
    q: "Is BillSaathi compliant with Indian GST laws & E-Invoicing regulations?",
    a: "Yes, 100%. BillSaathi is natively integrated with Government GST portals and NIC E-Way/E-Invoice systems. You can create IRN numbers, dynamic B2B QR codes, and generate E-Way bills with a single click.",
  },
  {
    q: "Can I use BillSaathi offline if the internet goes down?",
    a: "Absolutely. BillSaathi features hybrid offline architecture. You can continue fast counter billing, barcode scanning, and invoice printing without active internet. As soon as connectivity returns, your ledger and cloud data sync seamlessly.",
  },
  {
    q: "How easy is it to import my existing data from Tally, Vyapar, or Excel?",
    a: "It takes under 2 minutes. We provide 1-click Excel import templates for all your items, stock counts, customer ledgers, and vendors. Our smart mapper automatically detects your columns and matches HSN codes.",
  },
  {
    q: "How secure is my financial and customer data?",
    a: "Your data is protected with bank-grade 256-bit AES encryption at rest and in transit. Automated daily snapshots ensure you never lose a single transaction, hosted on high-security ISO 27001 certified cloud infrastructure.",
  },
  {
    q: "Can I collect payments directly using UPI QR on the bills?",
    a: "Yes! Every invoice includes a dynamic UPI QR code linked to your business VPA / bank account. Customers can scan using Google Pay, PhonePe, Paytm, or BHIM to pay instantly with zero gateway fees.",
  },
  {
    q: "Is there a long-term contract or hidden charges?",
    a: "No contracts, no cancellation fees, and no hidden surprises. The Starter plan is 100% free forever, and paid plans come with a 14-day risk-free money-back guarantee.",
  },
];

export const testimonials = [
  {
    name: "Vikram Singhania",
    role: "Founder, Singhania Mega Mart",
    location: "Raipur, CG",
    metric: "Saved 18 hrs/week",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    text: "BillSaathi transformed our counter speed. What used to take 5 minutes with our old software now takes literally 15 seconds. Customers are delighted with WhatsApp invoices and UPI payments.",
    rating: 5,
  },
  {
    name: "Ananya Deshmukh",
    role: "Managing Director, Aura Fashions",
    location: "Pune, MH",
    metric: "99.8% On-Time Collections",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    text: "The automated WhatsApp reminders alone recovered ₹6.4 Lakhs of pending receivables within our first month. The party ledger is clean, reliable, and our CA loves the instant GSTR exports.",
    rating: 5,
  },
  {
    name: "Rajeshwar Patel",
    role: "Proprietor, Patel Medicos & Surgical",
    location: "Surat, GJ",
    metric: "Zero Expiry Losses",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    text: "Batch tracking and expiry alerts are a lifesaver for pharmaceuticals. Being able to access live stock and branch sales right from my phone gives me total peace of mind.",
    rating: 5,
  },
];

export const trustLogos = [
  "Tata Steel Dist.",
  "Metro Wholesale Partner",
  "Apollo Pharmacy Franchisee",
  "Raymond Authorised Retail",
  "Reliance Retail Vendors",
  "Amul Parlour Network",
];
