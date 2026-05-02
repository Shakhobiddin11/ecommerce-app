const { getDb } = require('../config/database');

function getCart(req, res) {
  try {
    const db = getDb();
    const items = db.prepare(`
      SELECT ci.id, ci.quantity, ci.product_id,
             p.name, p.price, p.image_url, p.stock, p.category
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.user_id = ?
    `).all(req.user.id);

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return res.json({ items, total: parseFloat(total.toFixed(2)), count: items.length });
  } catch (err) {
    console.error('getCart error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function addToCart(req, res) {
  try {
    const db = getDb();
    const { product_id, quantity = 1 } = req.body;
    const qty = parseInt(quantity);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.stock < qty) {
      return res.status(400).json({ error: `Only ${product.stock} items in stock` });
    }

    const existing = db.prepare('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, product_id);

    if (existing) {
      const newQty = existing.quantity + qty;
      if (product.stock < newQty) {
        return res.status(400).json({ error: `Only ${product.stock} items available in stock` });
      }
      db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(newQty, existing.id);
    } else {
      db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(req.user.id, product_id, qty);
    }

    return res.status(201).json({ message: 'Item added to cart' });
  } catch (err) {
    console.error('addToCart error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function updateCartItem(req, res) {
  try {
    const db = getDb();
    const { quantity } = req.body;
    const qty = parseInt(quantity);

    if (!qty || qty < 1) {
      return res.status(400).json({ error: 'Quantity must be at least 1' });
    }

    const item = db.prepare('SELECT ci.*, p.stock FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.id = ? AND ci.user_id = ?').get(req.params.id, req.user.id);
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    if (item.stock < qty) {
      return res.status(400).json({ error: `Only ${item.stock} items available` });
    }

    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(qty, req.params.id);
    return res.json({ message: 'Cart item updated' });
  } catch (err) {
    console.error('updateCartItem error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function removeFromCart(req, res) {
  try {
    const db = getDb();
    const item = db.prepare('SELECT * FROM cart_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' });
    }

    db.prepare('DELETE FROM cart_items WHERE id = ?').run(req.params.id);
    return res.json({ message: 'Item removed from cart' });
  } catch (err) {
    console.error('removeFromCart error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function clearCart(req, res) {
  try {
    const db = getDb();
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    return res.json({ message: 'Cart cleared' });
  } catch (err) {
    console.error('clearCart error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
