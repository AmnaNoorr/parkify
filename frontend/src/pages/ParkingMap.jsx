import { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { facilitiesApi } from '../api/facilities';
import { geocodeLocation } from '../utils/geocoding';

// Fix default marker icons in Leaflet with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const DEFAULT_CENTER = [33.6844, 73.0479]; // Islamabad
const DEFAULT_ZOOM = 14;
const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length < 2) return;
    map.fitBounds(positions, { padding: [40, 40], maxZoom: 15 });
  }, [map, positions]);
  return null;
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (!center) return;
    map.setView(center, map.getZoom(), { animate: true });
  }, [map, center]);
  return null;
}

export default function ParkingMap() {
  const [userPosition, setUserPosition] = useState(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [nearby, setNearby] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLabel, setSearchLabel] = useState('');
  const [searching, setSearching] = useState(false);

  const loadNearby = useCallback(async (lat, lng, radius = 5) => {
    try {
      const res = await facilitiesApi.searchNearby({ lat, lng, radius });
      const list = res.results || (res.success && res.data?.results) ? (res.data?.results || res.results) : [];
      setNearby(Array.isArray(list) ? list : []);
    } catch (e) {
      setNearby([]);
      setError(e.message || 'Could not load nearby parking');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    if (!navigator.geolocation) {
      setMapCenter(DEFAULT_CENTER);
      loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserPosition([lat, lng]);
        setMapCenter([lat, lng]);
        loadNearby(lat, lng);
        setLoading(false);
      },
      () => {
        setMapCenter(DEFAULT_CENTER);
        loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [loadNearby]);

  const openGoogleMaps = useCallback((item) => {
    const fac = item.facility || item;
    const coords = fac.location?.coordinates || fac.coordinates;
    if (!coords || coords.length < 2) return;
    const [lng2, lat2] = coords;
    const origin = userPosition || mapCenter;
    let url = `https://www.google.com/maps/dir/?api=1&destination=${lat2},${lng2}`;
    if (origin) {
      url += `&origin=${origin[0]},${origin[1]}`;
    }
    window.open(url, '_blank', 'noopener');
    setSelectedFacility(item);
  }, [userPosition, mapCenter]);

  const handleSearch = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setSearching(true);
    const result = await geocodeLocation(searchQuery);
    if (!result) {
      setSearching(false);
      setError('Location not found');
      return;
    }
    const nextCenter = [result.lat, result.lng];
    setSearchLabel(result.label);
    setMapCenter(nextCenter);
    setSelectedFacility(null);
    await loadNearby(result.lat, result.lng);
    setSearching(false);
  }, [searchQuery, loadNearby]);

  return (
    <div className="parking-map-page">
      <div className="page-header" style={{ marginBottom: '0.75rem' }}>
        <h1>Live map - nearby parking</h1>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search city or location"
            style={{ minWidth: 240 }}
          />
          <button type="submit" className="btn btn-primary" disabled={searching}>
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading">Getting your location...</div>}
      {searchLabel && <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Showing results near: {searchLabel}</div>}
      <div className="map-wrapper">
        <MapContainer
          center={mapCenter}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%', borderRadius: 'var(--radius)' }}
          scrollWheelZoom
        >
          <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
          <RecenterMap center={mapCenter} />
          {userPosition && (
            <Marker position={userPosition}>
              <Popup>Your location</Popup>
            </Marker>
          )}
          {nearby.map((item, i) => {
            const fac = item.facility || item;
            const coords = fac.location?.coordinates || fac.coordinates;
            if (!coords || coords.length < 2) return null;
            const pos = [coords[1], coords[0]];
            return (
              <Marker
                key={fac._id || i}
                position={pos}
                eventHandlers={{
                  click: () => openGoogleMaps(item),
                }}
              >
                <Popup>
                  <strong>{fac.name || 'Parking'}</strong>
                  <br />
                  {item.distance != null && `${item.distance.toFixed(2)} km away`}
                  {item.currentPrice != null && ` - Rs ${item.currentPrice}/hr`}
                  <br />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => openGoogleMaps(item)}>Open in Google Maps</button>
                </Popup>
              </Marker>
            );
          })}
          {userPosition && mapCenter && <FitBounds positions={[userPosition, mapCenter]} />}
        </MapContainer>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Nearby parking ({nearby.length})</h3>
        {nearby.length === 0 && !loading && <p className="empty">No facilities in range. Try moving or increasing radius.</p>}
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {nearby.slice(0, 10).map((item, i) => {
            const fac = item.facility || item;
            const isSelected = selectedFacility === item || (selectedFacility?.facility?._id === fac._id);
            return (
              <li
                key={fac._id || i}
                style={{
                  padding: '0.5rem 0',
                  borderBottom: '1px solid var(--surface2)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  background: isSelected ? 'rgba(20, 184, 166, 0.1)' : undefined,
                }}
              >
                <span><strong>{fac.name || 'Parking'}</strong> - {item.distance != null ? `${item.distance.toFixed(2)} km` : ''} - Rs {item.currentPrice ?? fac.basePricePerHour}/hr</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => openGoogleMaps(item)}>Directions</button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
