import { useState, useRef } from 'react';
import Tesseract from 'tesseract.js';

export default function LicensePlateOCR({ onPlateDetected }) {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [plate, setPlate] = useState('');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file.');
      return;
    }
    setError('');
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setExtractedText('');
    setPlate('');
    setProgress(0);
  };

  const extractPlate = async () => {
    if (!image) return;
    setProcessing(true);
    setError('');
    setProgress(0);

    try {
      const result = await Tesseract.recognize(image, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round((m.progress || 0) * 100));
          }
        },
      });

      const raw = result.data.text || '';
      setExtractedText(raw);

      // Try to find license plate pattern (alphanumeric, 4-10 chars, common formats)
      const cleaned = raw.replace(/[^A-Za-z0-9\-\s]/g, '').trim();
      const lines = cleaned.split(/\n/).map((l) => l.trim()).filter(Boolean);

      // Heuristic: find the most plate-like string
      let bestPlate = '';
      const plateRegex = /[A-Z]{2,3}[\s\-]?\d{1,4}[\s\-]?[A-Z]{0,3}/i;
      for (const line of lines) {
        const match = line.match(plateRegex);
        if (match && match[0].length > bestPlate.length) {
          bestPlate = match[0].toUpperCase().replace(/\s+/g, '-');
        }
      }

      if (!bestPlate && cleaned.length >= 4) {
        // Fallback: use first line that looks alphanumeric
        bestPlate = lines[0]?.toUpperCase().replace(/\s+/g, '-') || cleaned.substring(0, 10).toUpperCase();
      }

      setPlate(bestPlate || cleaned.substring(0, 12).toUpperCase());
    } catch (err) {
      setError('OCR failed: ' + (err.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  const autofill = () => {
    if (plate && onPlateDetected) {
      onPlateDetected(plate);
    }
  };

  const reset = () => {
    setImage(null);
    setPreview(null);
    setExtractedText('');
    setPlate('');
    setProgress(0);
    setError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div>
      <div className="page-header">
        <h1>License Plate OCR</h1>
      </div>
      <p style={{ color: '#6c757d', marginBottom: '1rem' }}>
        Upload a vehicle image to extract the license plate number using Tesseract.js OCR.
      </p>

      <div className="card" style={{ maxWidth: 560, padding: '1.5rem' }}>
        {/* Upload area */}
        <div
          style={{
            border: '2px dashed #dee2e6',
            borderRadius: 10,
            padding: '2rem',
            textAlign: 'center',
            marginBottom: '1rem',
            cursor: 'pointer',
            background: preview ? 'transparent' : '#f8f9fa',
          }}
          onClick={() => fileRef.current?.click()}
        >
          {preview ? (
            <img src={preview} alt="Vehicle" style={{ maxWidth: '100%', maxHeight: 250, borderRadius: 8 }} />
          ) : (
            <div>
              <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>📷</div>
              <p style={{ color: '#6c757d' }}>Click to upload vehicle image</p>
              <p style={{ color: '#adb5bd', fontSize: '0.8rem' }}>JPG, PNG, BMP supported</p>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
          <button
            className="btn btn-primary"
            disabled={!image || processing}
            onClick={extractPlate}
          >
            {processing ? `Processing… ${progress}%` : 'Extract Plate'}
          </button>
          <button className="btn btn-ghost" onClick={reset} disabled={processing}>
            Reset
          </button>
        </div>

        {/* Progress bar */}
        {processing && (
          <div style={{ background: '#e9ecef', borderRadius: 6, height: 8, overflow: 'hidden', marginBottom: '1rem' }}>
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: '#0d6efd',
                borderRadius: 6,
                transition: 'width 0.3s',
              }}
            />
          </div>
        )}

        {/* Results */}
        {plate && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '1rem', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.85rem', color: '#6c757d', marginBottom: 4 }}>Detected Plate Number</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: 2, color: '#166534', fontFamily: 'monospace' }}>
              {plate}
            </div>
            {onPlateDetected && (
              <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={autofill}>
                ✅ Autofill Violation Form
              </button>
            )}
          </div>
        )}

        {extractedText && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ cursor: 'pointer', color: '#6c757d', fontSize: '0.85rem' }}>
              Raw OCR Output
            </summary>
            <pre style={{ background: '#f8f9fa', padding: 10, borderRadius: 6, fontSize: '0.8rem', whiteSpace: 'pre-wrap', color: '#212529', marginTop: 4 }}>
              {extractedText}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}
