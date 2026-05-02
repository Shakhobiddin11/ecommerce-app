import { useState, useEffect } from 'react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import './Products.css';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (category) params.append('category', category);
      if (sort) params.append('sort', sort);

      const res = await api.get(`/products?${params}`);
      setProducts(res.data.products);
    } catch {
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/products/categories').then(res => setCategories(res.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(timer);
  }, [search, category, sort]);

  return (
    <div className="page-wrapper">
      <div className="container">
        {/* Hero */}
        <div className="shop-hero">
          <div className="hero-tag">New Arrivals · Free Shipping</div>
          <h1 className="hero-title">
            Curated for<br />
            <span className="hero-accent">Modern Living</span>
          </h1>
          <p className="hero-sub">Thoughtfully selected products for those who appreciate quality.</p>
        </div>

        {/* Filters */}
        <div className="filters-bar">
          <div className="search-wrap">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              className="form-input search-input"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-controls">
            <select className="form-input filter-select" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <select className="form-input filter-select" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low–High</option>
              <option value="price_desc">Price: High–Low</option>
              <option value="name_asc">Name A–Z</option>
            </select>
          </div>
        </div>

        {/* Results info */}
        {!loading && (
          <div className="results-info">
            {products.length} {products.length === 1 ? 'product' : 'products'}
            {category && <span> in <strong>{category}</strong></span>}
            {search && <span> matching "<strong>{search}</strong>"</span>}
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading products...</p>
          </div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">◇</div>
            <h3>No products found</h3>
            <p>Try adjusting your search or filters.</p>
            <button className="btn btn-outline" onClick={() => { setSearch(''); setCategory(''); }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="products-grid">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
