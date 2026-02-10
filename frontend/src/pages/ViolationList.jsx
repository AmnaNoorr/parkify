import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canReportViolation } from '../config/roles';
import { violationsApi } from '../api/violations';

export default function ViolationList() {
  const { user } = useAuth();
  const [data, setData] = useState({ violations: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: '', type: '', limit: 20 });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = { page, limit: filters.limit };
    if (filters.status) params.status = filters.status;
    if (filters.type) params.type = filters.type;
    violationsApi
      .list(params)
      .then((res) => {
        if (!cancelled) {
          if (res.violations) setData({ violations: res.violations, total: res.total ?? res.violations.length, page: res.page ?? 1, pages: res.pages ?? 1 });
          else if (res.success && res.data) setData(res.data);
        }
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [page, filters.status, filters.type, filters.limit]);

  return (
    <div>
      <div className="page-header">
        <h1>Violations</h1>
        {canReportViolation(user?.role) && (
          <Link to="/violations/report" className="btn btn-primary">Report violation</Link>
        )}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 150 }}>
          <label>Status</label>
          <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="paid">Paid</option>
            <option value="appealed">Appealed</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 180 }}>
          <label>Type</label>
          <select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
            <option value="">All</option>
            <option value="overstay">Overstay</option>
            <option value="no_permit">No permit</option>
            <option value="disabled_misuse">Disabled misuse</option>
            <option value="no_parking">No parking</option>
            <option value="payment_evasion">Payment evasion</option>
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          <div className="card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Vehicle</th>
                  <th>Fine</th>
                  <th>Status</th>
                  <th>Reported</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.violations?.map((v) => (
                  <tr key={v._id}>
                    <td>{v.type}</td>
                    <td>{v.vehiclePlate}</td>
                    <td>₹{v.fineAmount}</td>
                    <td><span className={`badge badge-${v.status || 'pending'}`}>{v.status}</span></td>
                    <td>{v.reportedAt ? new Date(v.reportedAt).toLocaleString() : '-'}</td>
                    <td><Link to={`/violations/${v._id}`} className="btn btn-ghost btn-sm">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(!data.violations || data.violations.length === 0) && <div className="empty">No violations.</div>}
          </div>
          {data.pages > 1 && (
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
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
