/**
 * Photo chooser with preview (change request 2026-12). capture: 'user' (front camera) or
 * 'environment' (back camera) on phones. value is the resized JPEG data URL or ''.
 */
import { useRef, useState } from 'react';
import { shrinkImage } from '../lib/format.js';

export default function PhotoPicker({ value, onChange, buttonText = 'Choose photo', placeholder = 'No photo yet', capture }) {
  const file = useRef(null);
  const [status, setStatus] = useState('');
  const pick = async () => {
    const f = file.current.files && file.current.files[0];
    if (!f) return;
    try {
      const dataUrl = await shrinkImage(f);
      onChange(dataUrl);
      setStatus(`${f.name} - ready (${Math.round((dataUrl.length * 0.75) / 1024)} KB)`);
    } catch (e) {
      onChange('');
      setStatus(e.message);
    }
  };
  return (
    <div>
      <div className="photo-pick">
        <div>{value ? <img src={value} alt="Selected photo" /> : <div className="ph">{placeholder}</div>}</div>
        <div>
          <button type="button" className="btn sm" onClick={() => file.current.click()}>{value ? 'Change photo' : buttonText}</button>
          <input ref={file} type="file" accept="image/jpeg,image/png,image/*" className="sr-only" capture={capture || undefined} onChange={pick} />
        </div>
      </div>
      <div className="field-hint">{status}</div>
    </div>
  );
}
