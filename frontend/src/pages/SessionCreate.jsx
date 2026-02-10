import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { sessionsApi } from '../api/sessions';

export default function SessionCreate() {
  const navigate = useNavigate();
  const [spaceId, setSpaceId] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await sessionsApi.create({ spaceId, vehiclePlate });
      navigate('/sessions');
    } catch (err) {
      setError(err.message || 'Start session failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Start parking session</h1>
        <Link to="/sessions" className="btn btn-ghost">Back</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 400 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Space ID</label>
            <input value={spaceId} onChange={(e) => setSpaceId(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Vehicle plate</label>
            <input value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} required placeholder="ABC-1234" />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Starting...' : 'Start session'}</button>
        </form>
      </div>
    </div>
  );
}
