import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { zonesApi } from '../api/zones';
import { tenantsApi } from '../api/tenants';

const ZONE_TYPES = ['residential', 'commercial', 'hospital', 'event'];

export default function ZoneForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const [tenants, setTenants] = useState([]);
  const [form, setForm] = useState({ tenant: '', name: '', type: 'commercial', boundaries: null, residentPermitRules: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    tenantsApi.list().then((res) => setTenants(res.tenants || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    zonesApi.getById(id).then((res) => {
      const z = res.zone || res;
      setForm({
        tenant: z.tenant?._id || z.tenant || '',
        name: z.name || '',
        type: z.type || 'commercial',
        boundaries: z.boundaries,
        residentPermitRules: z.residentPermitRules,
      });
    }).catch((err) => setError(err.message));
  }, [id, isEdit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const body = { tenant: form.tenant, name: form.name, type: form.type };
    if (form.boundaries) body.boundaries = form.boundaries;
    if (form.residentPermitRules) body.residentPermitRules = form.residentPermitRules;
    (isEdit ? zonesApi.update(id, body) : zonesApi.create(body))
      .then(() => navigate('/zones'))
      .catch((err) => { setError(err.message); setLoading(false); });
  };

  return (
    <div>
      <div className="page-header">
        <h1>{isEdit ? 'Edit zone' : 'New zone'}</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 480 }}>
        <div className="form-group">
          <label>Tenant *</label>
          <select value={form.tenant} onChange={(e) => setForm((f) => ({ ...f, tenant: e.target.value }))} required>
            <option value="">Select tenant</option>
            {tenants.map((t) => (
              <option key={t._id} value={t._id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Name *</label>
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Type *</label>
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            {ZONE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>{isEdit ? 'Save' : 'Create'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/zones')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
