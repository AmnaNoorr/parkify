import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canStartSession, ROLES } from '../config/roles';
import { sessionsApi } from '../api/sessions';

export default function SessionList() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [limit, setLimit] = useState(20);
  const isDriver = user?.role === ROLES.DRIVER;
  const canCheckInOut = [ROLES.ATTENDANT, ROLES.OPERATOR, ROLES.ADMIN].includes(user?.role);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    sessionsApi
      .getUser({ vehiclePlate: vehiclePlate || undefined, limit })
      .then((res) => { if (!cancelled && res.success) setSessions(res.sessions || []); })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [vehiclePlate, limit]);

  const handleCheckOut = async (sessionId) => {
    if (!window.confirm('Check out this session?')) return;
    try {
      setError('');
      await sessionsApi.checkOut(sessionId, {});
      setSessions((prev) =>
        prev.map((s) =>
          s._id === sessionId ? { ...s, checkOutAt: new Date().toISOString(), paymentStatus: 'paid' } : s
        )
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>{isDriver ? 'My sessions' : 'Sessions'}</h1>
        {canStartSession(user?.role) && (
          <Link to="/sessions/new" className="btn btn-primary">Start session</Link>
        )}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 180 }}>
          <label>Vehicle plate</label>
          <input value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="Filter by plate" />
        </div>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 100 }}>
          <label>Limit</label>
          <input type="number" min={1} max={50} value={limit} onChange={(e) => setLimit(Number(e.target.value) || 10)} />
        </div>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Space / Facility</th>
                <th>Vehicle</th>
                <th>Check in</th>
                <th>Check out</th>
                <th>Amount</th>
                {canCheckInOut && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s._id}>
                  <td>{s.space?.identifier || s.space?._id} {s.space?.facility?.name && `· ${s.space.facility.name}`}</td>
                  <td>{s.vehiclePlate}</td>
                  <td>{s.checkInAt ? new Date(s.checkInAt).toLocaleString() : '-'}</td>
                  <td>{s.checkOutAt ? new Date(s.checkOutAt).toLocaleString() : 'Active'}</td>
                  <td>₹{s.amountPaid ?? 0}</td>
                  {canCheckInOut && (
                    <td>
                      {!s.checkOutAt && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleCheckOut(s._id)}>Check out</button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {sessions.length === 0 && <div className="empty">No sessions.</div>}
        </div>
      )}
    </div>
  );
}
