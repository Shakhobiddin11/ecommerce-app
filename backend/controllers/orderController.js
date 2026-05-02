const { getDb } = require('../config/database');

function createOrder(req, res) {
  const db = getDb();
  try {
    const cartItems = db.prepare(`
      SELECT ci.quantity, ci.product_id, p.price, p.stock, p.name
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.user_id = ?
    `).all(req.user.id);

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    for (const item of cartItems) {
      if (item.stock < item.quantity) {
        return res.status(400).json({ error: `Insufficient stock for "${item.name}"` });
      }
    }

    const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    db.exec('BEGIN');
    try {
      const orderResult = db.prepare(
        'INSERT INTO orders (user_id, total, status) VALUES (?, ?, ?)'
      ).run(req.user.id, parseFloat(total.toFixed(2)), 'pending');

      const orderId = orderResult.lastInsertRowid;

      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)'
      );
      const reduceStock = db.prepare(
        'UPDATE products SET stock = stock - ? WHERE id = ?'
      );

      for (const item of cartItems) {
        insertItem.run(orderId, item.product_id, item.quantity, item.price);
        reduceStock.run(item.quantity, item.product_id);
      }

      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);

      db.exec('COMMIT');

      return res.status(201).json({
        message: 'Order placed successfully',
        order: { id: orderId, total: parseFloat(total.toFixed(2)), status: 'pending' }
      });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    console.error('createOrder error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function getUserOrders(req, res) {
  try {
    const db = getDb();
    const orders = db.prepare(`
      SELECT o.id, o.total, o.status, o.created_at,
             COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id = ?
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `).all(req.user.id);

    return res.json({ orders });
  } catch (err) {
    console.error('getUserOrders error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function getOrderById(req, res) {
  try {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const items = db.prepare(`
      SELECT oi.quantity, oi.price, p.name, p.image_url, p.id as product_id
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `).all(req.params.id);

    return res.json({ order: { ...order, items } });
  } catch (err) {
    console.error('getOrderById error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function getAllOrders(req, res) {
  try {
    const db = getDb();
    const orders = db.prepare(`
      SELECT o.id, o.total, o.status, o.created_at,
             u.name as user_name, u.email as user_email,
             COUNT(oi.id) as item_count
      FROM orders o
      JOIN users u ON o.user_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `).all();

    return res.json({ orders });
  } catch (err) {
    console.error('getAllOrders error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function updateOrderStatus(req, res) {
  try {
    const db = getDb();
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    return res.json({ message: 'Order status updated' });
  } catch (err) {
    console.error('updateOrderStatus error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { createOrder, getUserOrders, getOrderById, getAllOrders, updateOrderStatus };