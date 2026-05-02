import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Admin.css';

const EMPTY_FORM = { name: '', description: '', price: '', stock: '', category: '', image_url: '' };
const STATUS_OPTIONS = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function Admin() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!isAdmin) { navigate('/'); return; }
    fetchData();
  }, [isAdmin, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes] = await Promise.all([
        api.get('/products'),
        api.get('/orders'),
      ]);
      setProducts(prodRes.data.products);
      setOrders(ordRes.data.orders);
    } catch (err) {
      showMsg('error', 'Failed to load data: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 5000);
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
      category: product.category,
      image_url: product.image_url || '',
    });
    setEditId(product.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteConfirm = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      setProducts(prev => prev.filter(x => x.id !== id));
      setDeleteConfirmId(null);
      showMsg('success', 'Product deleted successfully');
    } catch (err) {
      setDeleteConfirmId(null);
      showMsg('error', 'Delete failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        stock: parseInt(form.stock) || 0,
        category: form.category,
        image_url: form.image_url || null,
      };

      if (editId) {
        const res = await api.put(`/products/${editId}`, payload);
        setProducts(prev => prev.map(x => x.id === editId ? res.data.product : x));
        showMsg('success', 'Product updated successfully');
      } else {
        const res = await api.post('/products', payload);
        setProducts(prev => [res.data.product, ...prev]);
        showMsg('success', 'Product created successfully');
      }
      handleCancelForm();
    } catch (err) {
      const details = err.response?.data?.details;
      showMsg('error', details ? details.join(', ') : (err.response?.data?.error || 'Save failed: ' + err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setOrders(prev => prev.map(x => x.id === orderId ? { ...x, status } : x));
      showMsg('success', `Order #${orderId} updated to "${status}"`);
    } catch (err) {
      showMsg('error', 'Status update failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const formatDate = (dt) => new Date(dt).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });

  if (loading) return (
    <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" />
    </div>
  );

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="admin-page">

          {/* Header */}
          <div className="admin-header">
            <div>
              <div className="badge badge-admin" style={{ marginBottom: 8 }}>Admin Panel</div>
              <h1 className="admin-title">Store Management</h1>
            </div>
            <div className="admin-stats">
              <div className="stat-card card">
                <div className="stat-num">{products.length}</div>
                <div className="stat-label">Products</div>
              </div>
              <div className="stat-card card">
                <div className="stat-num">{orders.length}</div>
                <div className="stat-label">Orders</div>
              </div>
              <div className="stat-card card">
                <div className="stat-num">${orders.reduce((s, o) => s + Number(o.total), 0).toFixed(0)}</div>
                <div className="stat-label">Revenue</div>
              </div>
            </div>
          </div>

          {/* Message */}
          {msg.text && (
            <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-error'}`}>
              {msg.type === 'success' ? '✓' : '✕'} {msg.text}
            </div>
          )}

          {/* Delete confirmation modal */}
          {deleteConfirmId && (
            <div className="modal-overlay">
              <div className="modal-box card">
                <h3 className="modal-title">Delete Product?</h3>
                <p className="modal-text">This cannot be undone. The product will be permanently removed.</p>
                <div className="modal-actions">
                  <button className="btn btn-outline" onClick={() => setDeleteConfirmId(null)}>Cancel</button>
                  <button className="btn btn-danger" onClick={() => handleDeleteConfirm(deleteConfirmId)}>Yes, Delete</button>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="admin-tabs">
            <button className={`tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
              Products ({products.length})
            </button>
            <button className={`tab-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
              Orders ({orders.length})
            </button>
          </div>

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="admin-content">

              {/* Product Form */}
              {showForm ? (
                <div className="card product-form-card">
                  <div className="form-card-header">
                    <h2>{editId ? `Editing Product #${editId}` : 'Add New Product'}</h2>
                    <button className="btn btn-outline btn-sm" onClick={handleCancelForm}>Cancel</button>
                  </div>
                  <form onSubmit={handleSubmit} className="product-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Product Name *</label>
                        <input
                          className="form-input"
                          value={form.name}
                          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                          required
                          placeholder="e.g. Leather Wallet"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Category *</label>
                        <input
                          className="form-input"
                          value={form.category}
                          onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                          required
                          placeholder="e.g. Accessories"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description * (min 10 chars)</label>
                      <textarea
                        className="form-input"
                        rows={3}
                        value={form.description}
                        onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        required
                        placeholder="Describe the product..."
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Price ($) *</label>
                        <input
                          className="form-input"
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.price}
                          onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                          required
                          placeholder="0.00"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Stock</label>
                        <input
                          className="form-input"
                          type="number"
                          min="0"
                          value={form.stock}
                          onChange={e => setForm(f => ({ ...f, stock: e.target.value }))}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Image URL (optional)</label>
                      <input
                        className="form-input"
                        value={form.image_url}
                        onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                        placeholder="https://..."
                      />
                    </div>
                    {form.image_url && (
                      <div className="img-preview-wrap">
                        <img src={form.image_url} alt="preview" className="img-preview" onError={e => e.target.style.display='none'} />
                      </div>
                    )}
                    <div className="form-actions">
                      <button type="submit" className="btn btn-copper btn-lg" disabled={saving}>
                        {saving ? 'Saving...' : editId ? 'Save Changes' : 'Create Product'}
                      </button>
                      <button type="button" className="btn btn-outline btn-lg" onClick={handleCancelForm}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <button className="btn btn-copper" onClick={() => setShowForm(true)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                  Add New Product
                </button>
              )}

              {/* Products table */}
              <div className="admin-table-wrap card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id}>
                        <td>
                          <div className="table-product">
                            <div className="table-img">
                              {p.image_url
                                ? <img src={p.image_url} alt={p.name} onError={e => e.target.style.display='none'} />
                                : <span>◇</span>
                              }
                            </div>
                            <div>
                              <div className="table-name">{p.name}</div>
                              <div className="table-desc">
                                {p.description.length > 60 ? p.description.substring(0, 60) + '...' : p.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td><span className="table-cat">{p.category}</span></td>
                        <td className="table-price">${Number(p.price).toFixed(2)}</td>
                        <td>
                          <span className={`stock-badge ${p.stock === 0 ? 'out' : p.stock < 10 ? 'low' : 'ok'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => handleEdit(p)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => setDeleteConfirmId(p.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>
                          No products yet. Click "Add New Product" to get started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="admin-content">
              <div className="admin-table-wrap card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o.id}>
                        <td>
                          <div className="table-name">#{o.id}</div>
                          <div className="table-desc">{formatDate(o.created_at)}</div>
                        </td>
                        <td>
                          <div className="table-name">{o.user_name}</div>
                          <div className="table-desc">{o.user_email}</div>
                        </td>
                        <td>{o.item_count}</td>
                        <td className="table-price">${Number(o.total).toFixed(2)}</td>
                        <td>
                          <select
                            className="form-input status-select"
                            value={o.status}
                            onChange={e => handleStatusChange(o.id, e.target.value)}
                          >
                            {STATUS_OPTIONS.map(s => (
                              <option key={s} value={s}>
                                {s.charAt(0).toUpperCase() + s.slice(1)}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>
                          No orders yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}