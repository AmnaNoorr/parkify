import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { tenantsApi } from '../api/tenants';

const TENANT_TYPES = ['city_admin', 'parking_operator', 'enforcement'];

export default function TenantForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const [form, setForm] = useState({ name: '', type: 'parking_operator', settings: {} });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    tenantsApi.getById(id).then((res) => {
      const t = res.tenant || res;
      setForm({ name: t.name || '', type: t.type || 'parking_operator', settings: t.settings || {} });
    }).catch((err) => setError(err.message));
  }, [id, isEdit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    (isEdit ? tenantsApi.update(id, form) : tenantsApi.create(form))
      .then(() => navigate('/tenants'))
      .catch((err) => { setError(err.message); setLoading(false); });
  };

  return (
    <div>
      <div className="page-header">
        <h1>{isEdit ? 'Edit tenant' : 'New tenant'}</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 480 }}>
        <div className="form-group">
          <label>Name *</label>
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Type *</label>
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            {TENANT_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>{isEdit ? 'Save' : 'Create'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/tenants')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
