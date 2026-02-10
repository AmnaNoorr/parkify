import { useState, useEffect, useCallback } from 'react';
import { mlApi } from '../api/ml';

/* ═══════════════════════════════════════════════════════════════
   MULTI-OBJECTIVE PARKING RECOMMENDATION ENGINE
   ═══════════════════════════════════════════════════════════════ */

const PARKING_OPTIONS = [
  { id:'p1',  name:'City Center Garage',   lat:28.6139,lng:77.2090,type:'garage',  totalSpaces:450,availableSpaces:42,hourlyRate:60,rating:4.5,security:'cctv+guard',ev:true,covered:true,disability:true,distanceToCenter:100 },
  { id:'p2',  name:'Metro Station Lot',    lat:28.6280,lng:77.2190,type:'surface', totalSpaces:300,availableSpaces:85,hourlyRate:30,rating:4.0,security:'cctv',ev:false,covered:false,disability:true,distanceToCenter:1400 },
  { id:'p3',  name:'Mall Underground',     lat:28.6100,lng:77.2300,type:'underground',totalSpaces:600,availableSpaces:120,hourlyRate:80,rating:4.7,security:'cctv+guard+patrol',ev:true,covered:true,disability:true,distanceToCenter:1800 },
  { id:'p4',  name:'Street Parking Zone A',lat:28.6150,lng:77.2050,type:'street',  totalSpaces:80,availableSpaces:12,hourlyRate:20,rating:3.2,security:'none',ev:false,covered:false,disability:false,distanceToCenter:200 },
  { id:'p5',  name:'Hospital Lot',         lat:28.6200,lng:77.2150,type:'surface', totalSpaces:200,availableSpaces:65,hourlyRate:40,rating:4.1,security:'cctv+guard',ev:false,covered:true,disability:true,distanceToCenter:900 },
  { id:'p6',  name:'Tech Park Complex',    lat:28.6300,lng:77.2250,type:'garage',  totalSpaces:500,availableSpaces:180,hourlyRate:50,rating:4.3,security:'cctv+guard',ev:true,covered:true,disability:true,distanceToCenter:2100 },
  { id:'p7',  name:'Stadium Parking',      lat:28.6050,lng:77.1950,type:'surface', totalSpaces:800,availableSpaces:350,hourlyRate:35,rating:3.8,security:'guard',ev:false,covered:false,disability:true,distanceToCenter:2800 },
  { id:'p8',  name:'Airport Express Lot',  lat:28.5900,lng:77.2000,type:'garage',  totalSpaces:1000,availableSpaces:420,hourlyRate:70,rating:4.6,security:'cctv+guard+patrol',ev:true,covered:true,disability:true,distanceToCenter:3500 },
  { id:'p9',  name:'Old Town Square',      lat:28.6180,lng:77.2120,type:'street',  totalSpaces:50,availableSpaces:8,hourlyRate:25,rating:3.5,security:'none',ev:false,covered:false,disability:false,distanceToCenter:400 },
  { id:'p10', name:'University Campus',    lat:28.6250,lng:77.2080,type:'surface', totalSpaces:250,availableSpaces:90,hourlyRate:20,rating:4.0,security:'guard',ev:false,covered:false,disability:true,distanceToCenter:1600 },
  { id:'p11', name:'Business District P1', lat:28.6170,lng:77.2200,type:'garage',  totalSpaces:350,availableSpaces:55,hourlyRate:75,rating:4.4,security:'cctv+guard',ev:true,covered:true,disability:true,distanceToCenter:700 },
  { id:'p12', name:'Park & Ride North',    lat:28.6350,lng:77.2300,type:'surface', totalSpaces:400,availableSpaces:200,hourlyRate:15,rating:3.9,security:'cctv',ev:false,covered:false,disability:true,distanceToCenter:3200 },
  { id:'p13', name:'Convention Center',    lat:28.6120,lng:77.2180,type:'underground',totalSpaces:550,availableSpaces:95,hourlyRate:65,rating:4.5,security:'cctv+guard+patrol',ev:true,covered:true,disability:true,distanceToCenter:1100 },
  { id:'p14', name:'Residential Block C',  lat:28.6220,lng:77.2050,type:'surface', totalSpaces:100,availableSpaces:45,hourlyRate:15,rating:3.6,security:'none',ev:false,covered:false,disability:false,distanceToCenter:1900 },
  { id:'p15', name:'Smart Lot Alpha',      lat:28.6190,lng:77.2140,type:'garage',  totalSpaces:300,availableSpaces:70,hourlyRate:55,rating:4.8,security:'cctv+guard+AI',ev:true,covered:true,disability:true,distanceToCenter:500 },
];

