import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { tenantsApi } from '../api/tenants';

export default function TenantDetail() {
  const { id } = useParams();
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    tenantsApi.getById(id).then((res) => setTenant(res.tenant || res)).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!tenant) return <div className="empty">Tenant not found.</div>;

  return (
    <div>
      <div className="page-header">
        <h1>{tenant.name}</h1>
        <Link to={`/tenants/${id}/edit`} className="btn btn-primary">Edit</Link>
      </div>
      <div className="card">
        <p><strong>Type:</strong> {tenant.type}</p>
        <Link to="/tenants" className="btn btn-ghost btn-sm" style={{ marginTop: '1rem' }}>Back to tenants</Link>
      </div>
    </div>
  );
}
