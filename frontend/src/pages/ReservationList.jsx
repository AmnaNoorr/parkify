import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canCreateReservation, ROLES } from '../config/roles';
import { reservationsApi } from '../api/reservations';

export default function ReservationList() {
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const isDriver = user?.role === ROLES.DRIVER;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = {};
    if (vehiclePlate) params.vehiclePlate = vehiclePlate;
    if (statusFilter) params.status = statusFilter;
    reservationsApi
      .getUser(params)
      .then((res) => { if (!cancelled && res.success) setReservations(res.reservations || []); })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [vehiclePlate, statusFilter]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this reservation?')) return;
    try {
      await reservationsApi.cancel(id);
      setReservations((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>{isDriver ? 'My reservations' : 'Reservations'}</h1>
        {canCreateReservation(user?.role) && (
          <Link to="/reservations/new" className="btn btn-primary">Book a space</Link>
        )}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 180 }}>
          <label>Vehicle plate</label>
          <input value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="Filter by plate" />
        </div>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 150 }}>
          <label>Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Facility</th>
                <th>Vehicle</th>
                <th>Start</th>
                <th>End</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r._id}>
                  <td>{r.facility?.name || r.facility || '-'}</td>
                  <td>{r.vehiclePlate}</td>
                  <td>{r.startTime ? new Date(r.startTime).toLocaleString() : '-'}</td>
                  <td>{r.endTime ? new Date(r.endTime).toLocaleString() : '-'}</td>
                  <td><span className={`badge badge-${r.status || 'pending'}`}>{r.status}</span></td>
                  <td>
                    {r.status === 'confirmed' && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => reservationsApi.checkIn(r._id).then(() => setReservations((p) => p.filter((x) => x._id !== r._id))).catch((e) => setError(e.message))}>Check in</button>
                    )}
                    {['pending', 'confirmed'].includes(r.status) && (
                      <button type="button" className="btn btn-danger btn-sm" style={{ marginLeft: '0.5rem' }} onClick={() => handleCancel(r._id)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {reservations.length === 0 && <div className="empty">No reservations.</div>}
        </div>
      )}
    </div>
  );
}
