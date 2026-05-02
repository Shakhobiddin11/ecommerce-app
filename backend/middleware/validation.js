function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters');
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Valid email is required');
  }
  if (!password || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }
  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Valid email is required');
  }
  if (!password) {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }
  next();
}

function validateProduct(req, res, next) {
  const { name, description, price, stock, category } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Product name must be at least 2 characters');
  }
  if (!description || typeof description !== 'string' || description.trim().length < 10) {
    errors.push('Description must be at least 10 characters');
  }
  if (price === undefined || isNaN(parseFloat(price)) || parseFloat(price) < 0) {
    errors.push('Price must be a non-negative number');
  }
  if (stock !== undefined && (isNaN(parseInt(stock)) || parseInt(stock) < 0)) {
    errors.push('Stock must be a non-negative integer');
  }
  if (!category || typeof category !== 'string' || category.trim().length < 2) {
    errors.push('Category must be at least 2 characters');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }
  next();
}

function validateCartItem(req, res, next) {
  const { product_id, quantity } = req.body;
  const errors = [];

  if (!product_id || isNaN(parseInt(product_id))) {
    errors.push('Valid product_id is required');
  }
  if (quantity !== undefined && (isNaN(parseInt(quantity)) || parseInt(quantity) < 1)) {
    errors.push('Quantity must be a positive integer');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }
  next();
}

module.exports = { validateRegister, validateLogin, validateProduct, validateCartItem };
