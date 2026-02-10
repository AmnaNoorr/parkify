import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { spacesApi } from '../api/spaces';

export default function SpaceForm() {
  const { facilityId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: '', type: 'standard', floorLevel: 0, currentStatus: 'available' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await spacesApi.create({ facilityId, ...form });
      navigate(`/facilities/${facilityId}/spaces`);
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>New space</h1>
        <Link to={`/facilities/${facilityId}/spaces`} className="btn btn-ghost">Cancel</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 400 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Identifier</label>
            <input value={form.identifier} onChange={(e) => setForm((f) => ({ ...f, identifier: e.target.value }))} required placeholder="P-1" />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="standard">standard</option>
              <option value="ev_charging">ev_charging</option>
              <option value="disabled">disabled</option>
              <option value="covered">covered</option>
            </select>
          </div>
          <div className="form-group">
            <label>Floor level</label>
            <input type="number" value={form.floorLevel} onChange={(e) => setForm((f) => ({ ...f, floorLevel: Number(e.target.value) || 0 }))} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
        </form>
      </div>
    </div>
  );
}
