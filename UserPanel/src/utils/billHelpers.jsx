import React from "react";

/**
 * Converts numeric amount to Indian Currency Words
 * e.g., 10618.82 => "Rupees Ten Thousand Six Hundred Eighteen and Eighty Two Paise Only"
 */
export function numberToWordsIndian(num) {
  if (num === null || num === undefined || isNaN(num)) return "Rupees Zero Only";
  const n = Math.abs(Number(num));
  const integerPart = Math.floor(n);
  const decimalPart = Math.round((n - integerPart) * 100);

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function convertLessThanOneThousand(number) {
    let current = "";
    if (number % 100 < 20) {
      current = ones[number % 100];
      number = Math.floor(number / 100);
    } else {
      current = ones[number % 10];
      number = Math.floor(number / 10);
      current = tens[number % 10] + (current ? " " + current : "");
      number = Math.floor(number / 10);
    }
    if (number === 0) return current;
    return ones[number] + " Hundred" + (current ? " and " + current : "");
  }

  if (integerPart === 0 && decimalPart === 0) return "Rupees Zero Only";

  let result = "";
  let remaining = integerPart;

  const crores = Math.floor(remaining / 10000000);
  remaining %= 10000000;
  const lakhs = Math.floor(remaining / 100000);
  remaining %= 100000;
  const thousands = Math.floor(remaining / 1000);
  remaining %= 1000;
  const hundreds = remaining;

  if (crores > 0) result += convertLessThanOneThousand(crores) + " Crore ";
  if (lakhs > 0) result += convertLessThanOneThousand(lakhs) + " Lakh ";
  if (thousands > 0) result += convertLessThanOneThousand(thousands) + " Thousand ";
  if (hundreds > 0) result += convertLessThanOneThousand(hundreds) + " ";

  result = result.trim();
  let finalStr = result ? `Rupees ${result}` : "";

  if (decimalPart > 0) {
    const paiseStr = convertLessThanOneThousand(decimalPart);
    if (finalStr) {
      finalStr += ` and ${paiseStr} Paise`;
    } else {
      finalStr = `${paiseStr} Paise`;
    }
  }

  return finalStr ? `${finalStr} Only` : "Rupees Zero Only";
}

/**
 * Formats value as Indian Currency: ₹10,618.82
 */
export const formatINR = (val) => {
  const num = Number(val || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

// Code 39 Character Patterns
const CODE39_MAP = {
  "0": "000110100",
  "1": "100100001",
  "2": "001100001",
  "3": "101100000",
  "4": "000110001",
  "5": "100110000",
  "6": "001110000",
  "7": "000100101",
  "8": "100100100",
  "9": "001100100",
  A: "100001001",
  B: "001001001",
  C: "101001000",
  D: "000011001",
  E: "100011000",
  F: "001011000",
  G: "000001101",
  H: "100001100",
  I: "001001100",
  J: "000011100",
  K: "100000011",
  L: "001000011",
  M: "101000010",
  N: "000010011",
  O: "100010010",
  P: "001010010",
  Q: "000000111",
  R: "100000110",
  S: "001000110",
  T: "000010110",
  U: "110000001",
  V: "011000001",
  W: "111000000",
  X: "010010001",
  Y: "110010000",
  Z: "011010000",
  "-": "010000101",
  ".": "110000100",
  " ": "011000100",
  $: "010101000",
  "/": "010100010",
  "+": "010001010",
  "%": "000101010",
  "*": "010010100",
};

/**
 * Pure SVG Code 39 Barcode Generator (Offline, High Resolution, Vector)
 */
export const BarcodeSvg = ({
  value = "",
  height = 34,
  showLabel = true,
  className = "",
}) => {
  if (!value) return null;
  const clean =
    "*" +
    String(value)
      .toUpperCase()
      .replace(/[^0-9A-Z\-\. \$\/\+\%]/g, "") +
    "*";

  let totalUnits = 0;
  const segments = [];

  for (let i = 0; i < clean.length; i++) {
    const pattern = CODE39_MAP[clean[i]];
    if (!pattern) continue;
    for (let j = 0; j < pattern.length; j++) {
      const isBar = j % 2 === 0;
      const unitWidth = pattern[j] === "1" ? 2.4 : 1;
      if (isBar) {
        segments.push({ x: totalUnits, width: unitWidth });
      }
      totalUnits += unitWidth;
    }
    // inter-character gap
    totalUnits += 1;
  }

  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <svg
        viewBox={`0 0 ${totalUnits} ${height}`}
        className="w-full max-w-[190px]"
        style={{ height: `${height}px` }}
        preserveAspectRatio="none"
      >
        {segments.map((seg, idx) => (
          <rect
            key={idx}
            x={seg.x}
            y={0}
            width={seg.width}
            height={height}
            fill="#0f172a"
          />
        ))}
      </svg>
      {showLabel && (
        <span className="font-mono text-[9px] tracking-widest text-slate-600 dark:text-slate-400 mt-0.5">
          *{value}*
        </span>
      )}
    </div>
  );
};

