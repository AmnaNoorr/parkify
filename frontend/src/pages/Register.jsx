import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: 'driver', label: 'Driver' },
  { value: 'facility_manager', label: 'Facility Manager' },
  { value: 'attendant', label: 'Attendant' },
  { value: 'enforcement_officer', label: 'Enforcement Officer' },
  { value: 'enforcement_supervisor', label: 'Enforcement Supervisor' },
  { value: 'city_planner', label: 'City Planner' },
];

const TENANT_REQUIRED = new Set([
  'facility_manager',
  'attendant',
  'enforcement_officer',
  'enforcement_supervisor',
]);

export default function Register() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    name: '',
    role: 'driver',
    tenantId: '',
    vehiclePlates: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'role') {
      setForm((f) => ({
        ...f,
        role: value,
        tenantId: TENANT_REQUIRED.has(value) ? f.tenantId : '',
        vehiclePlates: value === 'driver' ? f.vehiclePlates : '',
      }));
      return;
    }
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (TENANT_REQUIRED.has(form.role) && !form.tenantId.trim()) {
        setError('Tenant ID is required for this role');
        setSubmitting(false);
        return;
      }
      const body = { email: form.email, password: form.password, name: form.name, role: form.role };
      if (form.tenantId) body.tenantId = form.tenantId.trim();
      if (form.role === 'driver' && form.vehiclePlates.trim()) {
        body.vehiclePlates = form.vehiclePlates.split(',').map((p) => p.trim()).filter(Boolean);
      }
      await register(body);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-panel">
          <div className="auth-brand">Smart City Parking</div>
          <h1>Create your account</h1>
          <p>Choose your role to see the right fields. You can update details later in your profile.</p>
          <div className="auth-panel-actions">
            <Link to="/landing" className="btn btn-ghost btn-sm">Back to landing</Link>
            <Link to="/explore" className="btn btn-ghost btn-sm">Explore map</Link>
          </div>
        </div>
        <div className="auth-card">
          <h2>Register</h2>
          <p className="auth-subtitle">Create a new account in minutes.</p>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Name</label>
              <input name="name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select name="role" value={form.role} onChange={handleChange}>
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            {TENANT_REQUIRED.has(form.role) && (
              <div className="form-group">
                <label>Tenant ID</label>
                <input
                  name="tenantId"
                  value={form.tenantId}
                  onChange={handleChange}
                  placeholder="Tenant ObjectId from your organization"
                  required
                />
              </div>
            )}
            {form.role === 'driver' && (
              <div className="form-group">
                <label>Vehicle plate(s)</label>
                <input
                  name="vehiclePlates"
                  value={form.vehiclePlates}
                  onChange={handleChange}
                  placeholder="e.g. ABC-123, XYZ-456"
                />
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={submitting}>
              {submitting ? 'Creating account...' : 'Register'}
            </button>
          </form>
          <p className="auth-footnote">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
