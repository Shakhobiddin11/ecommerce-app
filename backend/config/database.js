const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '..', 'db');
const DB_PATH = path.join(DB_DIR, 'ecommerce.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let db;

function getDb() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT 'General',
      image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, product_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY(product_id) REFERENCES products(id)
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount.count === 0) {
    const bcrypt = require('bcryptjs');
    const adminHash = bcrypt.hashSync('admin123', 12);
    const userHash = bcrypt.hashSync('user123', 12);

    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Admin User', 'admin@shop.com', adminHash, 'admin');
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Jane Doe', 'jane@example.com', userHash, 'user');

    const ip = db.prepare('INSERT INTO products (name, description, price, stock, category, image_url) VALUES (?, ?, ?, ?, ?, ?)');
    ip.run('Wireless Headphones', 'Premium noise-cancelling wireless headphones with 40hr battery life.', 149.99, 50, 'Electronics', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400');
    ip.run('Mechanical Keyboard', 'Compact TKL mechanical keyboard with RGB backlighting and tactile switches.', 89.99, 30, 'Electronics', 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=400');
    ip.run('Minimalist Watch', 'Slim stainless steel watch with sapphire crystal glass and leather strap.', 199.99, 20, 'Accessories', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400');
    ip.run('Running Shoes', 'Lightweight performance running shoes with responsive foam cushioning.', 119.99, 45, 'Footwear', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400');
    ip.run('Leather Backpack', 'Full-grain leather backpack with laptop compartment and brass hardware.', 249.99, 15, 'Bags', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400');
    ip.run('Sunglasses', 'Polarized UV400 sunglasses with titanium frames and anti-reflective coating.', 79.99, 60, 'Accessories', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400');

    console.log('✅ Database seeded with admin, user, and 6 products');
  }
}

module.exports = { getDb };
