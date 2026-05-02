import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Orders.css';

const STATUS_COLORS = {
  pending: { bg: '#FFF8E1', color: '#F59E0B', label: 'Pending' },
  processing: { bg: '#EFF6FF', color: '#3B82F6', label: 'Processing' },
  shipped: { bg: '#F0FDF4', color: '#16A34A', label: 'Shipped' },
  delivered: { bg: '#F0FDF4', color: '#15803D', label: 'Delivered' },
  cancelled: { bg: '#FFF1F2', color: '#E11D48', label: 'Cancelled' },
};

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS.pending;
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.color}30` }}
      className="status-badge">
      {s.label}
    </span>
  );
}

export default function Orders() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState({});

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    api.get('/orders/my')
      .then(res => setOrders(res.data.orders))
      .catch(() => setError('Failed to load orders'))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const loadDetail = async (orderId) => {
    if (expanded === orderId) { setExpanded(null); return; }
    setExpanded(orderId);
    if (detail[orderId]) return;
    try {
      const res = await api.get(`/orders/${orderId}`);
      setDetail(d => ({ ...d, [orderId]: res.data.order }));
    } catch { /* ignore */ }
  };

  const formatDate = (dt) => new Date(dt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  if (loading) return (
    <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" />
    </div>
  );

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="orders-page">
          <div className="orders-header">
            <h1 className="orders-title">Your Orders</h1>
            <p className="orders-sub">Track and review your purchase history</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {orders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.3">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
              </div>
              <h3>No orders yet</h3>
              <p>Your completed orders will appear here.</p>
              <a href="/" className="btn btn-primary">Start shopping</a>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map(order => (
                <div key={order.id} className="order-card card">
                  <div className="order-header" onClick={() => loadDetail(order.id)}>
                    <div className="order-meta">
                      <div className="order-id">Order #{order.id}</div>
                      <div className="order-date">{formatDate(order.created_at)}</div>
                    </div>
                    <div className="order-center">
                      <StatusBadge status={order.status} />
                      <span className="order-items-count">{order.item_count} {order.item_count === 1 ? 'item' : 'items'}</span>
                    </div>
                    <div className="order-right">
                      <div className="order-total">${Number(order.total).toFixed(2)}</div>
                      <div className={`expand-icon ${expanded === order.id ? 'rotated' : ''}`}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="6 9 12 15 18 9"/>
                        </svg>
                      </div>
                    </div>
                  </div>

                  {expanded === order.id && (
                    <div className="order-detail">
                      {detail[order.id] ? (
                        <div className="detail-items">
                          {detail[order.id].items.map((item, i) => (
                            <div key={i} className="detail-item">
                              <div className="detail-item-img">
                                {item.image_url
                                  ? <img src={item.image_url} alt={item.name} />
                                  : <div className="img-placeholder-sm">◇</div>
                                }
                              </div>
                              <div className="detail-item-info">
                                <div className="detail-item-name">{item.name}</div>
                                <div className="detail-item-qty">Qty: {item.quantity}</div>
                              </div>
                              <div className="detail-item-price">
                                ${(item.price * item.quantity).toFixed(2)}
                              </div>
                            </div>
                          ))}
                          <div className="detail-total">
                            <span>Total</span>
                            <span>${Number(detail[order.id].total).toFixed(2)}</span>
                          </div>
                        </div>
                      ) : (
                        <div style={{ padding: '20px', textAlign: 'center' }}>
                          <div className="spinner" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
