# Maison — Full-Stack E-Commerce Application

A production-quality multi-tier e-commerce web application built with React, Node.js/Express, and SQLite.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Architecture Overview](#architecture-overview)
4. [How to Run the Project](#how-to-run-the-project)
5. [Environment Variables](#environment-variables)
6. [Demo Accounts](#demo-accounts)
7. [Demo Steps](#demo-steps)
8. [Performance & Caching](#performance--caching-week-7)
9. [API Reference](#api-reference)
10. [Testing with curl](#testing-with-curl)
11. [Project Structure](#project-structure)

---

## Features

- **Authentication** — Register/login with JWT, bcrypt password hashing
- **Role-based access** — `user` and `admin` roles with protected routes
- **Products** — Browse, search, filter by category, sort; admin CRUD
- **Cart** — Per-user persistent cart with quantity management
- **Orders** — Place orders (transactional stock deduction), order history
- **Admin panel** — Product management, order status updates, revenue stats
- **Caching** — In-memory cache on read-heavy product endpoints (Week 7)

---

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | React 18, React Router v6, Axios, Vite  |
| Backend  | Node.js 22, Express 4, JWT, bcryptjs    |
| Database | SQLite (via Node 22 built-in module)    |
| DevOps   | Docker, Docker Compose, GitHub Actions  |

---

## Architecture Overview

```
┌─────────────────────────┐     ┌────────────────────────────┐     ┌──────────────────┐
│   Frontend (React)      │────▶│   Backend (Express API)    │────▶│  Database        │
│   Port 5173 (dev)       │     │   Port 5000                │     │  SQLite (file)   │
│                         │     │                            │     │                  │
│  - Products page        │     │  routes/                   │     │  users           │
│  - Cart page            │     │  controllers/              │     │  products        │
│  - Orders page          │     │  middleware/               │     │  cart_items      │
│  - Admin panel          │     │  config/                   │     │  orders          │
│  - Login / Register     │     │                            │     │  order_items     │
└─────────────────────────┘     └────────────────────────────┘     └──────────────────┘
```

---

## How to Run the Project

### Prerequisites

- **Node.js v22 or higher** — download from https://nodejs.org (pick "Current")
- **npm** — comes with Node.js automatically
- Check your version: `node --version` (must show v22.x.x or higher)

---

### Step 1 — Create the .env file

The backend needs a `.env` file with a secret key. This file is not included for security reasons.

**Windows PowerShell:**
```powershell
cd ecommerce\backend
"PORT=5000`nJWT_SECRET=mysupersecretkey123456789`nJWT_EXPIRES_IN=7d`nNODE_ENV=development" | Out-File -FilePath .env -Encoding utf8
```

**Mac / Linux:**
```bash
cd ecommerce/backend
cp ../.env.example .env
```

Verify it was created — you should see:
```
PORT=5000
JWT_SECRET=mysupersecretkey123456789
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

---

### Step 2 — Start the Backend

Open a terminal in the backend folder:

```bash
cd ecommerce/backend
npm install
node --experimental-sqlite server.js
```

You should see:
```
✅ Database seeded with admin, user, and 6 products
🚀 Server running at http://localhost:5000
📋 API base: http://localhost:5000/api/v1
❤️  Health: http://localhost:5000/health
```

Keep this terminal open. Verify at: http://localhost:5000/health

---

### Step 3 — Start the Frontend

Open a **second terminal** (keep the first one running):

```bash
cd ecommerce/frontend
npm install
npm run dev
```

You should see:
```
  ➜  Local:   http://localhost:5173/
```

Keep this terminal open too.

---

### Step 4 — Open the App

Open your browser and go to: **http://localhost:5173**

You will see the shop homepage with 6 products loaded automatically.

---

### Running with Docker Compose (alternative)

If you have Docker installed, you can run both services together:

```bash
# Windows PowerShell (from the ecommerce/ root folder):
$env:JWT_SECRET="mysupersecretkey123456789"; docker compose up --build

# Mac / Linux:
JWT_SECRET=mysupersecretkey123456789 docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

---

## Environment Variables

Create a `.env` file inside the `backend/` folder:

| Variable         | Example value               | Required | Description                 |
|------------------|-----------------------------|----------|-----------------------------|
| `PORT`           | `5000`                      | No       | Port the backend listens on |
| `JWT_SECRET`     | `mysupersecretkey123456789` | **Yes**  | Secret key for signing JWTs |
| `JWT_EXPIRES_IN` | `7d`                        | No       | How long tokens last        |
| `NODE_ENV`       | `development`               | No       | Environment mode            |

> Never commit your real `.env` file to Git. The `.gitignore` already excludes it.

---

## Demo Accounts

The database is automatically seeded with these accounts on first run:

| Role  | Email             | Password  |
|-------|-------------------|-----------|
| Admin | admin@shop.com    | admin123  |
| User  | jane@example.com  | user123   |

---

## Demo Steps

### Happy path (regular user)
1. Visit http://localhost:5173
2. Browse products — filter by category, search by name, sort by price
3. Click **Get started** to register, or sign in as `jane@example.com` / `user123`
4. Click **+ Cart** on any product card to add it to your cart
5. Click the cart icon in the navbar → adjust quantities → click **Place Order**
6. Go to **Orders** in the navbar → see your order history → click to expand details

### Admin path
1. Sign in as `admin@shop.com` / `admin123`
2. Click **Admin** in the navbar
3. View store stats (total products, orders, revenue)
4. Click **Add New Product** → fill the form → create it
5. Click **Edit** on any product → change details → save changes
6. Click **Delete** on a product → confirm in the modal
7. Switch to **Orders tab** → change an order's status from the dropdown

### Failure path (demonstrates security)
1. Try visiting `/cart` without logging in → redirected to login
2. Log in as a regular user, try to delete a product via API → **403 Forbidden**
3. Register with a bad email or short password → **400 Validation error**
4. Log in with wrong password → **401 Unauthorized**

---

## Performance & Caching (Week 7)

`GET /products` and `GET /products/categories` use **in-memory caching**:

- Product list TTL: **30 seconds**
- Categories TTL: **60 seconds**
- Cache is **automatically cleared** when any product is created, updated, or deleted
- Response header `X-Cache: HIT` or `X-Cache: MISS` shows cache status

### Run the performance test

With the backend already running, open a second terminal:

```bash
cd ecommerce/backend
node perf-test.js
```

Results are printed to the terminal and saved to `docs/performance-results.md`.

### Check live cache stats

```bash
curl http://localhost:5000/cache-stats
```

Returns: `{ "cache": { "total": 3, "active": 3, "expired": 0 } }`

---

## API Reference

Base URL: `http://localhost:5000/api/v1`

### Auth
| Method | Endpoint           | Auth  | Description        |
|--------|--------------------|-------|--------------------|
| POST   | `/auth/register`   | —     | Register new user  |
| POST   | `/auth/login`      | —     | Login, returns JWT |
| GET    | `/auth/me`         | JWT   | Get current user   |

### Products
| Method | Endpoint                | Auth  | Description                         |
|--------|-------------------------|-------|-------------------------------------|
| GET    | `/products`             | —     | List all (filter, sort, search)     |
| GET    | `/products/:id`         | —     | Get single product                  |
| GET    | `/products/categories`  | —     | List all categories                 |
| POST   | `/products`             | Admin | Create product                      |
| PUT    | `/products/:id`         | Admin | Update product                      |
| DELETE | `/products/:id`         | Admin | Delete product                      |

### Cart
| Method | Endpoint       | Auth | Description           |
|--------|----------------|------|-----------------------|
| GET    | `/cart`        | JWT  | Get user's cart       |
| POST   | `/cart`        | JWT  | Add item              |
| PUT    | `/cart/:id`    | JWT  | Update item quantity  |
| DELETE | `/cart/:id`    | JWT  | Remove single item    |
| DELETE | `/cart/clear`  | JWT  | Clear entire cart     |

### Orders
| Method | Endpoint              | Auth  | Description             |
|--------|-----------------------|-------|-------------------------|
| POST   | `/orders`             | JWT   | Place order from cart   |
| GET    | `/orders/my`          | JWT   | User's order history    |
| GET    | `/orders/:id`         | JWT   | Get order detail        |
| GET    | `/orders`             | Admin | All orders              |
| PATCH  | `/orders/:id/status`  | Admin | Update order status     |

### Health & Monitoring
| Method | Endpoint        | Description               |
|--------|-----------------|---------------------------|
| GET    | `/health`       | Liveness check            |
| GET    | `/ready`        | Readiness (checks DB)     |
| GET    | `/cache-stats`  | Cache hit/miss statistics |

---

## Testing with curl

```bash
# Register
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"test@test.com\",\"password\":\"test123\"}"

# Login (copy the token from the response)
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@shop.com\",\"password\":\"admin123\"}"

# Get products (no auth needed)
curl http://localhost:5000/api/v1/products

# Add to cart (paste your token)
curl -X POST http://localhost:5000/api/v1/cart \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d "{\"product_id\":1,\"quantity\":2}"

# Place order
curl -X POST http://localhost:5000/api/v1/orders \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# Test 401 - no token
curl http://localhost:5000/api/v1/cart

# Test 403 - regular user tries admin action
curl -X DELETE http://localhost:5000/api/v1/products/1 \
  -H "Authorization: Bearer USER_TOKEN_HERE"
```

---

## Project Structure

```
ecommerce/
├── backend/
│   ├── config/
│   │   ├── database.js         # SQLite setup and seed data
│   │   └── cache.js            # In-memory cache (Week 7)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── productController.js
│   │   ├── cartController.js
│   │   └── orderController.js
│   ├── middleware/
│   │   ├── authMiddleware.js   # JWT verification
│   │   ├── adminMiddleware.js  # Role check
│   │   └── validation.js       # Input validation
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── cart.js
│   │   └── orders.js
│   ├── server.js               # Express app entry point
│   ├── perf-test.js            # Performance test (Week 7)
│   ├── Dockerfile
│   └── .env                    # You create this (not in Git)
├── frontend/
│   ├── src/
│   │   ├── api/axios.js        # HTTP client with JWT interceptor
│   │   ├── context/            # AuthContext, CartContext
│   │   ├── components/         # Navbar, ProductCard, ProtectedRoute
│   │   └── pages/              # Products, Login, Register, Cart, Orders, Admin
│   ├── Dockerfile
│   └── nginx.conf
├── docs/
│   ├── architecture.md         # C4 diagrams
│   ├── architecture_evaluation.md  # 3 scenarios + risks + mitigations
│   ├── technical_debt.md       # Debt items + paydown plan
│   ├── performance-results.md  # Generated by perf-test.js
│   └── adr/
│       ├── ADR-001-sqlite.md
│       └── ADR-002-jwt-auth.md
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── docker-compose.yaml
├── .env               # Template — copy to backend/.env
└── README.md
```

---

## Academic Integrity

All code in this repository was written by the project team. External libraries used are listed in each `package.json` file. No tutorial code was copied without understanding and attribution.