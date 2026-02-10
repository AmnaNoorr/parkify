import { useState } from 'react';
import { facilitiesApi } from '../api/facilities';
import { geocodeLocation } from '../utils/geocoding';

export default function SearchParking() {
  const [location, setLocation] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResults(null);
    try {
      const geo = await geocodeLocation(location);
      if (!geo) {
        setError('Location not found');
        setLoading(false);
        return;
      }
      const res = await facilitiesApi.searchNearby({ lat: geo.lat, lng: geo.lng, radius: 5 });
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
            <label>Location</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Islamabad, Lahore" required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Searching...' : 'Search'}</button>
        </form>
      </div>
      {results && (
        <div className="grid grid-2">
          {results.map((r, i) => (
            <div key={r.facility?._id || i} className="card">
              <h3>{r.facility?.name || r.name || 'Facility'}</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                {r.facility?.address && <span>{r.facility.address} - </span>}
                {r.distance != null && <span>Distance: {r.distance?.toFixed(2)} km - </span>}
                Price: Rs {r.currentPrice ?? r.estimatedPrice ?? r.facility?.basePricePerHour}/hr
              </p>
            </div>
          ))}
          {results.length === 0 && <div className="empty">No results.</div>}
        </div>
      )}
    </div>
  );
}
