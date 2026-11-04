import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [4, "Password must be at least 4 characters long"],
      select: false, // Don't return password by default in queries
    },
    role: {
      type: String,
      enum: ["admin", "staff", "accountant"],
      default: "admin",
    },
    // Staff specific permissions & role title
    staffRole: {
      type: String,
      default: "Cashier",
      trim: true,
    },
    plainPassword: {
      type: String,
      default: "",
    },
    canDiscount: {
      type: Boolean,
      default: false,
    },
    canDeleteBill: {
      type: Boolean,
      default: false,
    },
    // Multi-tenant SaaS linkage: Every user belongs to a Shop
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
    },
    businessName: {
      type: String,
      default: "My Business",
      trim: true,
    },
    gstin: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving to database (with protection against double-hashing)
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  // Prevent double-hashing if password is already a bcrypt hash
  if (typeof this.password === "string" && (this.password.startsWith("$2a$") || this.password.startsWith("$2b$"))) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare input password with hashed password in DB
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
