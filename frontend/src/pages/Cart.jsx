import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import api from '../api/axios';
import './Cart.css';

export default function Cart() {
  const { cart, loading, updateItem, removeItem, fetchCart } = useCart();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleQty = async (item, delta) => {
    const newQty = item.quantity + delta;
    if (newQty < 1) return;
    try { await updateItem(item.id, newQty); }
    catch (err) { setError(err.response?.data?.error || 'Update failed'); setTimeout(() => setError(''), 3000); }
  };

  const handleRemove = async (itemId) => {
    try { await removeItem(itemId); }
    catch { setError('Remove failed'); setTimeout(() => setError(''), 3000); }
  };

  const handleCheckout = async () => {
    try {
      setCheckingOut(true); setError(''); setSuccess('');
      const res = await api.post('/orders');
      await fetchCart(); // force cart to re-fetch from server
      setSuccess(`Order #${res.data.order.id} placed successfully!`);
      setTimeout(() => navigate('/orders'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Checkout failed');
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) return (
    <div className="page-wrapper" style={{display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div className="spinner" />
    </div>
  );

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="cart-page">
          <div className="cart-header">
            <h1 className="cart-title">Your Cart</h1>
            {cart.count > 0 && <span className="cart-count">{cart.count} {cart.count === 1 ? 'item' : 'items'}</span>}
          </div>

          {success && <div className="alert alert-success">✓ {success}</div>}
          {error && <div className="alert alert-error">✕ {error}</div>}

          {cart.items.length === 0 ? (
            <div className="empty-cart">
              <div className="empty-cart-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.3">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                  <line x1="3" y1="6" x2="21" y2="6"/>
                  <path d="M16 10a4 4 0 01-8 0"/>
                </svg>
              </div>
              <h3>Your cart is empty</h3>
              <p>Discover our curated collection of quality products.</p>
              <Link to="/" className="btn btn-primary btn-lg">Start Shopping</Link>
            </div>
          ) : (
            <div className="cart-layout">
              {/* Items */}
              <div className="cart-items">
                {cart.items.map(item => (
                  <div key={item.id} className="cart-item card">
                    <div className="cart-item-img">
                      {item.image_url
                        ? <img src={item.image_url} alt={item.name} />
                        : <div className="img-placeholder">◇</div>
                      }
                    </div>
                    <div className="cart-item-info">
                      <div className="cart-item-meta">
                        <span className="cart-item-cat">{item.category}</span>
                      </div>
                      <h3 className="cart-item-name">{item.name}</h3>
                      <div className="cart-item-price">${item.price.toFixed(2)} ea</div>
                    </div>
                    <div className="cart-item-controls">
                      <div className="qty-control">
                        <button className="qty-btn" onClick={() => handleQty(item, -1)} disabled={item.quantity <= 1}>−</button>
                        <span className="qty-value">{item.quantity}</span>
                        <button className="qty-btn" onClick={() => handleQty(item, 1)} disabled={item.quantity >= item.stock}>+</button>
                      </div>
                      <div className="cart-item-subtotal">${(item.price * item.quantity).toFixed(2)}</div>
                      <button className="remove-btn" onClick={() => handleRemove(item.id)} title="Remove">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                          <path d="M10 11v6M14 11v6"/>
                          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="cart-summary card">
                <h2 className="summary-title">Order Summary</h2>
                <div className="summary-rows">
                  {cart.items.map(item => (
                    <div key={item.id} className="summary-row">
                      <span>{item.name} × {item.quantity}</span>
                      <span>${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="summary-divider" />
                <div className="summary-total">
                  <span>Total</span>
                  <span className="total-amount">${cart.total.toFixed(2)}</span>
                </div>
                <div className="summary-note">Free shipping · Secure checkout</div>
                <button
                  className="btn btn-copper btn-lg btn-full"
                  onClick={handleCheckout}
                  disabled={checkingOut}
                >
                  {checkingOut ? 'Placing order...' : 'Place Order'}
                </button>
                <Link to="/" className="btn btn-outline btn-full" style={{textAlign:'center',marginTop:8}}>
                  Continue Shopping
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}