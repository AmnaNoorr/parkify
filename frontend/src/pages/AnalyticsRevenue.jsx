import { useState, useEffect } from 'react';
import { analyticsApi } from '../api/analytics';
import { facilitiesApi } from '../api/facilities';

export default function AnalyticsRevenue() {
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    facilitiesApi.list({ limit: 100 }).then((res) => {
      if (res.success && res.data?.facilities) setFacilities(res.data.facilities);
    }).catch(() => {});
  }, []);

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
            <label>Facility (optional)</label>
            <select value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
              <option value="">All facilities</option>
              {facilities.map((f) => <option key={f._id} value={f._id}>{f.name} — {f.address || f.type}</option>)}
            </select>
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
