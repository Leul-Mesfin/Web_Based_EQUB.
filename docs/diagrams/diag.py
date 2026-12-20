"""Tiny SVG drawing helper for the Ekub documentation diagrams (UML-like, print friendly)."""
from xml.sax.saxutils import escape
import math, os, subprocess, shutil, tempfile

FONT = "Arial, Helvetica, sans-serif"
FILL = "#F4F4F4"; STROKE = "#333333"; PKG = "#FBFBFB"; EXT = "#FFF8E6"; HI = "#EAF2FB"


def tw(s, size):
    """Rough text width for Arial."""
    return sum(0.6 if c.isupper() else 0.5 for c in s) * size


class SVG:
    def __init__(self, w, h, title=None):
        self.w, self.h = w, h
        self.el = []
        self.title = title

    # ---------- primitives ----------
    def rect(self, x, y, w, h, fill=FILL, stroke=STROKE, rx=6, sw=1.4, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.el.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def text(self, x, y, s, size=15, anchor="middle", weight="normal", italic=False, fill="#111"):
        st = ' font-style="italic"' if italic else ''
        self.el.append(f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}"{st} fill="{fill}">{escape(s)}</text>')

    def lines(self, x, y, rows, size=15, anchor="middle", gap=1.25, **kw):
        for i, r in enumerate(rows):
            self.text(x, y + i * size * gap, r, size=size, anchor=anchor, **kw)

    def poly(self, pts, dash=None, end="arrow", start=None, sw=1.4, color=STROKE):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        ms = f' marker-end="url(#{end})"' if end else ''
        ms += f' marker-start="url(#{start})"' if start else ''
        p = " ".join(f"{x},{y}" for x, y in pts)
        self.el.append(f'<polyline points="{p}" fill="none" stroke="{color}" stroke-width="{sw}"{d}{ms}/>')

    def label(self, x, y, s, size=13, anchor="middle"):
        w = tw(s, size) + 8
        x0 = x - w / 2 if anchor == "middle" else (x if anchor == "start" else x - w)
        self.el.append(f'<rect x="{x0}" y="{y - size}" width="{w}" height="{size + 6}" fill="white" opacity="0.92"/>')
        self.text(x, y, s, size=size, anchor=anchor, fill="#222")

    # ---------- UML-ish shapes ----------
    def package(self, x, y, w, h, title, size=16, fill=PKG):
        tab = max(tw(title, size) + 24, 90)
        self.el.append(f'<path d="M{x},{y + 26} L{x},{y} L{x + tab},{y} L{x + tab + 10},{y + 26} Z" fill="{fill}" stroke="{STROKE}" stroke-width="1.6"/>')
        self.rect(x, y + 26, w, h - 26, fill=fill, rx=0, sw=1.6)
        self.text(x + 10, y + 19, title, size=size, anchor="start", weight="bold")

    def box(self, x, y, w, h, name, sub=None, size=15, fill=FILL, icon=False, bold=False, dash=None):
        self.rect(x, y, w, h, fill=fill, dash=dash)
        rows = name if isinstance(name, list) else [name]
        if sub:
            rows = rows + ([sub] if isinstance(sub, str) else sub)
        n = len(rows)
        y0 = y + h / 2 - (n - 1) * size * 0.62 + size * 0.36
        for i, r in enumerate(rows):
            is_sub = sub is not None and i >= (len(name) if isinstance(name, list) else 1)
            self.text(x + w / 2, y0 + i * size * 1.24, r, size=size - (2 if is_sub else 0),
                      weight=("bold" if bold and not is_sub else "normal"), italic=is_sub, fill=("#444" if is_sub else "#111"))
        if icon:  # UML component icon
            ix, iy = x + w - 24, y + 7
            self.el.append(f'<rect x="{ix}" y="{iy}" width="16" height="20" fill="white" stroke="{STROKE}" stroke-width="1"/>')
            self.el.append(f'<rect x="{ix - 4}" y="{iy + 4}" width="8" height="4" fill="white" stroke="{STROKE}" stroke-width="1"/>')
            self.el.append(f'<rect x="{ix - 4}" y="{iy + 12}" width="8" height="4" fill="white" stroke="{STROKE}" stroke-width="1"/>')

    def node(self, x, y, w, h, title, size=15, fill=PKG, d=14):
        """UML deployment node (3-D box) with a title in the top-left."""
        self.el.append(f'<path d="M{x},{y + d} L{x + d},{y} L{x + w + d},{y} L{x + w + d},{y + h - d} L{x + w},{y + h} L{x + w},{y + d} Z" fill="#E6E6E6" stroke="{STROKE}" stroke-width="1.4"/>')
        self.el.append(f'<line x1="{x + w}" y1="{y + d}" x2="{x + w + d}" y2="{y}" stroke="{STROKE}" stroke-width="1.4"/>')
        self.rect(x, y + d, w, h - d, fill=fill, rx=0, sw=1.4)
        rows = title if isinstance(title, list) else [title]
        for i, r in enumerate(rows):
            self.text(x + 10, y + d + 20 + i * size * 1.25, r, size=size - (0 if i == 0 else 2), anchor="start", weight=("bold" if i == 0 else "normal"), italic=(i > 0))

    def database(self, x, y, w, h, name, sub=None, size=15, fill=FILL):
        e = 12
        self.el.append(f'<path d="M{x},{y + e} L{x},{y + h - e} A{w / 2},{e} 0 0 0 {x + w},{y + h - e} L{x + w},{y + e}" fill="{fill}" stroke="{STROKE}" stroke-width="1.4"/>')
        self.el.append(f'<ellipse cx="{x + w / 2}" cy="{y + e}" rx="{w / 2}" ry="{e}" fill="{fill}" stroke="{STROKE}" stroke-width="1.4"/>')
        rows = [name] + ([sub] if sub else [])
        for i, r in enumerate(rows):
            self.text(x + w / 2, y + h / 2 + 10 + i * size * 1.2, r, size=size - (2 if i else 0), italic=bool(i))

    def actor(self, cx, cy, name, size=15):
        self.el.append(f'<circle cx="{cx}" cy="{cy - 30}" r="11" fill="white" stroke="{STROKE}" stroke-width="1.6"/>')
        self.el.append(f'<line x1="{cx}" y1="{cy - 19}" x2="{cx}" y2="{cy + 8}" stroke="{STROKE}" stroke-width="1.6"/>')
        self.el.append(f'<line x1="{cx - 16}" y1="{cy - 9}" x2="{cx + 16}" y2="{cy - 9}" stroke="{STROKE}" stroke-width="1.6"/>')
        self.el.append(f'<line x1="{cx}" y1="{cy + 8}" x2="{cx - 13}" y2="{cy + 28}" stroke="{STROKE}" stroke-width="1.6"/>')
        self.el.append(f'<line x1="{cx}" y1="{cy + 8}" x2="{cx + 13}" y2="{cy + 28}" stroke="{STROKE}" stroke-width="1.6"/>')
        rows = name if isinstance(name, list) else [name]
        for i, r in enumerate(rows):
            self.text(cx, cy + 48 + i * size * 1.2, r, size=size, weight="bold" if i == 0 else "normal", italic=i > 0)

    def usecase(self, cx, cy, rx, ry, rows, size=14):
        self.el.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{FILL}" stroke="{STROKE}" stroke-width="1.4"/>')
        rows = rows if isinstance(rows, list) else [rows]
        y0 = cy - (len(rows) - 1) * size * 0.6 + size * 0.35
        for i, r in enumerate(rows):
            self.text(cx, y0 + i * size * 1.2, r, size=size, weight="bold" if i == 0 else "normal")

    # ---------- output ----------
    def svg(self, rotate=False):
        defs = ('<defs>'
                '<marker id="arrow" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">'
                f'<path d="M0,0 L10,5 L0,10 z" fill="{STROKE}"/></marker>'
                '<marker id="open" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="10" markerHeight="10" orient="auto-start-reverse">'
                f'<path d="M0,0 L10,5 L0,10" fill="none" stroke="{STROKE}" stroke-width="1.4"/></marker>'
                '<marker id="many" viewBox="0 0 16 16" refX="15" refY="8" markerWidth="14" markerHeight="14" orient="auto-start-reverse">'
                f'<path d="M15,0 L1,8 L15,16 M1,8 L15,8 M3,0 L3,16" fill="none" stroke="{STROKE}" stroke-width="1.3"/></marker>'
                '<marker id="one" viewBox="0 0 16 16" refX="15" refY="8" markerWidth="14" markerHeight="14" orient="auto-start-reverse">'
                f'<path d="M1,8 L15,8 M8,1 L8,15 M12,1 L12,15" fill="none" stroke="{STROKE}" stroke-width="1.3"/></marker>'
                '<marker id="zone" viewBox="0 0 16 16" refX="15" refY="8" markerWidth="14" markerHeight="14" orient="auto-start-reverse">'
                f'<path d="M1,8 L15,8 M12,1 L12,15" fill="none" stroke="{STROKE}" stroke-width="1.3"/><circle cx="5" cy="8" r="3.4" fill="white" stroke="{STROKE}" stroke-width="1.2"/></marker>'
                '</defs>')
        body = "\n".join(self.el)
        if rotate:
            W, H = self.h, self.w
            body = f'<g transform="translate({W},0) rotate(90)">{body}</g>'
        else:
            W, H = self.w, self.h
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
                f'{defs}<rect width="{W}" height="{H}" fill="white"/>{body}</svg>')

    def save(self, path, rotate=False):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(self.svg(rotate))
        return (self.h, self.w) if rotate else (self.w, self.h)


EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"


def render(svg_path, png_path, size, scale=2):
    """Render an SVG to PNG with headless Edge (no network, throwaway profile)."""
    prof = tempfile.mkdtemp(prefix="edge-svg-")
    w, h = size
    html = svg_path[:-4] + ".html"
    with open(html, "w", encoding="utf-8") as f:
        f.write('<!doctype html><html><body style="margin:0;background:#fff">'
                + open(svg_path, encoding="utf-8").read() + '</body></html>')
    args = [EDGE, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
            "--disable-extensions", "--hide-scrollbars", f"--user-data-dir={prof}",
            f"--force-device-scale-factor={scale}", f"--window-size={int(w)},{int(h)}",
            f"--screenshot={png_path}", "file:///" + html.replace("\\", "/")]
    if os.path.exists(png_path):
        os.remove(png_path)
    subprocess.run(args, timeout=90, capture_output=True)
    import time
    for _ in range(60):
        if os.path.exists(png_path) and os.path.getsize(png_path) > 0:
            time.sleep(1.0)
            break
        time.sleep(0.5)
    shutil.rmtree(prof, ignore_errors=True)
    return os.path.exists(png_path)
