import { useState, useEffect } from 'react';
import { analyticsApi } from '../api/analytics';
import { facilitiesApi } from '../api/facilities';

export default function AnalyticsOccupancy() {
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [analytics, setAnalytics] = useState(null);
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
    setAnalytics(null);
    try {
      const res = await analyticsApi.occupancy({ facilityId, startDate, endDate });
      if (res.success) setAnalytics(res.analytics);
    } catch (err) {
      setError(err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Occupancy analytics</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 480, marginBottom: '1.5rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Facility</label>
            <select value={facilityId} onChange={(e) => setFacilityId(e.target.value)} required>
              <option value="">-- Select facility --</option>
              {facilities.map((f) => <option key={f._id} value={f._id}>{f.name} — {f.address || f.type}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Start date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>End date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Loading...' : 'Load'}</button>
        </form>
      </div>
      {analytics && (
        <div className="card">
          <h3>Occupancy rate</h3>
          <p>{(Number(analytics.occupancyRate) * 100).toFixed(1)}%</p>
          {analytics.peakHours?.length > 0 && (
            <p>Peak hours: {analytics.peakHours.map((h) => h.hour).join(', ')}</p>
          )}
        </div>
      )}
    </div>
  );
}
