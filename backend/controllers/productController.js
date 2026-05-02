const { getDb } = require('../config/database');
const cache = require('../config/cache');

const CACHE_PREFIX = 'products:';
const CACHE_TTL = 30; // seconds

function getAllProducts(req, res) {
  try {
    const db = getDb();
    const { category, search, sort } = req.query;

    // Build a cache key from query params
    const cacheKey = CACHE_PREFIX + JSON.stringify({ category, search, sort });

    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ products: cached, cached: true });
    }

    // Cache miss — query DB
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const sortMap = {
      price_asc: 'price ASC',
      price_desc: 'price DESC',
      name_asc: 'name ASC',
      newest: 'created_at DESC'
    };
    query += ` ORDER BY ${sortMap[sort] || 'created_at DESC'}`;

    const products = db.prepare(query).all(...params);

    // Store in cache
    cache.set(cacheKey, products, CACHE_TTL);

    res.set('X-Cache', 'MISS');
    return res.json({ products });
  } catch (err) {
    console.error('getAllProducts error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function getProductById(req, res) {
  try {
    const db = getDb();
    const cacheKey = CACHE_PREFIX + 'id:' + req.params.id;

    const cached = cache.get(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ product: cached });
    }

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    cache.set(cacheKey, product, CACHE_TTL);
    res.set('X-Cache', 'MISS');
    return res.json({ product });
  } catch (err) {
    console.error('getProductById error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function createProduct(req, res) {
  try {
    const db = getDb();
    const { name, description, price, stock, category, image_url } = req.body;

    const result = db.prepare(`
      INSERT INTO products (name, description, price, stock, category, image_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name.trim(), description.trim(), parseFloat(price), parseInt(stock) || 0, category.trim(), image_url || null);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);

    // Invalidate all product list caches
    const invalidated = cache.invalidatePrefix(CACHE_PREFIX);
    console.log(`[Cache] Invalidated ${invalidated} entries after product create`);

    return res.status(201).json({ message: 'Product created', product });
  } catch (err) {
    console.error('createProduct error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function updateProduct(req, res) {
  try {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { name, description, price, stock, category, image_url } = req.body;
    db.prepare(`
      UPDATE products SET
        name = ?, description = ?, price = ?, stock = ?, category = ?, image_url = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name?.trim() ?? product.name,
      description?.trim() ?? product.description,
      price !== undefined ? parseFloat(price) : product.price,
      stock !== undefined ? parseInt(stock) : product.stock,
      category?.trim() ?? product.category,
      image_url !== undefined ? image_url : product.image_url,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);

    // Invalidate all product caches
    const invalidated = cache.invalidatePrefix(CACHE_PREFIX);
    console.log(`[Cache] Invalidated ${invalidated} entries after product update`);

    return res.json({ message: 'Product updated', product: updated });
  } catch (err) {
    console.error('updateProduct error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function deleteProduct(req, res) {
  try {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);

    // Invalidate all product caches
    const invalidated = cache.invalidatePrefix(CACHE_PREFIX);
    console.log(`[Cache] Invalidated ${invalidated} entries after product delete`);

    return res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error('deleteProduct error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function getCategories(req, res) {
  try {
    const cacheKey = CACHE_PREFIX + 'categories';
    const cached = cache.get(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ categories: cached });
    }

    const db = getDb();
    const categories = db.prepare('SELECT DISTINCT category FROM products ORDER BY category').all();
    const list = categories.map(c => c.category);

    cache.set(cacheKey, list, 60); // categories change rarely, cache for 60s
    res.set('X-Cache', 'MISS');
    return res.json({ categories: list });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct, getCategories };