const DESTINATION_PROFILES = {
  office:      { walkWeight:0.35, costWeight:0.15, availWeight:0.25, ratingWeight:0.25, maxWalk:800 },
  shopping:    { walkWeight:0.30, costWeight:0.25, availWeight:0.20, ratingWeight:0.25, maxWalk:500 },
  hospital:    { walkWeight:0.45, costWeight:0.10, availWeight:0.30, ratingWeight:0.15, maxWalk:300 },
  entertainment:{ walkWeight:0.20, costWeight:0.30, availWeight:0.25, ratingWeight:0.25, maxWalk:1000 },
  airport:     { walkWeight:0.20, costWeight:0.15, availWeight:0.35, ratingWeight:0.30, maxWalk:600 },
  restaurant:  { walkWeight:0.35, costWeight:0.20, availWeight:0.25, ratingWeight:0.20, maxWalk:400 },
};

const TRIP_PURPOSES = {
  short_errand: { durationHrs:1, costSensitivity:0.9, timeSensitivity:0.3 },
  half_day:     { durationHrs:4, costSensitivity:0.6, timeSensitivity:0.5 },
  full_day:     { durationHrs:8, costSensitivity:0.7, timeSensitivity:0.6 },
  overnight:    { durationHrs:12,costSensitivity:0.8, timeSensitivity:0.4 },
  weekly:       { durationHrs:48,costSensitivity:0.95,timeSensitivity:0.2 },
};

