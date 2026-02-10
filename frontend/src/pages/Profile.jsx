import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { facilitiesApi } from '../api/facilities';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [vehiclePlates, setVehiclePlates] = useState((user?.vehiclePlates || []).join(', '));
  const [favoriteIds, setFavoriteIds] = useState(user?.favoriteFacilityIds || []);
  const [newFavoriteId, setNewFavoriteId] = useState('');
  const [favoriteNames, setFavoriteNames] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setVehiclePlates(Array.isArray(user.vehiclePlates) ? user.vehiclePlates.join(', ') : '');
      setFavoriteIds(Array.isArray(user.favoriteFacilityIds) ? [...user.favoriteFacilityIds] : []);
    }
  }, [user]);

  useEffect(() => {
    favoriteIds.forEach((id) => {
      if (id && !favoriteNames[id]) {
        facilitiesApi.getById(id).then((r) => r.facility?.name && setFavoriteNames((prev) => ({ ...prev, [id]: r.facility.name }))).catch(() => {});
      }
    });
  }, [favoriteIds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const body = { name };
      if (user?.role === 'driver') {
        body.vehiclePlates = vehiclePlates.split(',').map((p) => p.trim()).filter(Boolean);
        body.favoriteFacilityIds = favoriteIds.filter(Boolean);
      }
      const res = await authApi.updateProfile(body);
      if (res.success && res.user) updateUser(res.user);
      setMessage('Profile updated.');
    } catch (err) {
      setError(err.message || 'Update failed');
    }
  };

  const addFavorite = () => {
    const id = newFavoriteId.trim();
    if (!id || favoriteIds.includes(id)) return;
    setFavoriteIds((prev) => [...prev, id]);
    setNewFavoriteId('');
  };

  const removeFavorite = (id) => {
    setFavoriteIds((prev) => prev.filter((x) => x !== id));
  };

  return (
    <div>
      <div className="page-header">
        <h1>Profile</h1>
      </div>
      <div className="card" style={{ maxWidth: 480 }}>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <p><strong>Email:</strong> {user?.email}</p>
        <p><strong>Role:</strong> {user?.role}</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          {user?.role === 'driver' && (
            <div className="form-group">
              <label>Vehicle plates (comma-separated)</label>
              <input value={vehiclePlates} onChange={(e) => setVehiclePlates(e.target.value)} placeholder="ABC-1234, XYZ-5678" />
            </div>
          )}
          {user?.role === 'driver' && (
            <div className="form-group">
              <label>Saved facilities (favorites)</label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input value={newFavoriteId} onChange={(e) => setNewFavoriteId(e.target.value)} placeholder="Facility ID from Search/Map" style={{ flex: 1 }} />
                <button type="button" className="btn btn-ghost" onClick={addFavorite}>Add</button>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Add from <Link to="/search">Search</Link> or <Link to="/map">Map</Link> (use facility ID).</p>
              {favoriteIds.length > 0 && (
                <ul style={{ listStyle: 'none', padding: 0, marginTop: '0.5rem' }}>
                  {favoriteIds.map((id) => (
                    <li key={id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span>{favoriteNames[id] || id}</span>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeFavorite(id)}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <button type="submit" className="btn btn-primary">Save</button>
        </form>
      </div>
    </div>
  );
}
