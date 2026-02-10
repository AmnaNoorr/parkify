import { useState, useEffect, useRef, useCallback } from 'react';
import { mlApi } from '../api/ml';

/* ═══════════════════════════════════════════════════════════════
   TRAFFIC FLOW & CONGESTION PREDICTION ENGINE
   ═══════════════════════════════════════════════════════════════ */

const ROAD_SEGMENTS = [
  { id:'rs1', name:'Main Street Corridor',      lat1:28.6130,lng1:77.2080,lat2:28.6160,lng2:77.2120,lanes:4,speedLimit:50,type:'arterial',parkingZones:['City Center Garage','Street Parking Zone A'] },
  { id:'rs2', name:'Metro Link Road',           lat1:28.6250,lng1:77.2170,lat2:28.6290,lng2:77.2200,lanes:3,speedLimit:40,type:'collector',parkingZones:['Metro Station Lot'] },
  { id:'rs3', name:'Mall Access Boulevard',     lat1:28.6080,lng1:77.2250,lat2:28.6110,lng2:77.2310,lanes:4,speedLimit:40,type:'arterial',parkingZones:['Mall Underground'] },
  { id:'rs4', name:'Hospital Road',             lat1:28.6180,lng1:77.2130,lat2:28.6210,lng2:77.2160,lanes:2,speedLimit:30,type:'local',parkingZones:['Hospital Lot'] },
  { id:'rs5', name:'Tech Park Expressway',      lat1:28.6280,lng1:77.2220,lat2:28.6320,lng2:77.2270,lanes:6,speedLimit:60,type:'expressway',parkingZones:['Tech Park Complex'] },
  { id:'rs6', name:'University Avenue',         lat1:28.6230,lng1:77.2060,lat2:28.6260,lng2:77.2100,lanes:2,speedLimit:30,type:'local',parkingZones:['University Campus'] },
  { id:'rs7', name:'Business District Ring',    lat1:28.6150,lng1:77.2170,lat2:28.6190,lng2:77.2220,lanes:4,speedLimit:40,type:'arterial',parkingZones:['Business District P1','Convention Center'] },
  { id:'rs8', name:'Stadium Approach Road',     lat1:28.6030,lng1:77.1930,lat2:28.6060,lng2:77.1970,lanes:3,speedLimit:40,type:'collector',parkingZones:['Stadium Parking'] },
  { id:'rs9', name:'Airport Connector',         lat1:28.5880,lng1:77.1980,lat2:28.5920,lng2:77.2020,lanes:6,speedLimit:80,type:'expressway',parkingZones:['Airport Express Lot'] },
  { id:'rs10',name:'Old Town Narrow',           lat1:28.6165,lng1:77.2100,lat2:28.6195,lng2:77.2140,lanes:1,speedLimit:20,type:'local',parkingZones:['Old Town Square'] },
  { id:'rs11',name:'Northern Bypass',           lat1:28.6330,lng1:77.2270,lat2:28.6370,lng2:77.2320,lanes:4,speedLimit:60,type:'arterial',parkingZones:['Park & Ride North'] },
  { id:'rs12',name:'Smart District Boulevard',  lat1:28.6175,lng1:77.2120,lat2:28.6205,lng2:77.2160,lanes:3,speedLimit:40,type:'collector',parkingZones:['Smart Lot Alpha'] },
];

const CONGESTION_LEVELS = ['free_flow','light','moderate','heavy','gridlock'];
const CONGESTION_COLORS = { free_flow:'#4ade80', light:'#a3e635', moderate:'#facc15', heavy:'#fb923c', gridlock:'#ef4444' };
const CONGESTION_EMOJI = { free_flow:'🟢', light:'🟡', moderate:'🟠', heavy:'🔴', gridlock:'⛔' };

