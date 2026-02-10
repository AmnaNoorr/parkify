import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canCreateOrDeleteSpaces } from '../config/roles';
import { facilitiesApi } from '../api/facilities';
import { spacesApi } from '../api/spaces';

export default function SpaceList() {
  const { facilityId } = useParams();
  const { user } = useAuth();
  const canAddDelete = canCreateOrDeleteSpaces(user?.role);
  const [facility, setFacility] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    let cancelled = false;
    facilitiesApi.getById(facilityId).then((r) => !cancelled && r.success && setFacility(r.facility)).catch(() => {});
    return () => { cancelled = true; };
  }, [facilityId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = statusFilter ? { currentStatus: statusFilter } : {};
    spacesApi
      .getByFacility(facilityId, params)
      .then((res) => { if (!cancelled && res.success) setSpaces(res.spaces || []); })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [facilityId, statusFilter]);

  const updateStatus = async (spaceId, status) => {
    try {
      await spacesApi.updateStatus(spaceId, status);
      setSpaces((prev) => prev.map((s) => (s._id === spaceId ? { ...s, currentStatus: status } : s)));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Spaces {facility ? `· ${facility.name}` : ''}</h1>
        <Link to="/facilities" className="btn btn-ghost">Back to facilities</Link>
        {canAddDelete && <Link to={`/facilities/${facilityId}/spaces/new`} className="btn btn-primary">Add space</Link>}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-group" style={{ maxWidth: 200, marginBottom: '1rem' }}>
        <label>Status</label>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All</option>
          <option value="available">Available</option>
          <option value="occupied">Occupied</option>
          <option value="reserved">Reserved</option>
          <option value="out_of_service">Out of service</option>
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Identifier</th>
                <th>Type</th>
                <th>Status</th>
                <th>Floor</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {spaces.map((s) => (
                <tr key={s._id}>
                  <td>{s.identifier}</td>
                  <td>{s.type || 'standard'}</td>
                  <td><span className={`badge badge-${(s.currentStatus || 'available').replace('-', '_')}`}>{s.currentStatus || 'available'}</span></td>
                  <td>{s.floorLevel ?? 0}</td>
                  <td>
                    <select value={s.currentStatus} onChange={(e) => updateStatus(s._id, e.target.value)} style={{ padding: '0.3rem', background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--surface2)', borderRadius: 6 }}>
                      <option value="available">available</option>
                      <option value="occupied">occupied</option>
                      <option value="reserved">reserved</option>
                      <option value="out_of_service">out_of_service</option>
                    </select>
                    <Link to={`/spaces/${s._id}`} className="btn btn-ghost btn-sm" style={{ marginLeft: '0.5rem' }}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {spaces.length === 0 && <div className="empty">No spaces.</div>}
        </div>
      )}
    </div>
  );
}
