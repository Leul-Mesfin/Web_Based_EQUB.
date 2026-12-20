/** Images served by the API behind the bearer token (signatures, member photos). */
import { useProtectedImage } from '../lib/hooks.js';
import { zoomImage } from './feedback.jsx';

export function SignatureImage({ signatureRef, alt = 'Signature' }) {
  const { src, failed } = useProtectedImage(signatureRef ? `/contracts/signatures/${encodeURIComponent(signatureRef)}` : null);
  if (!signatureRef) return null;
  return <img className="sig-img" src={src || undefined} alt={failed ? 'Signature unavailable' : alt} />;
}

/** Photo tile that enlarges on click. Pass either a protected API path or a ready src. */
export function PhotoTile({ path, src: given, caption, zoomTitle, emptyText }) {
  const loaded = useProtectedImage(given ? null : path);
  const src = given || loaded.src;
  if (!path && !given) return <div className="photo-tile empty-photo">{emptyText || `${caption}: not available`}</div>;
  return (
    <div className="photo-tile">
      <img src={src || undefined} alt={loaded.failed ? `${caption} unavailable` : caption} onClick={() => { if (src) zoomImage(src, zoomTitle || caption); }} />
      <div className="cap">{caption}</div>
    </div>
  );
}
