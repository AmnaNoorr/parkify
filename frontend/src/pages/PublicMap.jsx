import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { publicNearby } from '../api/publicApi';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const DEFAULT_CENTER = [33.6844, 73.0479];
const DEFAULT_ZOOM = 13;
const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

export default function PublicMap() {
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNearby = (lat, lng, radius = 5) => {
    setLoading(true);
    setError('');
    publicNearby({ lat, lng, radius })
      .then((res) => {
        setNearby(res.results || []);
        setCenter([lat, lng]);
      })
      .catch((e) => {
        setNearby([]);
        setError(e.message || 'Could not load parking');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => loadNearby(pos.coords.latitude, pos.coords.longitude),
      () => loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1]),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => loadNearby(pos.coords.latitude, pos.coords.longitude),
      () => setError('Location denied'),
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="public-map-page">
      <nav className="nav" style={{ marginBottom: 0 }}>
        <div className="nav-inner">
          <span className="nav-brand">Smart City Parking</span>
          <div className="nav-links">
            <Link to="/login">Sign in</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
          </div>
        </div>
      </nav>
      <div className="container" style={{ paddingTop: '1rem' }}>
        <div className="page-header">
          <h1>Find parking</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Browse nearby facilities. Sign in to reserve and pay.</p>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={handleUseLocation} disabled={loading}>
            Use my location
          </button>
        </div>
        <div className="map-wrapper" style={{ height: 400 }}>
          <MapContainer center={center} zoom={DEFAULT_ZOOM} style={{ height: '100%', width: '100%', borderRadius: 'var(--radius)' }} scrollWheelZoom>
            <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
            {nearby.map((item, i) => {
              const fac = item.facility || item;
              const coords = fac.location?.coordinates || fac.coordinates;
              if (!coords || coords.length < 2) return null;
              const pos = [coords[1], coords[0]];
              return (
                <Marker key={fac._id || i} position={pos}>
                  <Popup>
                    <strong>{fac.name || 'Parking'}</strong>
                    <br />
                    {item.distance != null && `${item.distance.toFixed(2)} km`}
                    {item.currentPrice != null && ` - Rs ${item.currentPrice}/hr`}
                    <br />
                    <Link to="/login">Sign in to reserve</Link>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
        {nearby.length > 0 && (
          <div className="card" style={{ marginTop: '1rem' }}>
            <h3>Nearby ({nearby.length})</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {nearby.slice(0, 8).map((item, i) => {
                const fac = item.facility || item;
                return (
                  <li key={fac._id || i} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--surface2)' }}>
                    <strong>{fac.name}</strong> - {item.distance != null ? `${item.distance.toFixed(2)} km` : ''} - Rs {item.currentPrice ?? fac.basePricePerHour}/hr
                  </li>
                );
              })}
            </ul>
            <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>
              <Link to="/register">Create an account</Link> to reserve a spot and pay.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
