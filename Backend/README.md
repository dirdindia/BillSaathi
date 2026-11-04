# BillSaathi – Backend API Server

Fast, secure, and beginner-friendly REST API for BillSaathi Billing & POS System.

---

## 📂 Project Architecture

```plaintext
Backend/
├── config/
│   └── db.js                 # MongoDB connection using Mongoose
├── controllers/
│   ├── auth.controller.js    # Register, Login & Profile logic
│   └── bill.controller.js    # Create bill, List, Status update & Delete logic
├── middlewares/
│   ├── auth.middleware.js    # JWT verification & Role-based access control (RBAC)
│   ├── error.middleware.js   # 404 handler & Global Error handler
│   └── validate.js           # Generic Joi request validation middleware
├── models/
│   ├── User.js               # User & Admin Mongoose schema (bcrypt password hashing)
│   └── Bill.js               # Invoice & Billing items schema
├── routes/
│   ├── index.js              # Unified API router + Health check
│   ├── auth.routes.js        # /api/auth routes
│   └── bill.routes.js        # /api/bills routes
├── validations/
│   ├── auth.validation.js    # Joi validation rules for auth
│   └── bill.validation.js    # Joi validation rules for bills
├── .env                      # Environment variables
├── .env.example              # Example environment variables
├── package.json              # Project dependencies & scripts
└── server.js                 # Main server file with Helmet, CORS, Compression & Rate limiting
```

---

## 🔒 Security & Performance Features (Included in `server.js`)

1. **Helmet (`helmet`)**: Protects against well-known web vulnerabilities by setting appropriate HTTP security headers (XSS, Clickjacking, MIME-type sniffing).
2. **Compression (`compression`)**: Automatically compresses response payloads with Gzip, making responses significantly faster.
3. **Rate Limiting (`express-rate-limit`)**: Prevents DDoS and brute-force attacks by limiting clients to 100 requests per 15 minutes.
4. **CORS (`cors`)**: Restricts API calls to authorized frontend origins (e.g. `http://localhost:5173`).
5. **Safe Payload Size (`limit: '10kb'`)**: Prevents server memory exhaustion attacks from massive malicious payloads.
6. **Input Validation (`joi`)**: All user inputs are sanitized and validated before reaching database controllers.
7. **Password Hashing (`bcryptjs`)**: Passwords are encrypted using salt rounds before saving to MongoDB.
8. **JWT Authentication (`jsonwebtoken`)**: Stateless, secure bearer token authentication.

---

## 🚀 How to Run

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` (already created):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/billsaathi
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

### 3. Start Development Server
```bash
npm run dev
```

### 4. Production Start
```bash
npm start
```

---

## 📡 API Endpoints

### Health Check
- `GET /` — API Server status
- `GET /api/health` — Database connection & server health

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register business admin/staff (Joi validated)
- `POST /api/auth/login` — Login & receive JWT token (Joi validated)
- `GET /api/auth/me` — Get logged-in user profile (Bearer token required)

### Billing & Invoicing (`/api/bills`)
- `POST /api/bills` — Create new invoice with auto calculations (Joi validated)
- `GET /api/bills` — List invoices with search & pagination (Bearer token required)
- `GET /api/bills/:id` — Get single invoice details (Bearer token required)
- `PATCH /api/bills/:id/status` — Update payment status (Bearer token required)
- `DELETE /api/bills/:id` — Delete invoice (Admin only)
