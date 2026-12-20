/** Formatting helpers: money in ETB (stored as santim) and dates in East Africa Time. */
const TZ = 'Africa/Addis_Ababa';
const dtf = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const df = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' });
const dfEat = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' });

export const fmt = {
  etb(santim, withCurrency = true) {
    const n = Number(santim) || 0;
    const s = (Math.abs(n) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${n < 0 ? '-' : ''}${withCurrency ? 'ETB ' : ''}${s}`;
  },
  etbInput(santim) { return ((Number(santim) || 0) / 100).toFixed(2); },
  datetime(v) { return v ? dtf.format(new Date(v)) : ''; },
  date(v) {
    if (!v) return '';
    // Calendar dates (due dates) are already EAT dates; instants are rendered in EAT.
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return df.format(new Date(`${v}T00:00:00Z`));
    return dfEat.format(new Date(v));
  },
  memberCode(id) { return id ? `M-${String(id).padStart(5, '0')}` : ''; },
  label(s) { return s ? String(s).replace(/_/g, ' ').toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : ''; },
  todayEat() { return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); },
  initials(name) { return String(name || '?').split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase(); },
};

/** Trims every string value (form submissions). */
export function trimmed(values) {
  const out = {};
  for (const [k, v] of Object.entries(values)) out[k] = typeof v === 'string' ? v.trim() : v;
  return out;
}

export const PHONE_RE = /^(\+251|0)(9|7)\d{8}$/;
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Reads an image file and returns a JPEG data URL no larger than maxSide pixels (keeps uploads small). */
export function shrinkImage(file, maxSide = 1400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type).startsWith('image/')) { reject(new Error('Choose a photo (JPG or PNG).')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be read as a photo.')); };
    img.src = url;
  });
}
