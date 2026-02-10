import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tenantsApi } from '../api/tenants';

export default function TenantList() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = filterType ? { type: filterType } : {};
    tenantsApi.list(params)
      .then((res) => !cancelled && setTenants(res.tenants || []))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [filterType]);

  return (
    <div>
      <div className="page-header">
        <h1>Tenants</h1>
        <Link to="/tenants/new" className="btn btn-primary">Add tenant</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-group" style={{ maxWidth: 300, marginBottom: '1rem' }}>
        <label>Type</label>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">All</option>
          <option value="city_admin">City Admin</option>
          <option value="parking_operator">Parking Operator</option>
          <option value="enforcement">Enforcement</option>
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="grid grid-2">
          {tenants.map((t) => (
            <div key={t._id} className="card">
              <h3>{t.name}</h3>
              <p style={{ margin: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{t.type}</p>
              <div style={{ marginTop: '1rem' }}>
                <Link to={`/tenants/${t._id}`} className="btn btn-ghost btn-sm">View</Link>
                <Link to={`/tenants/${t._id}/edit`} className="btn btn-ghost btn-sm" style={{ marginLeft: '0.5rem' }}>Edit</Link>
              </div>
            </div>
          ))}
        </div>
      )}
      {!loading && tenants.length === 0 && <div className="empty">No tenants found.</div>}
    </div>
  );
}
