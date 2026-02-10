import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { analyticsApi } from '../api/analytics';

export default function AnalyticsFacilityPerformance() {
  const { facilityId } = useParams();
  const [period, setPeriod] = useState('30d');
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!facilityId) return;
    setError('');
    setLoading(true);
    setPerformance(null);
    try {
      const res = await analyticsApi.facilityPerformance(facilityId, { period });
      if (res.success) setPerformance(res.performance);
    } catch (err) {
      setError(err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Facility performance</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'flex-end' }}>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 120 }}>
          <label>Period</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="7d">7 days</option>
            <option value="30d">30 days</option>
            <option value="90d">90 days</option>
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={load} disabled={loading}>{loading ? 'Loading...' : 'Load'}</button>
      </div>
      {performance && (
        <div className="grid grid-2">
          <div className="card">
            <p>Total spaces: {performance.totalSpaces}</p>
            <p>Sessions: {performance.sessionsCount}</p>
            <p>Total revenue: ₹{performance.totalRevenue ?? 0}</p>
          </div>
          <div className="card">
            <p>Revenue per space: ₹{performance.revenuePerSpace ?? 0}</p>
            <p>Avg session duration: {performance.avgSessionDurationMinutes} min</p>
            <p>Occupancy rate: {(Number(performance.occupancyRate) * 100).toFixed(1)}%</p>
          </div>
        </div>
      )}
    </div>
  );
}