function generateTrafficData(segment, hour) {
  const isPeak = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 19);
  const isDay = hour >= 6 && hour <= 22;
  let baseSpeed = segment.speedLimit;
  if (isPeak) baseSpeed *= 0.35;
  else if (isDay) baseSpeed *= 0.65;
  else baseSpeed *= 0.9;
  if (segment.type === 'local') baseSpeed *= 0.8;
  if (segment.type === 'expressway') baseSpeed *= 1.1;
  const noise = (Math.random() - 0.5) * 10;
  const currentSpeed = Math.max(5, Math.min(segment.speedLimit, baseSpeed + noise));
  const ratio = currentSpeed / segment.speedLimit;
  let congestion;
  if (ratio > 0.8) congestion = 'free_flow';
  else if (ratio > 0.6) congestion = 'light';
  else if (ratio > 0.4) congestion = 'moderate';
  else if (ratio > 0.2) congestion = 'heavy';
  else congestion = 'gridlock';
  const vehiclesPerMin = isPeak ? 25 + Math.random() * 15 : isDay ? 12 + Math.random() * 8 : 3 + Math.random() * 4;
  const cruisingPct = isPeak ? 15 + Math.random() * 20 : isDay ? 5 + Math.random() * 10 : 1 + Math.random() * 3;
  return { currentSpeed: Math.round(currentSpeed), congestion, ratio: Math.round(ratio * 100), vehiclesPerMin: Math.round(vehiclesPerMin), cruisingPct: Math.round(cruisingPct * 10) / 10 };
}

function predict24hCongestion(segment) {
  const results = [];
  const now = new Date();
  for (let h = 0; h < 24; h++) {
    const target = new Date(now);
    target.setHours(now.getHours() + h, 0, 0, 0);
    const td = generateTrafficData(segment, target.getHours());
    results.push({
      hour: target.getHours(),
      time: target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...td,
    });
  }
  return results;
}

function computeCorrelation(segmentData) {
  const n = segmentData.length;
  if (n < 2) return 0;
  const x = segmentData.map(d => d.cruisingPct);
  const y = segmentData.map(d => 100 - d.ratio);
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (x[i] - mx) * (y[i] - my);
    dx += (x[i] - mx) ** 2;
    dy += (y[i] - my) ** 2;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : Math.round((num / denom) * 100) / 100;
}

function suggestAlternatives(congested, allSegments) {
  return allSegments
    .filter(s => s.id !== congested.id && s.type !== 'local')
    .map(s => {
      const td = generateTrafficData(s, new Date().getHours());
      return { ...s, ...td };
    })
    .filter(s => s.congestion === 'free_flow' || s.congestion === 'light')
    .sort((a, b) => b.currentSpeed - a.currentSpeed)
    .slice(0, 3);
}

function generateAlerts(segmentsData) {
  const alerts = [];
  segmentsData.forEach(({ segment, current }) => {
    if (current.congestion === 'gridlock') alerts.push({ severity: 'critical', message: `⛔ GRIDLOCK on ${segment.name} — Speed: ${current.currentSpeed} km/h. Seek alternate routes.`, segment: segment.name });
    else if (current.congestion === 'heavy') alerts.push({ severity: 'warning', message: `🔴 Heavy congestion on ${segment.name} — ${current.cruisingPct}% cruising for parking`, segment: segment.name });
    if (current.cruisingPct > 20) alerts.push({ severity: 'info', message: `🅿️ High parking search traffic on ${segment.name} (${current.cruisingPct}%) — consider nearby alternatives`, segment: segment.name });
  });
  return alerts.sort((a, b) => { const ord = { critical: 0, warning: 1, info: 2 }; return ord[a.severity] - ord[b.severity]; });
}

/* ═══════════════════════════
   CANVAS RENDERERS
   ═══════════════════════════ */

