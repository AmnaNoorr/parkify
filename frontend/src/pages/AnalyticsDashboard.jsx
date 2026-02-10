import { useState, useEffect } from 'react';
import { analyticsApi } from '../api/analytics';

export default function AnalyticsDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    analyticsApi
      .dashboard()
      .then((res) => { if (!cancelled && res.success) setDashboard(res.dashboard); })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!dashboard) return <div className="empty">No data</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Analytics dashboard</h1>
      </div>
      <div className="grid grid-3">
        <div className="card">
          <h3>Spaces</h3>
          <p>Total: {dashboard.totalSpaces}</p>
          <p>Occupied: {dashboard.occupied} · Available: {dashboard.available}</p>
        </div>
        <div className="card">
          <h3>Revenue</h3>
          <p>Total: ₹{dashboard.totalRevenue ?? 0}</p>
        </div>
        <div className="card">
          <h3>Violations</h3>
          <p>Total: {dashboard.totalViolations ?? 0}</p>
        </div>
      </div>
      {dashboard.topPerformingFacilities?.length > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <h3>Top performing facilities</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Facility</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.topPerformingFacilities.map((item, i) => (
                <tr key={i}>
                  <td>{item.facility?.name || '-'}</td>
                  <td>₹{item.revenue ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
