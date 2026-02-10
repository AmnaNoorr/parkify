import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { zonesApi } from '../api/zones';

export default function ZoneDetail() {
  const { id } = useParams();
  const [zone, setZone] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    zonesApi.getById(id).then((res) => setZone(res.zone || res)).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!zone) return <div className="empty">Zone not found.</div>;

  return (
    <div>
      <div className="page-header">
        <h1>{zone.name}</h1>
        <Link to={`/zones/${id}/edit`} className="btn btn-primary">Edit</Link>
      </div>
      <div className="card">
        <p><strong>Type:</strong> {zone.type}</p>
        <p><strong>Tenant:</strong> {zone.tenant?.name || zone.tenant || '—'}</p>
        {zone.boundaries && <p><strong>Boundaries:</strong> (configured)</p>}
        <Link to="/zones" className="btn btn-ghost btn-sm" style={{ marginTop: '1rem' }}>Back to zones</Link>
      </div>
    </div>
  );
}
