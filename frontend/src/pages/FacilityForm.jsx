import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { facilitiesApi } from '../api/facilities';

const TYPES = ['street', 'multi_story', 'underground', 'surface_lot'];

export default function FacilityForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    tenant: '',
    zone: '',
    name: '',
    type: 'surface_lot',
    address: '',
    totalCapacity: 50,
    basePricePerHour: 50,
    location: { coordinates: [73.05, 33.68] },
  });

  useEffect(() => {
    if (!id) return;
    facilitiesApi
      .getById(id)
      .then((res) => {
        if (res.success && res.facility) {
          const f = res.facility;
          setForm({
            tenant: f.tenant?._id || f.tenant || '',
            zone: f.zone?._id || f.zone || '',
            name: f.name || '',
            type: f.type || 'surface_lot',
            address: f.address || '',
            totalCapacity: f.totalCapacity ?? 50,
            basePricePerHour: f.basePricePerHour ?? 50,
            location: f.location?.coordinates ? { coordinates: f.location.coordinates } : { coordinates: [73.05, 33.68] },
          });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const num = ['totalCapacity', 'basePricePerHour'].includes(name) ? Number(value) : value;
    setForm((f) => ({ ...f, [name]: num }));
  };

  const handleCoordChange = (idx, value) => {
    const coords = [...(form.location?.coordinates || [73.05, 33.68])];
    coords[idx] = parseFloat(value) || 0;
    setForm((f) => ({ ...f, location: { coordinates: coords } }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await facilitiesApi.update(id, form);
        navigate(`/facilities/${id}`);
      } else {
        const res = await facilitiesApi.create(form);
        navigate(`/facilities/${res.facility?._id || '/facilities'}`);
      }
    } catch (err) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>{isEdit ? 'Edit facility' : 'New facility'}</h1>
        <Link to={isEdit ? `/facilities/${id}` : '/facilities'} className="btn btn-ghost">Cancel</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ maxWidth: 560 }}>
        <form onSubmit={handleSubmit}>
          {!isEdit && (
            <>
              <div className="form-group">
                <label>Tenant ID</label>
                <input name="tenant" value={form.tenant} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Zone ID</label>
                <input name="zone" value={form.zone} onChange={handleChange} required />
              </div>
            </>
          )}
          <div className="form-group">
            <label>Name</label>
            <input name="name" value={form.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select name="type" value={form.type} onChange={handleChange}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Address</label>
            <input name="address" value={form.address} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Total capacity</label>
            <input name="totalCapacity" type="number" min={1} value={form.totalCapacity} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Base price per hour (₹)</label>
            <input name="basePricePerHour" type="number" min={0} step={0.01} value={form.basePricePerHour} onChange={handleChange} />
          </div>
          {!isEdit && (
            <div className="form-group">
              <label>Location (lng, lat)</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="number" step="any" placeholder="Longitude" value={form.location?.coordinates?.[0] ?? ''} onChange={(e) => handleCoordChange(0, e.target.value)} />
                <input type="number" step="any" placeholder="Latitude" value={form.location?.coordinates?.[1] ?? ''} onChange={(e) => handleCoordChange(1, e.target.value)} />
              </div>
            </div>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </form>
      </div>
    </div>
  );
}