const DEG2RAD = Math.PI / 180;
function haversineKm(lat1,lon1,lat2,lon2) {
  const dLat=(lat2-lat1)*DEG2RAD, dLon=(lon2-lon1)*DEG2RAD;
  const a=Math.sin(dLat/2)**2+Math.cos(lat1*DEG2RAD)*Math.cos(lat2*DEG2RAD)*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

function scoreParking(option, userLat, userLng, destProfile, tripPurpose, userProfile) {
  const distKm = haversineKm(userLat, userLng, option.lat, option.lng);
  const distM = distKm * 1000;
  const wt = destProfile || DESTINATION_PROFILES.office;
  const trip = tripPurpose || TRIP_PURPOSES.half_day;

  const walkScore = Math.max(0, 1 - distM / (wt.maxWalk * 2));
  const maxRate = Math.max(...PARKING_OPTIONS.map(p => p.hourlyRate));
  const costScore = 1 - (option.hourlyRate / maxRate) * trip.costSensitivity;
  const availScore = option.availableSpaces / option.totalSpaces;
  const ratingScore = (option.rating - 3) / 2;
  const securityBonus = option.security.includes('guard') ? 0.08 : 0;
  const evBonus = (userProfile.prefersEV && option.ev) ? 0.1 : 0;
  const coveredBonus = (userProfile.prefersCovered && option.covered) ? 0.07 : 0;
  const accessBonus = (userProfile.needsDisability && option.disability) ? 0.15 : 0;

  const raw = walkScore * wt.walkWeight + costScore * wt.costWeight + availScore * wt.availWeight + ratingScore * wt.ratingWeight + securityBonus + evBonus + coveredBonus + accessBonus;
  return { raw: Math.min(1, Math.max(0, raw)), walkScore, costScore, availScore, ratingScore, distM: Math.round(distM) };
}

/* ═══════════════════════════
   REACT COMPONENT
   ═══════════════════════════ */

export default function ParkingRecommendation() {
  const [destination, setDestination] = useState('office');
  const [tripPurpose, setTripPurpose] = useState('half_day');
  const [userProfile, setUserProfile] = useState({ prefersEV: false, prefersCovered: false, needsDisability: false, pricePreference: 'balanced' });
  const [userLat] = useState(28.6139);
  const [userLng] = useState(77.2090);
  const [results, setResults] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('top3');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const computeRecommendations = useCallback(() => {
    setLoading(true);
    // Try API first then fall back to local scoring
    mlApi.getRecommendations({
      lat: userLat, lng: userLng,
      destinationType: destination,
      tripPurpose,
      preferences: userProfile,
    }).then(res => {
      if (res.success && res.recommendations) {
        const mapped = res.recommendations.map(r => ({
          ...r, parking: PARKING_OPTIONS.find(p => p.id === r.parkingId) || r
        }));
        setResults(mapped);
        setLoading(false);
      } else throw new Error('fallback');
    }).catch(() => {
      const profile = DESTINATION_PROFILES[destination];
      const trip = TRIP_PURPOSES[tripPurpose];
      const scored = PARKING_OPTIONS.map(option => {
        const scores = scoreParking(option, userLat, userLng, profile, trip, userProfile);
        const totalCost = option.hourlyRate * trip.durationHrs;
        return { ...option, ...scores, totalCost, score: Math.round(scores.raw * 100) };
      }).sort((a, b) => b.score - a.score);
      setResults(scored);
      setLoading(false);
    });
  }, [destination, tripPurpose, userProfile, userLat, userLng]);

  useEffect(() => { computeRecommendations(); }, [computeRecommendations]);

  const handleSelect = (id) => {
    setSelectedId(id);
    const selected = results.find(r => (r.id || r.parkingId) === id);
    if (selected) {
      setHistory(prev => [{ ...selected, selectedAt: new Date().toLocaleString() }, ...prev.slice(0, 9)]);
      mlApi.recordSelection({ parkingId: id, destinationType: destination, tripPurpose }).catch(() => {});
    }
  };

  const top3 = results.slice(0, 3);
  const getTypeIcon = (t) => ({ garage: '🏢', surface: '🅿️', underground: '🔽', street: '🛣️' }[t] || '📍');
  const getPriceColor = (r) => r <= 25 ? '#4ade80' : r <= 50 ? '#facc15' : r <= 70 ? '#fb923c' : '#f87171';

  return (
    <div>
      <div className="page-header"><h1>Parking Recommendation Engine</h1></div>
      <p style={{ color: '#6c757d', marginBottom: '1rem', fontSize: '0.88rem' }}>
        Multi-objective optimization with personalization &amp; contextual awareness
      </p>

      {/* ─── CONFIGURATION PANEL ─── */}
      <div className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 4, fontSize: '0.85rem' }}>Destination Type</label>
            <select value={destination} onChange={e => setDestination(e.target.value)} style={selectStyle}>
              {Object.keys(DESTINATION_PROFILES).map(k => <option key={k} value={k}>{k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 4, fontSize: '0.85rem' }}>Trip Purpose</label>
            <select value={tripPurpose} onChange={e => setTripPurpose(e.target.value)} style={selectStyle}>
              {Object.entries(TRIP_PURPOSES).map(([k, v]) => <option key={k} value={k}>{k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} ({v.durationHrs}h)</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 4, fontSize: '0.85rem' }}>Preferences</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[['prefersEV', '⚡ EV Charging'], ['prefersCovered', '🏠 Covered'], ['needsDisability', '♿ Accessible']].map(([key, label]) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', cursor: 'pointer', padding: '4px 8px', borderRadius: 6, background: userProfile[key] ? '#dbeafe' : '#f1f5f9' }}>
                  <input type="checkbox" checked={userProfile[key]} onChange={e => setUserProfile(p => ({ ...p, [key]: e.target.checked }))} />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 12, padding: '10px 14px', background: '#f8f9fa', borderRadius: 8, fontSize: '0.82rem', color: '#6c757d' }}>
          <strong>Weights for "{destination}":</strong> Walking {(DESTINATION_PROFILES[destination].walkWeight * 100).toFixed(0)}% | Cost {(DESTINATION_PROFILES[destination].costWeight * 100).toFixed(0)}% | Availability {(DESTINATION_PROFILES[destination].availWeight * 100).toFixed(0)}% | Rating {(DESTINATION_PROFILES[destination].ratingWeight * 100).toFixed(0)}% | Max walk: {DESTINATION_PROFILES[destination].maxWalk}m
        </div>
      </div>

      {/* ─── TABS ─── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: '1rem' }}>
        {[['top3', '🏆 Top 3'], ['all', '📋 All Options'], ['compare', '⚖️ Compare'], ['history', '📜 History']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`btn ${tab === k ? 'btn-primary' : 'btn-ghost'}`} style={{ fontSize: '0.85rem' }}>{l}</button>
        ))}
      </div>

      {loading && <div className="loading">Computing optimal recommendations...</div>}

      {/* ─── TOP 3 ─── */}
      {!loading && tab === 'top3' && (
        <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {top3.map((r, i) => {
            const id = r.id || r.parkingId;
            const isSelected = selectedId === id;
            return (
              <div key={id} className="dashboard-card" onClick={() => handleSelect(id)} style={{ cursor: 'pointer', border: isSelected ? '2px solid #3b82f6' : '2px solid transparent', position: 'relative' }}>
                <div style={{ position: 'absolute', top: 8, left: 8, background: ['#fbbf24', '#94a3b8', '#cd7c32'][i], color: '#fff', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem' }}>
                  {i + 1}
                </div>
                <h3 style={{ marginTop: 12 }}>{getTypeIcon(r.type)} {r.name}</h3>
                <div style={{ fontSize: '2.5rem', fontWeight: 700, color: r.score >= 75 ? '#4ade80' : r.score >= 50 ? '#facc15' : '#f87171', margin: '0.5rem 0' }}>{r.score}</div>
                <p style={{ color: '#6c757d', fontSize: '0.82rem', marginBottom: 6 }}>Match Score</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: '0.8rem', textAlign: 'left' }}>
                  <span>📍 {r.distM}m away</span>
                  <span>💰 ₹{r.hourlyRate}/hr</span>
                  <span>🅿️ {r.availableSpaces} available</span>
                  <span>⭐ {r.rating}</span>
                  {r.ev && <span>⚡ EV Charging</span>}
                  {r.covered && <span>🏠 Covered</span>}
                  {r.disability && <span>♿ Accessible</span>}
                  <span style={{ color: getPriceColor(r.hourlyRate) }}>Est: ₹{r.totalCost || (r.hourlyRate * TRIP_PURPOSES[tripPurpose].durationHrs)}</span>
                </div>
                {r.security && r.security !== 'none' && <div style={{ fontSize: '0.75rem', marginTop: 6, color: '#6c757d' }}>🔒 {r.security}</div>}
                {isSelected && <div style={{ marginTop: 8, background: '#dbeafe', color: '#1e40af', padding: '4px 8px', borderRadius: 6, fontSize: '0.8rem', textAlign: 'center', fontWeight: 600 }}>✓ Selected</div>}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── ALL OPTIONS ─── */}
      {!loading && tab === 'all' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', fontSize: '0.82rem' }}>
            <thead>
              <tr><th>#</th><th>Name</th><th>Type</th><th>Score</th><th>Distance</th><th>Rate</th><th>Available</th><th>Rating</th><th>Features</th><th>Security</th><th>Action</th></tr>
            </thead>
            <tbody>
              {results.map((r, i) => {
                const id = r.id || r.parkingId;
                return (
                  <tr key={id} style={selectedId === id ? { background: '#eff6ff' } : {}}>
                    <td style={{ fontWeight: 700 }}>{i + 1}</td>
                    <td>{getTypeIcon(r.type)} {r.name}</td>
                    <td>{r.type}</td>
                    <td><span style={{ fontWeight: 700, color: r.score >= 75 ? '#16a34a' : r.score >= 50 ? '#ca8a04' : '#dc2626' }}>{r.score}</span></td>
                    <td>{r.distM}m</td>
                    <td style={{ color: getPriceColor(r.hourlyRate) }}>₹{r.hourlyRate}/hr</td>
                    <td>{r.availableSpaces}/{r.totalSpaces}</td>
                    <td>⭐ {r.rating}</td>
                    <td>{r.ev ? '⚡' : ''}{r.covered ? '🏠' : ''}{r.disability ? '♿' : ''}</td>
                    <td style={{ fontSize: '0.75rem' }}>{r.security}</td>
                    <td><button className="btn btn-primary" onClick={() => handleSelect(id)} style={{ fontSize: '0.75rem', padding: '4px 10px' }}>{selectedId === id ? '✓ Selected' : 'Select'}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── COMPARE ─── */}
      {!loading && tab === 'compare' && (
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: 12 }}>Top 3 Side-by-Side</h3>
          <table className="data-table" style={{ width: '100%', fontSize: '0.83rem' }}>
            <thead><tr><th>Metric</th>{top3.map((r, i) => <th key={i}>{r.name}</th>)}</tr></thead>
            <tbody>
              {[
                ['Overall Score', r => <span style={{ fontWeight: 700, fontSize: '1.1rem', color: r.score >= 75 ? '#16a34a' : '#ca8a04' }}>{r.score}</span>],
                ['Walk Score', r => `${Math.round((r.walkScore || 0) * 100)}%`],
                ['Cost Score', r => `${Math.round((r.costScore || 0) * 100)}%`],
                ['Availability', r => `${Math.round((r.availScore || 0) * 100)}%`],
                ['Rating Score', r => `${Math.round((r.ratingScore || 0) * 100)}%`],
                ['Distance', r => `${r.distM}m`],
                ['Hourly Rate', r => `₹${r.hourlyRate}`],
                ['Est. Cost', r => `₹${r.totalCost || r.hourlyRate * TRIP_PURPOSES[tripPurpose].durationHrs}`],
                ['Spaces', r => `${r.availableSpaces}/${r.totalSpaces}`],
                ['Rating', r => `⭐ ${r.rating}`],
                ['EV Charging', r => r.ev ? '✅' : '❌'],
                ['Covered', r => r.covered ? '✅' : '❌'],
                ['Accessible', r => r.disability ? '✅' : '❌'],
                ['Security', r => r.security || 'none'],
              ].map(([label, fn], i) => (
                <tr key={i}><td style={{ fontWeight: 600 }}>{label}</td>{top3.map((r, j) => <td key={j}>{fn(r)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── HISTORY ─── */}
      {!loading && tab === 'history' && (
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: 8 }}>Selection History (used for personalization)</h3>
          {history.length === 0 ? <p style={{ color: '#adb5bd' }}>No selections yet. Choose a parking option to build your profile.</p> : (
            <table className="data-table" style={{ width: '100%', fontSize: '0.82rem' }}>
              <thead><tr><th>Time</th><th>Parking</th><th>Score</th><th>Cost</th><th>Type</th></tr></thead>
              <tbody>
                {history.map((h, i) => (
                  <tr key={i}><td>{h.selectedAt}</td><td>{h.name}</td><td style={{ fontWeight: 700 }}>{h.score}</td><td>₹{h.hourlyRate}/hr</td><td>{h.type}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          <div style={{ marginTop: 12, padding: 10, background: '#f8f9fa', borderRadius: 8, fontSize: '0.8rem', color: '#6c757d' }}>
            <strong>How Personalization Works:</strong> Each selection trains your profile. The engine learns your parking type preference, cost tolerance, walking distance comfort, and feature priorities (EV, covered, accessible) to improve future recommendations.
          </div>
        </div>
      )}

      {/* ─── SCORING METHODOLOGY ─── */}
      <div className="card" style={{ marginTop: '1rem', padding: '1rem' }}>
        <h3 style={{ marginBottom: 8 }}>Scoring Methodology</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.83rem' }}>
          <div>
            <h4 style={{ marginBottom: 4 }}>Multi-Objective Formula</h4>
            <code style={{ display: 'block', background: '#f8f9fa', padding: 8, borderRadius: 6, fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
              Score = Walk×{DESTINATION_PROFILES[destination].walkWeight} + Cost×{DESTINATION_PROFILES[destination].costWeight} + Avail×{DESTINATION_PROFILES[destination].availWeight} + Rating×{DESTINATION_PROFILES[destination].ratingWeight}{'\n'}      + SecurityBonus + EVBonus + CoveredBonus + AccessBonus
            </code>
          </div>
          <div>
            <h4 style={{ marginBottom: 4 }}>Contextual Adjustments</h4>
            <ul style={{ paddingLeft: 18, margin: 0, lineHeight: 1.8 }}>
              <li>Weights adapt to destination type</li>
              <li>Cost sensitivity scales with trip duration</li>
              <li>Max walk distance varies by purpose</li>
              <li>Preferences get bonus scoring</li>
              <li>Selection history trains profile</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

const selectStyle = { padding: '6px 10px', borderRadius: 6, border: '1px solid #dee2e6', fontSize: '0.85rem', width: '100%' };