function drawCongestionTimeline(canvas, prediction, segmentName) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.width / dpr, H = canvas.height / dpr;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, W, H);
  const pad = { top: 35, right: 20, bottom: 40, left: 50 };
  const cw = W - pad.left - pad.right, ch = H - pad.top - pad.bottom;

  // Grid
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.5; ctx.fillStyle = '#94a3b8'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
  [0, 20, 40, 60, 80, 100].forEach(v => {
    const y = pad.top + ch - (v / 100) * ch;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + cw, y); ctx.stroke();
    ctx.fillText(`${v}%`, pad.left - 6, y + 4);
  });

  // Speed ratio line
  const step = cw / (prediction.length - 1 || 1);
  ctx.beginPath(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
  prediction.forEach((p, i) => {
    const x = pad.left + i * step, y = pad.top + ch - (p.ratio / 100) * ch;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Cruising % bars
  prediction.forEach((p, i) => {
    const x = pad.left + i * step - 4;
    const barH = (p.cruisingPct / 40) * ch * 0.5;
    ctx.fillStyle = 'rgba(239,68,68,0.3)'; ctx.fillRect(x, pad.top + ch - barH, 8, barH);
  });

  // Dots with congestion colors
  prediction.forEach((p, i) => {
    const x = pad.left + i * step, y = pad.top + ch - (p.ratio / 100) * ch;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = CONGESTION_COLORS[p.congestion]; ctx.fill();
  });

  // X Labels
  ctx.fillStyle = '#94a3b8'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
  prediction.forEach((p, i) => {
    if (i % 3 === 0) ctx.fillText(p.time, pad.left + i * step, pad.top + ch + 18);
  });

  // Title
  ctx.fillStyle = '#f1f5f9'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`24h Congestion Forecast — ${segmentName}`, W / 2, 16);

  // Legend
  ctx.font = '9px system-ui'; ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8'; ctx.fillText('— Speed Ratio', pad.left + 10, 28);
  ctx.fillStyle = 'rgba(239,68,68,0.5)'; ctx.fillText('█ Cruising %', pad.left + 120, 28);

  ctx.restore();
}

/* ═══════════════════════════
   REACT COMPONENT
   ═══════════════════════════ */

export default function TrafficCongestion() {
  const canvasRef = useRef(null);
  const [segmentsData, setSegmentsData] = useState([]);
  const [selectedSegment, setSelectedSegment] = useState(ROAD_SEGMENTS[0].id);
  const [prediction, setPrediction] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [alternatives, setAlternatives] = useState([]);
  const [correlations, setCorrelations] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(() => {
    setLoading(true);
    // Try API, fall back to local computations
    mlApi.getTrafficReport().then(res => {
      if (res.success && res.segments) {
        setSegmentsData(res.segments.map(s => ({ segment: ROAD_SEGMENTS.find(r => r.id === s.id) || s, current: s })));
        setAlerts(res.alerts || []);
        setCorrelations(res.correlations || []);
        setLoading(false);
      } else throw new Error('fallback');
    }).catch(() => {
      const hour = new Date().getHours();
      const data = ROAD_SEGMENTS.map(seg => ({ segment: seg, current: generateTrafficData(seg, hour) }));
      setSegmentsData(data);
      setAlerts(generateAlerts(data));
      const cors = ROAD_SEGMENTS.map(seg => {
        const pred = predict24hCongestion(seg);
        return { segmentId: seg.id, segmentName: seg.name, correlation: computeCorrelation(pred) };
      });
      setCorrelations(cors);
      setLoading(false);
    });
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { const iv = setInterval(loadData, 300000); return () => clearInterval(iv); }, [loadData]);

  useEffect(() => {
    const seg = ROAD_SEGMENTS.find(s => s.id === selectedSegment);
    if (seg) {
      const pred = predict24hCongestion(seg);
      setPrediction(pred);
      const currentData = segmentsData.find(d => d.segment.id === selectedSegment);
      if (currentData && (currentData.current.congestion === 'heavy' || currentData.current.congestion === 'gridlock')) {
        setAlternatives(suggestAlternatives(seg, ROAD_SEGMENTS));
      } else { setAlternatives([]); }
    }
  }, [selectedSegment, segmentsData]);

  useEffect(() => {
    if (!canvasRef.current || !prediction.length) return;
    const canvas = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 850 * dpr; canvas.height = 350 * dpr;
    canvas.style.width = '850px'; canvas.style.height = '350px';
    const seg = ROAD_SEGMENTS.find(s => s.id === selectedSegment);
    drawCongestionTimeline(canvas, prediction, seg?.name || '');
  }, [prediction, selectedSegment]);

  if (loading) return <div className="loading">Loading traffic data...</div>;

  const currentSeg = segmentsData.find(d => d.segment.id === selectedSegment);
  const gridlockCount = segmentsData.filter(d => d.current.congestion === 'gridlock' || d.current.congestion === 'heavy').length;
  const avgCruising = Math.round(segmentsData.reduce((s, d) => s + d.current.cruisingPct, 0) / segmentsData.length * 10) / 10;
  const avgSpeed = Math.round(segmentsData.reduce((s, d) => s + d.current.currentSpeed, 0) / segmentsData.length);

  return (
    <div>
      <div className="page-header"><h1>Traffic Flow & Congestion Prediction</h1></div>
      <p style={{ color: '#6c757d', marginBottom: '1rem', fontSize: '0.88rem' }}>
        Predicting congestion from parking search patterns — cruising traffic analysis, alternative routes &amp; driver alerts
      </p>

      {/* SUMMARY CARDS */}
      <div className="dashboard-grid" style={{ marginBottom: '1rem' }}>
        <div className="dashboard-card" style={{ cursor: 'default' }}>
          <h3>Congested Segments</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 700, color: gridlockCount > 3 ? '#ef4444' : gridlockCount > 1 ? '#fb923c' : '#4ade80' }}>{gridlockCount}/{segmentsData.length}</p>
          <span style={{ fontSize: '0.8rem', color: '#6c757d' }}>heavy/gridlock right now</span>
        </div>
        <div className="dashboard-card" style={{ cursor: 'default' }}>
          <h3>Avg Cruising Traffic</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 700, color: avgCruising > 15 ? '#ef4444' : avgCruising > 8 ? '#fb923c' : '#4ade80' }}>{avgCruising}%</p>
          <span style={{ fontSize: '0.8rem', color: '#6c757d' }}>vehicles searching for parking</span>
        </div>
        <div className="dashboard-card" style={{ cursor: 'default' }}>
          <h3>Avg Network Speed</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 700, color: avgSpeed < 20 ? '#ef4444' : avgSpeed < 35 ? '#fb923c' : '#4ade80' }}>{avgSpeed} km/h</p>
          <span style={{ fontSize: '0.8rem', color: '#6c757d' }}>across {segmentsData.length} segments</span>
        </div>
        <div className="dashboard-card" style={{ cursor: 'default' }}>
          <h3>Active Alerts</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 700, color: alerts.length > 5 ? '#ef4444' : '#fb923c' }}>{alerts.length}</p>
          <span style={{ fontSize: '0.8rem', color: '#6c757d' }}>{alerts.filter(a => a.severity === 'critical').length} critical</span>
        </div>
      </div>

      {/* ALERTS */}
      {alerts.length > 0 && (
        <div style={{ marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 180, overflowY: 'auto' }}>
          {alerts.slice(0, 6).map((a, i) => (
            <div key={i} style={{ padding: '7px 12px', borderRadius: 8, fontSize: '0.83rem', fontWeight: 500,
              background: a.severity === 'critical' ? '#fee2e2' : a.severity === 'warning' ? '#fef3c7' : '#dbeafe',
              color: a.severity === 'critical' ? '#991b1b' : a.severity === 'warning' ? '#92400e' : '#1e40af',
              borderLeft: `4px solid ${a.severity === 'critical' ? '#ef4444' : a.severity === 'warning' ? '#f59e0b' : '#3b82f6'}` }}>
              {a.message}
            </div>
          ))}
        </div>
      )}

      {/* TABS */}
      <div style={{ display: 'flex', gap: 4, marginBottom: '1rem' }}>
        {[['overview', '🗺️ Overview'], ['timeline', '📊 Timeline'], ['correlations', '🔗 Correlations'], ['alternatives', '🔀 Alt Routes']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`btn ${tab === k ? 'btn-primary' : 'btn-ghost'}`} style={{ fontSize: '0.85rem' }}>{l}</button>
        ))}
      </div>

      {/* SEGMENT SELECTOR */}
      <div style={{ marginBottom: '1rem' }}>
        <select value={selectedSegment} onChange={e => setSelectedSegment(e.target.value)} style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #dee2e6', fontSize: '0.85rem', minWidth: 280 }}>
          {ROAD_SEGMENTS.map(s => {
            const d = segmentsData.find(x => x.segment.id === s.id);
            return <option key={s.id} value={s.id}>{CONGESTION_EMOJI[d?.current?.congestion || 'free_flow']} {s.name} ({s.type})</option>;
          })}
        </select>
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', fontSize: '0.82rem' }}>
            <thead><tr><th>Segment</th><th>Type</th><th>Lanes</th><th>Speed</th><th>Limit</th><th>Status</th><th>Vehicles/min</th><th>Cruising %</th><th>Parking Zones</th></tr></thead>
            <tbody>
              {segmentsData.map(({ segment, current }, i) => (
                <tr key={i} onClick={() => { setSelectedSegment(segment.id); setTab('timeline'); }} style={{ cursor: 'pointer', background: current.congestion === 'gridlock' ? '#fef2f2' : current.congestion === 'heavy' ? '#fffbeb' : '' }}>
                  <td style={{ fontWeight: 600 }}>{segment.name}</td>
                  <td>{segment.type}</td>
                  <td>{segment.lanes}</td>
                  <td style={{ fontWeight: 700, color: CONGESTION_COLORS[current.congestion] }}>{current.currentSpeed} km/h</td>
                  <td>{segment.speedLimit}</td>
                  <td>{CONGESTION_EMOJI[current.congestion]} {current.congestion.replace('_', ' ')}</td>
                  <td>{current.vehiclesPerMin}</td>
                  <td style={{ fontWeight: current.cruisingPct > 15 ? 700 : 400, color: current.cruisingPct > 15 ? '#ef4444' : current.cruisingPct > 8 ? '#fb923c' : '#4ade80' }}>{current.cruisingPct}%</td>
                  <td style={{ fontSize: '0.75rem' }}>{segment.parkingZones?.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TIMELINE TAB */}
      {tab === 'timeline' && (
        <div>
          {currentSeg && (
            <div className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
                <div><span style={{ fontSize: '0.8rem', color: '#6c757d' }}>Current Speed</span><div style={{ fontSize: '1.5rem', fontWeight: 700, color: CONGESTION_COLORS[currentSeg.current.congestion] }}>{currentSeg.current.currentSpeed} km/h</div></div>
                <div><span style={{ fontSize: '0.8rem', color: '#6c757d' }}>Status</span><div style={{ fontSize: '1.2rem', fontWeight: 600 }}>{CONGESTION_EMOJI[currentSeg.current.congestion]} {currentSeg.current.congestion.replace('_', ' ')}</div></div>
                <div><span style={{ fontSize: '0.8rem', color: '#6c757d' }}>Cruising Traffic</span><div style={{ fontSize: '1.5rem', fontWeight: 700, color: currentSeg.current.cruisingPct > 15 ? '#ef4444' : '#4ade80' }}>{currentSeg.current.cruisingPct}%</div></div>
                <div><span style={{ fontSize: '0.8rem', color: '#6c757d' }}>Flow Rate</span><div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{currentSeg.current.vehiclesPerMin}/min</div></div>
              </div>
            </div>
          )}
          <div className="card" style={{ padding: '1rem', overflow: 'auto' }}>
            <canvas ref={canvasRef} style={{ width: '100%', maxWidth: 850, display: 'block', margin: '0 auto' }} />
          </div>
          <div className="card" style={{ marginTop: '1rem', overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', fontSize: '0.82rem' }}>
              <thead><tr><th>Time</th><th>Speed</th><th>Ratio</th><th>Status</th><th>Vehicles/min</th><th>Cruising %</th></tr></thead>
              <tbody>
                {prediction.map((p, i) => (
                  <tr key={i} style={{ background: p.congestion === 'gridlock' ? '#fef2f2' : p.congestion === 'heavy' ? '#fffbeb' : '' }}>
                    <td style={{ fontWeight: 600 }}>{p.time}</td>
                    <td style={{ color: CONGESTION_COLORS[p.congestion], fontWeight: 700 }}>{p.currentSpeed} km/h</td>
                    <td>{p.ratio}%</td>
                    <td>{CONGESTION_EMOJI[p.congestion]} {p.congestion.replace('_', ' ')}</td>
                    <td>{p.vehiclesPerMin}</td>
                    <td style={{ fontWeight: p.cruisingPct > 15 ? 700 : 400, color: p.cruisingPct > 15 ? '#ef4444' : 'inherit' }}>{p.cruisingPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CORRELATIONS TAB */}
      {tab === 'correlations' && (
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: 12 }}>Parking Search ↔ Congestion Correlation</h3>
          <p style={{ fontSize: '0.85rem', color: '#6c757d', marginBottom: 12 }}>
            Pearson correlation between cruising % and congestion level by road segment. Values close to +1 indicate that parking search traffic strongly predicts congestion.
          </p>
          <table className="data-table" style={{ width: '100%', fontSize: '0.83rem' }}>
            <thead><tr><th>Road Segment</th><th>Correlation (r)</th><th>Strength</th><th>Interpretation</th></tr></thead>
            <tbody>
              {correlations.map((c, i) => {
                const abs = Math.abs(c.correlation);
                let strength, color;
                if (abs > 0.7) { strength = 'Strong'; color = '#ef4444'; }
                else if (abs > 0.4) { strength = 'Moderate'; color = '#fb923c'; }
                else { strength = 'Weak'; color = '#4ade80'; }
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{c.segmentName}</td>
                    <td style={{ fontWeight: 700, color }}>{c.correlation.toFixed(2)}</td>
                    <td><span style={{ background: color + '22', color, padding: '2px 10px', borderRadius: 12, fontWeight: 600, fontSize: '0.8rem' }}>{strength}</span></td>
                    <td style={{ fontSize: '0.8rem', color: '#6c757d' }}>
                      {abs > 0.7 ? 'Parking search strongly drives congestion here' : abs > 0.4 ? 'Notable parking-congestion link' : 'Other factors dominate congestion'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ALTERNATIVES TAB */}
      {tab === 'alternatives' && (
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: 12 }}>Alternative Routes for Congested Segments</h3>
          {alternatives.length > 0 ? (
            <>
              <p style={{ fontSize: '0.85rem', color: '#6c757d', marginBottom: 12 }}>
                <strong>{ROAD_SEGMENTS.find(s => s.id === selectedSegment)?.name}</strong> is congested. Consider these alternatives:
              </p>
              <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {alternatives.map((alt, i) => (
                  <div key={i} className="dashboard-card" style={{ cursor: 'default' }}>
                    <div style={{ position: 'absolute', top: 8, left: 8, background: '#4ade80', color: '#fff', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem' }}>
                      {i + 1}
                    </div>
                    <h3 style={{ marginTop: 8 }}>{alt.name}</h3>
                    <p style={{ fontSize: '1.8rem', fontWeight: 700, color: CONGESTION_COLORS[alt.congestion] }}>{alt.currentSpeed} km/h</p>
                    <div style={{ fontSize: '0.82rem' }}>
                      <div>{CONGESTION_EMOJI[alt.congestion]} {alt.congestion.replace('_', ' ')}</div>
                      <div>Lanes: {alt.lanes} | Type: {alt.type}</div>
                      <div>Cruising: {alt.cruisingPct}%</div>
                      <div style={{ fontSize: '0.75rem', color: '#6c757d', marginTop: 4 }}>Parking: {alt.parkingZones?.join(', ')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6c757d' }}>
              <p style={{ fontSize: '1.2rem' }}>✅ Selected segment has acceptable traffic flow</p>
              <p style={{ fontSize: '0.85rem' }}>Select a congested segment (heavy/gridlock) to see alternative route suggestions.</p>
            </div>
          )}
        </div>
      )}

      {/* METHODOLOGY */}
      <div className="card" style={{ marginTop: '1rem', padding: '1rem' }}>
        <h3 style={{ marginBottom: 8 }}>Methodology</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.83rem' }}>
          <div>
            <h4>Congestion Prediction</h4>
            <ul style={{ paddingLeft: 18, margin: 0, lineHeight: 1.8 }}>
              <li>Time-of-day + road type model per segment</li>
              <li>Peak-hour detection (8-10 AM, 5-7 PM)</li>
              <li>Speed ratio = current / speed limit</li>
              <li>5 congestion levels: free flow → gridlock</li>
              <li>Auto-refreshes every 5 minutes</li>
            </ul>
          </div>
          <div>
            <h4>Parking-Traffic Correlation</h4>
            <ul style={{ paddingLeft: 18, margin: 0, lineHeight: 1.8 }}>
              <li>Cruising % = vehicles searching for parking</li>
              <li>Pearson correlation with congestion index</li>
              <li>Alternative routes for congested segments</li>
              <li>Real-time driver alerts for critical zones</li>
              <li>12 road segments with parking zone mapping</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
