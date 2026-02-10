import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { zonesApi } from '../api/zones';
import { tenantsApi } from '../api/tenants';

export default function ZoneList() {
  const [zones, setZones] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterTenant, setFilterTenant] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      zonesApi.list(filterTenant ? { tenantId: filterTenant } : {}),
      tenantsApi.list(),
    ])
      .then(([zRes, tRes]) => {
        if (!cancelled) {
          setZones(zRes.zones || []);
          setTenants(tRes.tenants || []);
        }
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [filterTenant]);

  return (
    <div>
      <div className="page-header">
        <h1>Zones</h1>
        <Link to="/zones/new" className="btn btn-primary">Add zone</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-group" style={{ maxWidth: 300, marginBottom: '1rem' }}>
        <label>Tenant</label>
        <select value={filterTenant} onChange={(e) => setFilterTenant(e.target.value)}>
          <option value="">All</option>
          {tenants.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="grid grid-2">
          {zones.map((z) => (
            <div key={z._id} className="card">
              <h3>{z.name}</h3>
              <p style={{ margin: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {z.type} {z.tenant?.name && `· ${z.tenant.name}`}
              </p>
              <div style={{ marginTop: '1rem' }}>
                <Link to={`/zones/${z._id}`} className="btn btn-ghost btn-sm">View</Link>
                <Link to={`/zones/${z._id}/edit`} className="btn btn-ghost btn-sm" style={{ marginLeft: '0.5rem' }}>Edit</Link>
              </div>
            </div>
          ))}
        </div>
      )}
      {!loading && zones.length === 0 && <div className="empty">No zones found.</div>}
    </div>
  );
}
