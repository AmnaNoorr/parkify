import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [vehiclePlates, setVehiclePlates] = useState((user?.vehiclePlates || []).join(', '));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setVehiclePlates(Array.isArray(user.vehiclePlates) ? user.vehiclePlates.join(', ') : '');
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const body = { name };
      if (user?.role === 'driver') body.vehiclePlates = vehiclePlates.split(',').map((p) => p.trim()).filter(Boolean);
      const res = await authApi.updateProfile(body);
      if (res.success && res.user) updateUser(res.user);
      setMessage('Profile updated.');
    } catch (err) {
      setError(err.message || 'Update failed');
    }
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
          <button type="submit" className="btn btn-primary">Save</button>
        </form>
      </div>
    </div>
  );
}
