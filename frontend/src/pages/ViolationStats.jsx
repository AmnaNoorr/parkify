import { useState, useEffect } from 'react';
import { violationsApi } from '../api/violations';

export default function ViolationStats() {
  const [stats, setStats] = useState(null);
  const [hotspots, setHotspots] = useState([]);
  const [offenders, setOffenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      violationsApi.stats({}).catch(() => null),
      violationsApi.hotspots({ startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10), endDate: new Date().toISOString().slice(0, 10) }).catch(() => []),
      violationsApi.repeatOffenders({ minViolations: 2 }).catch(() => []),
    ]).then(([s, h, o]) => {
      if (!cancelled) {
        if (s?.success) setStats(s.stats);
        if (Array.isArray(h)) setHotspots(h); else if (h?.success && h.hotspots) setHotspots(h.hotspots);
        if (Array.isArray(o)) setOffenders(o); else if (o?.success && o.offenders) setOffenders(o.offenders);
      }
    }).catch((err) => !cancelled && setError(err.message)).finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Violation stats</h1>
      </div>
      <div className="grid grid-3">
        {stats && (
          <div className="card">
            <h3>Totals</h3>
            <p>Violations: {stats.totalViolations}</p>
            <p>Fines collected: ₹{stats.totalFinesCollected ?? 0}</p>
          </div>
        )}
        <div className="card">
          <h3>Hotspots</h3>
          {hotspots.length === 0 ? <p>None</p> : (
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {hotspots.slice(0, 5).map((h, i) => (
                <li key={i}>{h.facilityName || h.facility} — {h.count} violations</li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h3>Repeat offenders</h3>
          {offenders.length === 0 ? <p>None</p> : (
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {offenders.slice(0, 5).map((o, i) => (
                <li key={i}>{o.vehiclePlate} — {o.count} violations, ₹{o.totalFines}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
