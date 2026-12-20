/**
 * Signature Pad component (Table 3.6): canvas-based capture used for member
 * registration and guarantor co-signing. Emits a base64-encoded PNG.
 * Works with mouse, pen and touch (Pointer Events).
 *
 * Usage: const pad = useRef(); <SignaturePad ref={pad} />; pad.current.isEmpty(), .toDataURL(), .clear()
 */
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const INK = '#0b1f3a';

const SignaturePad = forwardRef(function SignaturePad({ hint = 'Sign above the line' }, ref) {
  const canvasRef = useRef(null);
  const st = useRef({ drawing: false, strokes: 0, points: 0, last: null });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const s = st.current;

    function resize() {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const data = s.strokes ? canvas.toDataURL('image/png') : null;
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      if (data) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height); img.src = data; }
    }
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      s.drawing = true;
      s.last = pos(e);
      ctx.beginPath();
      ctx.arc(s.last.x, s.last.y, 1, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    };
    const move = (e) => {
      if (!s.drawing) return;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(s.last.x, s.last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      s.last = p;
      s.points++;
    };
    const end = () => { if (s.drawing) { s.drawing = false; s.strokes++; } };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', end);
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
      canvas.removeEventListener('pointercancel', end);
      canvas.removeEventListener('pointerleave', end);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    clear() {
      const c = canvasRef.current;
      c.getContext('2d').clearRect(0, 0, c.width, c.height);
      st.current.strokes = 0;
      st.current.points = 0;
    },
    isEmpty() { return st.current.strokes === 0 || st.current.points < 5; },
    toDataURL() { return canvasRef.current.toDataURL('image/png'); },
  }), []);

  return (
    <div className="sig-wrap">
      <canvas ref={canvasRef} aria-label="Signature pad" />
      <div className="sig-line" />
      <div className="sig-hint">{hint}</div>
    </div>
  );
});

export default SignaturePad;
