import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canUpdateViolationStatus, ROLES } from '../config/roles';
import { violationsApi } from '../api/violations';

export default function ViolationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [violation, setViolation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [appealReason, setAppealReason] = useState('');

  useEffect(() => {
    let cancelled = false;
    violationsApi
      .getById(id)
      .then((res) => { if (!cancelled && res.success) setViolation(res.violation); })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [id]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!status) return;
    try {
      await violationsApi.updateStatus(id, status, notes);
      setViolation((v) => (v ? { ...v, status } : null));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAppeal = async (e) => {
    e.preventDefault();
    try {
      await violationsApi.appeal(id, appealReason);
      setViolation((v) => (v ? { ...v, status: 'appealed' } : null));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error && !violation) return <div className="alert alert-error">{error}</div>;
  if (!violation) return null;

  return (
    <div>
      <div className="page-header">
        <h1>Violation #{violation._id?.slice(-6)}</h1>
        <Link to="/violations" className="btn btn-ghost">Back to list</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="grid grid-2">
        <div className="card">
          <h3>Details</h3>
          <p><strong>Type:</strong> {violation.type}</p>
          <p><strong>Vehicle:</strong> {violation.vehiclePlate}</p>
          <p><strong>Fine:</strong> ₹{violation.fineAmount}</p>
          <p><strong>Status:</strong> <span className={`badge badge-${violation.status}`}>{violation.status}</span></p>
          <p><strong>Reported:</strong> {violation.reportedAt ? new Date(violation.reportedAt).toLocaleString() : '-'}</p>
          {violation.notes && <p><strong>Notes:</strong> {violation.notes}</p>}
        </div>
        <div className="card">
          {canUpdateViolationStatus(user?.role) && (
            <>
              <h3>Update status</h3>
              <form onSubmit={handleUpdateStatus}>
                <div className="form-group">
                  <label>Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">Select</option>
                    <option value="pending">pending</option>
                    <option value="verified">verified</option>
                    <option value="paid">paid</option>
                    <option value="appealed">appealed</option>
                    <option value="rejected">rejected</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <input value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Update</button>
              </form>
            </>
          )}
          {['pending', 'verified'].includes(violation.status) && user?.role === ROLES.DRIVER && (
            <>
              <h3 style={{ marginTop: '1rem' }}>Appeal</h3>
              <form onSubmit={handleAppeal}>
                <div className="form-group">
                  <label>Reason</label>
                  <textarea value={appealReason} onChange={(e) => setAppealReason(e.target.value)} rows={3} />
                </div>
                <button type="submit" className="btn btn-ghost btn-sm">File appeal</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
