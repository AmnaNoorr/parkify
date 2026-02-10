import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reservationsApi } from '../../api/reservations';
import { sessionsApi } from '../../api/sessions';

export default function DriverDashboard() {
  const [reservations, setReservations] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loadingRes, setLoadingRes] = useState(true);
  const [loadingSes, setLoadingSes] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    reservationsApi
      .getUser({})
      .then((res) => { if (res.success) setReservations(res.reservations || []); })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingRes(false));

    sessionsApi
      .getUser({ limit: 10 })
      .then((res) => { if (res.success) setSessions(res.sessions || []); })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingSes(false));
  }, []);

  const handleCancelReservation = async (id) => {
    if (!window.confirm('Cancel this reservation?')) return;
    try {
      await reservationsApi.cancel(id);
      setReservations((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckIn = async (id) => {
    try {
      await reservationsApi.checkIn(id);
      setReservations((prev) => prev.map((r) => r._id === id ? { ...r, status: 'checked_in' } : r));
    } catch (err) {
      setError(err.message);
    }
  };

  const activeReservations = reservations.filter((r) => ['pending', 'confirmed'].includes(r.status));
  const pastReservations = reservations.filter((r) => !['pending', 'confirmed'].includes(r.status));
  const activeSessions = sessions.filter((s) => !s.checkOutAt);
  const pastSessions = sessions.filter((s) => !!s.checkOutAt);

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Driver Panel</h1>
      </div>
      <p className="dashboard-subtitle">
        Find parking, manage your reservations and sessions, and pay or appeal violations.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Quick actions */}
      <div className="dashboard-grid" style={{ marginBottom: '2rem' }}>
        <Link to="/map" className="dashboard-card">
          <h3>🗺️ Find parking</h3>
          <p>Live map: your location, nearby parking &amp; route</p>
        </Link>
        <Link to="/reservations/new" className="dashboard-card">
          <h3>📝 Book a space</h3>
          <p>Create a new reservation</p>
        </Link>
        <Link to="/search" className="dashboard-card">
          <h3>🔍 Search</h3>
          <p>Search by location</p>
        </Link>
        <Link to="/violations" className="dashboard-card">
          <h3>⚠️ Violations</h3>
          <p>View, pay or appeal fines</p>
        </Link>
        <Link to="/parking-recommendation" className="dashboard-card">
          <h3>💡 Parking Recommendation</h3>
          <p>Multi-objective optimization with personalization</p>
        </Link>
        <Link to="/traffic-congestion" className="dashboard-card">
          <h3>🚦 Traffic &amp; Congestion</h3>
          <p>Real-time traffic flow &amp; alternative routes</p>
        </Link>
      </div>

      {/* Active Reservations */}
      <div className="driver-section">
        <div className="driver-section-header">
          <h2>Active Reservations</h2>
          <Link to="/reservations" className="btn btn-ghost btn-sm">View all</Link>
        </div>
        {loadingRes ? (
          <div className="loading">Loading reservations…</div>
        ) : activeReservations.length === 0 ? (
          <div className="driver-empty-state">
            <p>No active reservations.</p>
            <Link to="/reservations/new" className="btn btn-primary btn-sm">Book a space</Link>
          </div>
        ) : (
          <div className="driver-cards-list">
            {activeReservations.map((r) => (
              <div key={r._id} className="driver-item-card">
                <div className="driver-item-main">
                  <div className="driver-item-title">
                    {r.facility?.name || r.facility || 'Parking Facility'}
                  </div>
                  <div className="driver-item-details">
                    <span>🚗 {r.vehiclePlate}</span>
                    <span>📅 {r.startTime ? new Date(r.startTime).toLocaleString() : '-'}</span>
                    <span>→ {r.endTime ? new Date(r.endTime).toLocaleString() : '-'}</span>
                  </div>
                </div>
                <div className="driver-item-right">
                  <span className={`badge badge-${r.status || 'pending'}`}>{r.status}</span>
                  <div className="driver-item-actions">
                    {r.status === 'confirmed' && (
                      <button className="btn btn-primary btn-sm" onClick={() => handleCheckIn(r._id)}>Check in</button>
                    )}
                    <button className="btn btn-danger btn-sm" onClick={() => handleCancelReservation(r._id)}>Cancel</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Sessions */}
      <div className="driver-section">
        <div className="driver-section-header">
          <h2>Active Sessions</h2>
          <Link to="/sessions" className="btn btn-ghost btn-sm">View all</Link>
        </div>
        {loadingSes ? (
          <div className="loading">Loading sessions…</div>
        ) : activeSessions.length === 0 ? (
          <div className="driver-empty-state">
            <p>No active parking sessions.</p>
            <Link to="/sessions/new" className="btn btn-primary btn-sm">Start session</Link>
          </div>
        ) : (
          <div className="driver-cards-list">
            {activeSessions.map((s) => (
              <div key={s._id} className="driver-item-card driver-item-active">
                <div className="driver-item-main">
                  <div className="driver-item-title">
                    {s.space?.identifier || s.space?._id || 'Space'}{s.space?.facility?.name ? ` · ${s.space.facility.name}` : ''}
                  </div>
                  <div className="driver-item-details">
                    <span>🚗 {s.vehiclePlate}</span>
                    <span>⏰ Checked in: {s.checkInAt ? new Date(s.checkInAt).toLocaleString() : '-'}</span>
                  </div>
                </div>
                <div className="driver-item-right">
                  <span className="badge badge-available">Active</span>
                  <div className="driver-item-amount">₹{s.amountPaid ?? 0}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past Reservations */}
      {pastReservations.length > 0 && (
        <div className="driver-section">
          <div className="driver-section-header">
            <h2>Past Reservations</h2>
            <Link to="/reservations" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          <div className="driver-cards-list">
            {pastReservations.slice(0, 5).map((r) => (
              <div key={r._id} className="driver-item-card driver-item-past">
                <div className="driver-item-main">
                  <div className="driver-item-title">
                    {r.facility?.name || r.facility || 'Parking Facility'}
                  </div>
                  <div className="driver-item-details">
                    <span>🚗 {r.vehiclePlate}</span>
                    <span>📅 {r.startTime ? new Date(r.startTime).toLocaleString() : '-'}</span>
                  </div>
                </div>
                <div className="driver-item-right">
                  <span className={`badge badge-${r.status || 'pending'}`}>{r.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Sessions */}
      {pastSessions.length > 0 && (
        <div className="driver-section">
          <div className="driver-section-header">
            <h2>Session History</h2>
            <Link to="/sessions" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          <div className="driver-cards-list">
            {pastSessions.slice(0, 5).map((s) => (
              <div key={s._id} className="driver-item-card driver-item-past">
                <div className="driver-item-main">
                  <div className="driver-item-title">
                    {s.space?.identifier || s.space?._id || 'Space'}{s.space?.facility?.name ? ` · ${s.space.facility.name}` : ''}
                  </div>
                  <div className="driver-item-details">
                    <span>🚗 {s.vehiclePlate}</span>
                    <span>📅 {s.checkInAt ? new Date(s.checkInAt).toLocaleString() : '-'} → {s.checkOutAt ? new Date(s.checkOutAt).toLocaleString() : '-'}</span>
                  </div>
                </div>
                <div className="driver-item-right">
                  <span className="badge badge-paid">Completed</span>
                  <div className="driver-item-amount">₹{s.amountPaid ?? 0}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
