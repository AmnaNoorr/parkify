import { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { facilitiesApi } from '../api/facilities';

// Fix default marker icons in Leaflet with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const DEFAULT_CENTER = [33.6844, 73.0479]; // Islamabad
const DEFAULT_ZOOM = 14;
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length < 2) return;
    map.fitBounds(positions, { padding: [40, 40], maxZoom: 15 });
  }, [map, positions]);
  return null;
}

function fetchRoute(lng1, lat1, lng2, lat2) {
  const url = `${OSRM_BASE}/${lng1},${lat1};${lng2},${lat2}?overview=full&geometries=geojson`;
  return fetch(url)
    .then((res) => res.json())
    .then((data) => {
      if (data.code !== 'Ok' || !data.routes?.[0]?.geometry?.coordinates) return null;
      return data.routes[0].geometry.coordinates.map((c) => [c[1], c[0]]);
    });
}

export default function ParkingMap() {
  const [userPosition, setUserPosition] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [routePositions, setRoutePositions] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [routing, setRouting] = useState(false);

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
      setUserPosition(DEFAULT_CENTER);
      loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserPosition([lat, lng]);
        loadNearby(lat, lng);
        setLoading(false);
      },
      () => {
        setUserPosition(DEFAULT_CENTER);
        loadNearby(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [loadNearby]);

  const routeToNearest = useCallback(async () => {
    if (!userPosition || nearby.length === 0) return;
    const first = nearby[0];
    const fac = first.facility || first;
    const coords = fac.location?.coordinates || fac.coordinates;
    if (!coords || coords.length < 2) return;
    const [lng2, lat2] = coords;
    const [lat1, lng1] = userPosition;
    setRouting(true);
    setRoutePositions([]);
    setSelectedFacility(first);
    try {
      const positions = await fetchRoute(lng1, lat1, lng2, lat2); // lng, lat, lng, lat
      setRoutePositions(positions || []);
    } catch (e) {
      setError('Could not load route');
    } finally {
      setRouting(false);
    }
  }, [userPosition, nearby]);

  const routeToFacility = useCallback(async (item) => {
    if (!userPosition) return;
    const fac = item.facility || item;
    const coords = fac.location?.coordinates || fac.coordinates;
    if (!coords || coords.length < 2) return;
    const [lng2, lat2] = coords;
    const [lat1, lng1] = userPosition;
    setRouting(true);
    setRoutePositions([]);
    setSelectedFacility(item);
    try {
      const positions = await fetchRoute(lng1, lat1, lng2, lat2);
      setRoutePositions(positions || []);
    } catch (e) {
      setError('Could not load route');
    } finally {
      setRouting(false);
    }
  }, [userPosition]);

  const center = userPosition || DEFAULT_CENTER;

  return (
    <div className="parking-map-page">
      <div className="page-header" style={{ marginBottom: '0.75rem' }}>
        <h1>Live map – nearby parking</h1>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={routeToNearest}
            disabled={loading || nearby.length === 0 || routing}
          >
            {routing ? 'Routing...' : 'Route to nearest'}
          </button>
        </div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading">Getting your location...</div>}
      <div className="map-wrapper">
        <MapContainer
          center={center}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%', borderRadius: 'var(--radius)' }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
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
                  click: () => routeToFacility(item),
                }}
              >
                <Popup>
                  <strong>{fac.name || 'Parking'}</strong>
                  <br />
                  {item.distance != null && `${item.distance.toFixed(2)} km away`}
                  {item.currentPrice != null && ` · ₹${item.currentPrice}/hr`}
                  <br />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => routeToFacility(item)}>
                    Route here
                  </button>
                </Popup>
              </Marker>
            );
          })}
          {routePositions.length > 0 && (
            <>
              <Polyline positions={routePositions} color="#14b8a6" weight={5} opacity={0.8} />
              <FitBounds positions={[userPosition, routePositions[routePositions.length - 1]]} />
            </>
          )}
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
                <span><strong>{fac.name || 'Parking'}</strong> · {item.distance != null ? `${item.distance.toFixed(2)} km` : ''} · ₹{item.currentPrice ?? fac.basePricePerHour}/hr</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => routeToFacility(item)}>Route</button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
