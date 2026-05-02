# Architecture Documentation

## System Overview

Maison is a 3-tier e-commerce web application:

1. **Presentation Tier** — React SPA served by Nginx (or Vite dev server)
2. **Application Tier** — Node.js/Express REST API
3. **Data Tier** — SQLite database file (persistent volume in Docker)

---

## C4 Context Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         System Context                          │
│                                                                  │
│   ┌──────────┐          ┌──────────────────────────────────┐    │
│   │  Shopper │─────────▶│                                  │    │
│   │  (User)  │          │         Maison E-Commerce        │    │
│   └──────────┘          │           Web Application        │    │
│                         │                                  │    │
│   ┌──────────┐          │  Browse products, manage cart,   │    │
│   │  Admin   │─────────▶│  place orders, admin management  │    │
│   │  (Staff) │          │                                  │    │
│   └──────────┘          └──────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## C4 Container Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                             Maison Application                               │
│                                                                              │
│  ┌────────────────────┐     HTTP/JSON      ┌──────────────────────────────┐ │
│  │                    │◀──────────────────▶│                              │ │
│  │  React Frontend    │                    │   Express REST API           │ │
│  │  (Vite / Nginx)    │   Authorization:   │   Node.js 22                 │ │
│  │                    │   Bearer <JWT>     │                              │ │
│  │  Port: 3000/5173   │                    │   Port: 5000                 │ │
│  │                    │                    │                              │ │
│  │  Pages:            │                    │   Routes:                    │ │
│  │  - /               │                    │   /api/v1/auth               │ │
│  │  - /login          │                    │   /api/v1/products           │ │
│  │  - /register       │                    │   /api/v1/cart               │ │
│  │  - /cart           │                    │   /api/v1/orders             │ │
│  │  - /orders         │                    │   /health                    │ │
│  │  - /admin          │                    │   /ready                     │ │
│  └────────────────────┘                    └──────────────┬───────────────┘ │
│                                                           │ SQL             │
│                                                           ▼                 │
│                                            ┌──────────────────────────────┐ │
│                                            │                              │ │
│                                            │   SQLite Database            │ │
│                                            │   (Node 22 built-in)         │ │
│                                            │                              │ │
│                                            │   Tables:                    │ │
│                                            │   - users                    │ │
│                                            │   - products                 │ │
│                                            │   - cart_items               │ │
│                                            │   - orders                   │ │
│                                            │   - order_items              │ │
│                                            │                              │ │
│                                            └──────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Backend Layered Architecture

```
HTTP Request
     │
     ▼
┌─────────────────────────────────────────┐
│              Express Router             │  routes/auth.js
│         (URL matching + method)         │  routes/products.js
└───────────────────┬─────────────────────┘  routes/cart.js
                    │                         routes/orders.js
                    ▼
┌─────────────────────────────────────────┐
│              Middleware Layer           │  authMiddleware.js
│    (JWT auth, admin check, validation)  │  adminMiddleware.js
└───────────────────┬─────────────────────┘  validation.js
                    │
                    ▼
┌─────────────────────────────────────────┐
│            Controller Layer             │  authController.js
│       (Request → Response logic)        │  productController.js
└───────────────────┬─────────────────────┘  cartController.js
                    │                         orderController.js
                    ▼
┌─────────────────────────────────────────┐
│            Data Access Layer            │  config/database.js
│     (Prepared statements via SQLite)    │  (inline in controllers)
└─────────────────────────────────────────┘
```

---

## Security Model

### Authentication
- Passwords hashed with **bcrypt** (cost factor 12)
- Stateless **JWT** tokens (7-day expiry, HS256)
- Token sent as `Authorization: Bearer <token>` header
- Server validates token signature + user existence on every protected request

### Authorization
- Two roles: `user` and `admin`
- `authMiddleware` — verifies JWT, attaches `req.user`
- `adminMiddleware` — checks `req.user.role === 'admin'`, returns 403 otherwise
- Users can only access their own cart and orders (enforced in controllers)
- Admin routes: create/update/delete products, view all orders, update order status

### Input Validation
- All endpoints validate input in the middleware layer
- Returns structured `{ error, details: [] }` on 400
- SQL injection prevented by prepared statements (parameterized queries)
- Secrets (JWT_SECRET) loaded from environment variables, never hardcoded

---

## Data Model

```
users
  id, name, email, password (bcrypt), role ('user'|'admin'), created_at

products
  id, name, description, price, stock, category, image_url, created_at, updated_at

cart_items
  id, user_id → users.id, product_id → products.id, quantity, created_at
  UNIQUE(user_id, product_id)  ← prevents duplicate rows

orders
  id, user_id → users.id, total, status ('pending'|'processing'|'shipped'|'delivered'|'cancelled'), created_at

order_items
  id, order_id → orders.id, product_id → products.id, quantity, price
  (price snapshot at order time, product price changes won't affect past orders)
```

### Key Design Decisions
- **Price snapshot in order_items** — locks in price at purchase time
- **Transaction on checkout** — `createOrder` uses a SQLite transaction to atomically insert order, insert order_items, decrement stock, and clear cart
- **UNIQUE constraint on cart** — `(user_id, product_id)` prevents duplicate cart rows; adding same item increments quantity instead
- **FOREIGN KEY + CASCADE** — deleting a user cascades to cart_items; deleting an order cascades to order_items

---

## Performance Considerations

- **WAL mode** enabled on SQLite (`PRAGMA journal_mode = WAL`) — better concurrent read performance
- **Prepared statements** — all queries use `db.prepare(sql)` which compiles once and re-uses the plan
- **Frontend build** — Vite produces optimized, code-split, gzip-ready bundles (~97kB gzip)
- **Image lazy loading** — product images use `loading="lazy"` attribute
- **Debounced search** — 300ms debounce on search input to avoid query-per-keystroke
