import { useState } from 'react';
import { analyticsApi } from '../api/analytics';

export default function AnalyticsRevenue() {
  const [facilityId, setFacilityId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setRevenue(null);
    try {
      const params = {};
      if (facilityId) params.facilityId = facilityId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await analyticsApi.revenue(params);
      if (res.success) setRevenue(res.revenue);
    } catch (err) {
      setError(err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Revenue analytics</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 480, marginBottom: '1.5rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Facility ID (optional)</label>
            <input value={facilityId} onChange={(e) => setFacilityId(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Start date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label>End date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Loading...' : 'Load'}</button>
        </form>
      </div>
      {revenue && (
        <div className="card">
          <h3>Total revenue</h3>
          <p>₹{revenue.totalRevenue ?? 0}</p>
        </div>
      )}
    </div>
  );
}
