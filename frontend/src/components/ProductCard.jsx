import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './ProductCard.css';

export default function ProductCard({ product, onDelete, onEdit }) {
  const { addToCart } = useCart();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    try {
      setAdding(true); setError('');
      await addToCart(product.id, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add');
      setTimeout(() => setError(''), 3000);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="product-card">
      <div className="product-img-wrap">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className="product-img" loading="lazy" />
        ) : (
          <div className="product-img-placeholder">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21,15 16,10 5,21"/>
            </svg>
          </div>
        )}
        <div className="product-category">{product.category}</div>
        {product.stock === 0 && <div className="product-out">Out of stock</div>}
      </div>

      <div className="product-body">
        <div className="product-info">
          <h3 className="product-name">{product.name}</h3>
          <p className="product-desc">{product.description}</p>
        </div>

        <div className="product-footer">
          <div className="product-price">${product.price.toFixed(2)}</div>
          <div className="product-actions">
            {isAdmin ? (
              <div className="admin-actions">
                <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); onEdit && onEdit(product); }}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); onDelete && onDelete(product.id); }}>Delete</button>
              </div>
            ) : (
              <button
                className={`btn btn-sm ${added ? 'btn-success' : 'btn-copper'}`}
                onClick={handleAddToCart}
                disabled={adding || product.stock === 0}
              >
                {adding ? '...' : added ? '✓ Added' : '+ Cart'}
              </button>
            )}
          </div>
        </div>
        {error && <p className="product-error">{error}</p>}
      </div>
    </div>
  );
}
