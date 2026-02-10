import { useState } from 'react';
import { searchApi } from '../api/search';

export default function SearchParking() {
  const [lat, setLat] = useState('33.68');
  const [lng, setLng] = useState('73.05');
  const [radius, setRadius] = useState('5');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResults(null);
    try {
      const res = await searchApi.parking({ lat, lng, radius });
      setResults(Array.isArray(res.results) ? res.results : res.data?.results || []);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Search parking</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 480, marginBottom: '1.5rem' }}>
        <form onSubmit={handleSearch}>
          <div className="form-group">
            <label>Latitude</label>
            <input value={lat} onChange={(e) => setLat(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Longitude</label>
            <input value={lng} onChange={(e) => setLng(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Radius (km)</label>
            <input type="number" step="0.5" value={radius} onChange={(e) => setRadius(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Searching...' : 'Search'}</button>
        </form>
      </div>
      {results && (
        <div className="grid grid-2">
          {results.map((r, i) => (
            <div key={r.facility?._id || i} className="card">
              <h3>{r.facility?.name || r.name || 'Facility'}</h3>
              <p style={{ color: 'var(--text-muted)' }}>Distance: {r.distance?.toFixed(2)} km · Price: ₹{r.currentPrice ?? r.facility?.basePricePerHour}/hr</p>
            </div>
          ))}
          {results.length === 0 && <div className="empty">No results.</div>}
        </div>
      )}
    </div>
  );
}
