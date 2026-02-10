import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canDeleteFacility, canCreateOrEditFacility } from '../config/roles';
import { facilitiesApi } from '../api/facilities';

export default function FacilityDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [facility, setFacility] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    facilitiesApi
      .getById(id)
      .then((res) => { if (!cancelled && res.success) setFacility(res.facility); })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    facilitiesApi
      .getStats(id)
      .then((res) => res.success && setStats(res.stats))
      .catch(() => {});
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this facility?')) return;
    try {
      await facilitiesApi.delete(id);
      navigate('/facilities');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error || !facility) return <div className="alert alert-error">{error || 'Not found'}</div>;

  return (
    <div>
      <div className="page-header">
        <h1>{facility.name}</h1>
        <div>
          {canCreateOrEditFacility(user?.role) && <Link to={`/facilities/${id}/edit`} className="btn btn-ghost">Edit</Link>}
          <Link to={`/facilities/${id}/spaces`} className="btn btn-primary" style={{ marginLeft: '0.5rem' }}>Spaces</Link>
          {canDeleteFacility(user?.role) && (
            <button type="button" className="btn btn-danger btn-sm" style={{ marginLeft: '0.5rem' }} onClick={handleDelete}>Delete</button>
          )}
        </div>
      </div>
      <div className="grid grid-2">
        <div className="card">
          <h3>Details</h3>
          <p><strong>Type:</strong> {facility.type}</p>
          <p><strong>Address:</strong> {facility.address}</p>
          <p><strong>Capacity:</strong> {facility.totalCapacity}</p>
          <p><strong>Base price:</strong> ₹{facility.basePricePerHour}/hr</p>
          {facility.amenities?.length > 0 && <p><strong>Amenities:</strong> {facility.amenities.join(', ')}</p>}
        </div>
        {stats && (
          <div className="card">
            <h3>Stats</h3>
            <p>Total spaces: {stats.totalSpaces}</p>
            <p>Available: {stats.available} · Occupied: {stats.occupied} · Reserved: {stats.reserved}</p>
            <p>Total revenue: ₹{stats.totalRevenue ?? 0}</p>
          </div>
        )}
      </div>
    </div>
  );
}
