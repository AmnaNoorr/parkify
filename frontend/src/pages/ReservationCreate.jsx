import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { reservationsApi } from '../api/reservations';
import { facilitiesApi } from '../api/facilities';

export default function ReservationCreate() {
  const navigate = useNavigate();
  const [facilities, setFacilities] = useState([]);
  const [form, setForm] = useState({
    facilityId: '',
    spaceId: '',
    vehiclePlate: '',
    startTime: '',
    endTime: '',
    priceAtBooking: 50,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    facilitiesApi.list({ limit: 100 }).then((res) => {
      if (res.success && res.data?.facilities) setFacilities(res.data.facilities);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const body = {
        ...form,
        startTime: form.startTime ? new Date(form.startTime).toISOString() : undefined,
        endTime: form.endTime ? new Date(form.endTime).toISOString() : undefined,
        priceAtBooking: Number(form.priceAtBooking) || 50,
      };
      const res = await reservationsApi.create(body);
      if (res.clientSecret) {
        alert('Reservation created. Complete payment with clientSecret (Stripe).');
      }
      navigate('/reservations');
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>New reservation</h1>
        <Link to="/reservations" className="btn btn-ghost">Back</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 480 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Facility</label>
            <select value={form.facilityId} onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))} required>
              <option value="">-- Select facility --</option>
              {facilities.map((f) => <option key={f._id} value={f._id}>{f.name} — {f.address || f.type}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Space ID (optional)</label>
            <input value={form.spaceId} onChange={(e) => setForm((f) => ({ ...f, spaceId: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Vehicle plate</label>
            <input value={form.vehiclePlate} onChange={(e) => setForm((f) => ({ ...f, vehiclePlate: e.target.value }))} required placeholder="ABC-1234" />
          </div>
          <div className="form-group">
            <label>Start time</label>
            <input type="datetime-local" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>End time</label>
            <input type="datetime-local" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>Price at booking (₹)</label>
            <input type="number" min={0} value={form.priceAtBooking} onChange={(e) => setForm((f) => ({ ...f, priceAtBooking: e.target.value }))} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
        </form>
      </div>
    </div>
  );
}
