import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { violationsApi } from '../api/violations';

const TYPES = ['overstay', 'no_permit', 'disabled_misuse', 'no_parking', 'payment_evasion'];

export default function ViolationReport() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    type: 'overstay',
    vehiclePlate: '',
    facilityId: '',
    spaceId: '',
    fineAmount: 500,
    notes: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await violationsApi.report(form);
      navigate('/violations');
    } catch (err) {
      setError(err.message || 'Report failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Report violation</h1>
        <Link to="/violations" className="btn btn-ghost">Back</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 480 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Vehicle plate</label>
            <input value={form.vehiclePlate} onChange={(e) => setForm((f) => ({ ...f, vehiclePlate: e.target.value }))} required placeholder="ABC-1234" />
          </div>
          <div className="form-group">
            <label>Facility ID (optional)</label>
            <input value={form.facilityId} onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Space ID (optional)</label>
            <input value={form.spaceId} onChange={(e) => setForm((f) => ({ ...f, spaceId: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Fine amount (₹)</label>
            <input type="number" min={0} value={form.fineAmount} onChange={(e) => setForm((f) => ({ ...f, fineAmount: Number(e.target.value) || 0 }))} required />
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Submitting...' : 'Report'}</button>
        </form>
      </div>
    </div>
  );
}
