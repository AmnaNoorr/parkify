import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canCreateOrEditFacility } from '../config/roles';
import { facilitiesApi } from '../api/facilities';

export default function FacilityList() {
  const { user } = useAuth();
  const canEdit = canCreateOrEditFacility(user?.role);
  const [data, setData] = useState({ facilities: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ type: '', limit: 20 });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = { page, limit: filters.limit };
    if (filters.type) params.type = filters.type;
    facilitiesApi
      .list(params)
      .then((res) => {
        if (!cancelled && res.success) setData(res.data);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [page, filters.type, filters.limit]);

  return (
    <div>
      <div className="page-header">
        <h1>Facilities</h1>
        {canEdit && <Link to="/facilities/new" className="btn btn-primary">Add facility</Link>}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-group" style={{ maxWidth: 300, marginBottom: '1rem' }}>
        <label>Type</label>
        <select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
          <option value="">All</option>
          <option value="street">Street</option>
          <option value="multi_story">Multi-story</option>
          <option value="underground">Underground</option>
          <option value="surface_lot">Surface lot</option>
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          <div className="grid grid-2">
            {data.facilities?.map((f) => (
              <div key={f._id} className="card">
                <h3>{f.name}</h3>
                <p style={{ margin: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {f.type} · {f.address}
                </p>
                <p style={{ margin: 0 }}>Capacity: {f.totalCapacity} · ₹{f.basePricePerHour}/hr</p>
                <div style={{ marginTop: '1rem' }}>
                  <Link to={`/facilities/${f._id}`} className="btn btn-ghost btn-sm">View</Link>
                  {canEdit && <Link to={`/facilities/${f._id}/edit`} className="btn btn-ghost btn-sm" style={{ marginLeft: '0.5rem' }}>Edit</Link>}
                  <Link to={`/facilities/${f._id}/spaces`} className="btn btn-ghost btn-sm" style={{ marginLeft: '0.5rem' }}>Spaces</Link>
                </div>
              </div>
            ))}
          </div>
          {data.facilities?.length === 0 && <div className="empty">No facilities found.</div>}
          {data.pages > 1 && (
            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
              <span>Page {page} of {data.pages}</span>
              <button type="button" className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
