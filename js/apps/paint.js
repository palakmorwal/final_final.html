/* illustrator: a Paint-style drawing program, in CMYK.
   Toolbox (16 tools) + options box, canvas, CMYK palette, status bar, working menus.
   Left button / touch draws with the foreground colour, right button with the background colour. */
(function () {
  const FF = window.FF;
  const { $, $$, h, esc, wm } = FF;

  /* ---------- palette: the four inks and their tints, plus paper white ---------- */
  const INK = { c: "#00aeef", m: "#ec008c", y: "#fff200", k: "#000000" };
  const tint = (hex, t) => {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.round(255 - (255 - v) * t).toString(16).padStart(2, "0");
    return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
  };
  const PALETTE = [
    [INK.k, "#ffffff"], [tint(INK.k, .7), tint(INK.k, .4)], [tint(INK.k, .2), tint(INK.k, .08)],
    [INK.c, tint(INK.c, .6)], [tint(INK.c, .35), tint(INK.c, .15)],
    [INK.m, tint(INK.m, .6)], [tint(INK.m, .35), tint(INK.m, .15)],
    [INK.y, tint(INK.y, .6)], [tint(INK.y, .35), tint(INK.y, .15)]
  ];
  const COMIC = '"Comic Sans MS","Comic Sans","Comic Neue",cursive';

  const svg = (inner, w = 16, hh = 16) => `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" aria-hidden="true" focusable="false">${inner}</svg>`;

  /* ---------- tools (icons are original pixel drawings) ---------- */
  const TOOLS = [
    { id: "free", label: "Free-Form Select", hint: "Selects a free-form part of the picture to move or delete.",
      ic: `<path fill="none" stroke="#000" stroke-dasharray="2 1" d="M8 1.5l2 4.5h4.5l-3.5 3 1.5 5L8 11l-4.5 3L5 9 1.5 6H6z"/>` },
    { id: "select", label: "Select", hint: "Selects a rectangular part of the picture to move or delete.",
      ic: `<rect x="1.5" y="3.5" width="13" height="9" fill="none" stroke="#000" stroke-dasharray="2 1"/>` },
    { id: "eraser", label: "Eraser", hint: "Erases part of the picture with the background colour.",
      ic: `<path d="M5 3h9l-4 8H1z" fill="#fff" stroke="#000"/><path d="M1 11h9v3H1z" fill="#ec008c" stroke="#000"/>` },
    { id: "fill", label: "Fill With Color", hint: "Fills an enclosed area with the current colour.",
      ic: `<path d="M2.5 8.5l5-5 5 5-5 5z" fill="#fff" stroke="#000"/><path d="M2.5 8.5h10" stroke="#000"/><path d="M13 9c1.5 2 2 3.5.5 5" fill="none" stroke="#00aeef" stroke-width="2"/>` },
    { id: "picker", label: "Pick Color", hint: "Picks up a colour from the picture.",
      ic: `<path d="M2 14.5l.8-3 6.7-6.7 2.2 2.2L5 13.7z" fill="#00aeef" stroke="#000"/><path d="M10 2.5l3.5 3.5-1.6 1.2-3.1-3.1z"/>` },
    { id: "mag", label: "Magnifier", hint: "Changes the magnification.",
      ic: `<circle cx="6.5" cy="6.5" r="4.2" fill="#fff" stroke="#000" stroke-width="1.4"/><path d="M9.6 9.6l4.8 4.8" stroke="#000" stroke-width="2.6"/>` },
    { id: "pencil", label: "Pencil", hint: "Draws a free-form line one pixel wide.",
      ic: `<path d="M3 13.5l1-3.8 7.3-7.3 2.8 2.8-7.3 7.3z" fill="#fff200" stroke="#000"/><path d="M3 13.5l.9-3 2.1 2.1z"/>` },
    { id: "brush", label: "Brush", hint: "Draws using a brush with the selected shape and size.",
      ic: `<path d="M9.5 1.5h3v6.5h-3z" fill="#ec008c" stroke="#000"/><path d="M8.5 8h5v2h-5z" fill="#fff" stroke="#000"/><path d="M8.5 10h5l-1 5h-3z"/>` },
    { id: "air", label: "Airbrush", hint: "Sprays dots of the selected size. Hold still for more ink.",
      ic: `<path d="M6.5 6.5h6v8h-6z" fill="#00aeef" stroke="#000"/><path d="M7.5 3.5h4v3h-4z" fill="#fff" stroke="#000"/><path d="M2 2h1v1H2zM4 1h1v1H4zM1 5h1v1H1zM3 4h1v1H3zM5 3h1v1H5z"/>` },
    { id: "text", label: "Text", hint: "Inserts text into the picture. In Comic Sans, obviously.",
      ic: `<text x="8" y="13.5" text-anchor="middle" font-family="'Times New Roman',Times,serif" font-weight="bold" font-size="14">A</text>` },
    { id: "line", label: "Line", hint: "Draws a straight line with the selected width. Hold Shift for 45°.",
      ic: `<path d="M2 2l12 12" stroke="#000" stroke-width="1.5"/>` },
    { id: "curve", label: "Curve", hint: "Draws a curve: drag a line, then drag twice to bend it.",
      ic: `<path d="M4 2c9 2-6 10 7 12" fill="none" stroke="#000" stroke-width="1.5"/>` },
    { id: "rect", label: "Rectangle", hint: "Draws a rectangle with the selected fill style. Hold Shift for a square.",
      ic: `<rect x="1.5" y="3.5" width="13" height="9" fill="none" stroke="#000"/>` },
    { id: "poly", label: "Polygon", hint: "Draws a polygon. Click for each corner, double-click to finish.",
      ic: `<path d="M2 13.5l3-10h9l-6 4.5 6 5.5z" fill="none" stroke="#000"/>` },
    { id: "ellipse", label: "Ellipse", hint: "Draws an ellipse with the selected fill style. Hold Shift for a circle.",
      ic: `<ellipse cx="8" cy="8" rx="6.5" ry="4.5" fill="none" stroke="#000"/>` },
    { id: "rrect", label: "Rounded Rectangle", hint: "Draws a rounded rectangle with the selected fill style.",
      ic: `<rect x="1.5" y="3.5" width="13" height="9" rx="3" fill="none" stroke="#000"/>` }
  ];
  const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));

  /* ---------- options box ---------- */
  const OPTS = {
    eraser: { values: [4, 6, 8, 10], def: 1, glyph: v => svg(`<rect x="${(12 - v) / 2}" y="${(12 - v) / 2}" width="${v}" height="${v}" fill="currentColor"/>`, 12, 12) },
    mag: { values: [1, 2, 6, 8], def: 2, glyph: v => `<span class="pt-optx">${v}x</span>` },
    brush: { values: [["r", 2], ["r", 5], ["r", 8], ["s", 2], ["s", 5], ["s", 8]], def: 1, grid: true,
      glyph: v => v[0] === "r" ? svg(`<circle cx="6" cy="6" r="${v[1] / 2 + .3}" fill="currentColor"/>`, 12, 12)
                                : svg(`<rect x="${6 - v[1] / 2}" y="${6 - v[1] / 2}" width="${v[1]}" height="${v[1]}" fill="currentColor"/>`, 12, 12) },
    air: { values: [5, 9, 14], def: 1, glyph: v => svg(`<circle cx="9" cy="9" r="${v * .55}" fill="none" stroke="currentColor" stroke-dasharray="1 2"/>`, 18, 18) },
    line: { values: [1, 2, 3, 4, 5], def: 0, glyph: v => svg(`<rect x="0" y="${(8 - v) / 2}" width="30" height="${v}" fill="currentColor"/>`, 30, 8) },
    shape: { values: [0, 1, 2], def: 0, glyph: v => svg(`<rect x="1.5" y="1.5" width="27" height="9" fill="${v === 0 ? "none" : v === 1 ? "#00aeef" : "currentColor"}" stroke="${v === 2 ? "none" : "currentColor"}"/>`, 30, 12) },
    text: { values: [14, 20, 30], def: 1, glyph: v => `<span class="pt-optx" style="font:bold ${8 + v / 3}px ${COMIC}">A</span>` }
  };
  const OPT_OF = { eraser: "eraser", mag: "mag", brush: "brush", air: "air", line: "line", curve: "line", rect: "shape", poly: "shape", ellipse: "shape", rrect: "shape", text: "text" };
  const SHAPES = ["line", "rect", "ellipse", "rrect"];

  const MENU_NAMES = ["File", "Edit", "View", "Image", "Colors", "Help"];

  function init({ el, close }) {
    const root = $(".pt", el), area = $(".pt-area", el), stage = $(".pt-stage", el);
    const cv = $(".pt-canvas", el), ov = $(".pt-overlay", el), tx = $(".pt-text", el);
    const ctx = cv.getContext("2d", { willReadFrequently: true }), octx = ov.getContext("2d");
    const hintEl = $(".pt-hint", el), xyEl = $(".pt-xy", el), sizeEl = $(".pt-size", el), optsEl = $(".pt-opts", el);

    const S = { tool: "pencil", prev: "pencil", fg: INK.k, bg: "#ffffff", zoom: 1, opt: {} };
    for (const k in OPTS) S.opt[k] = OPTS[k].def;
    const undo = [];
    let drag = null, sel = null, poly = null, curve = null, text = null, airTimer = null, menu = null;
    let lastUp = { t: 0, x: -99, y: -99 };

    /* canvas sized to the visible area when the window opens (like a fresh "untitled") */
    const W = Math.max(240, Math.min(1600, (area.clientWidth || 500) - 10));
    const H = Math.max(180, Math.min(1200, (area.clientHeight || 340) - 10));
    cv.width = ov.width = W;
    cv.height = ov.height = H;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    const val = g => OPTS[g].values[S.opt[g]];
    const inside = p => p.x >= 0 && p.y >= 0 && p.x < W && p.y < H;
    const pos = e => { const r = ov.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / S.zoom), y: Math.floor((e.clientY - r.top) / S.zoom) }; };
    const hex = (r, g, b) => "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
    const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    function setZoom(z) {
      S.zoom = z;
      for (const c of [cv, ov]) { c.style.width = W * z + "px"; c.style.height = H * z + "px"; }
      stage.style.width = W * z + "px";
      stage.style.height = H * z + "px";
      if (text) placeText();
    }
    function zoomAt(p, z) {
      setZoom(z);
      area.scrollLeft = p.x * z - area.clientWidth / 2;
      area.scrollTop = p.y * z - area.clientHeight / 2;
    }
    setZoom(1);

    function snapshot() { undo.push(ctx.getImageData(0, 0, W, H)); if (undo.length > 20) undo.shift(); }
    function doUndo() {
      cancelText();
      poly = null; curve = null; drag = null; sel = null;
      if (undo.length) ctx.putImageData(undo.pop(), 0, 0);
      paintOverlay();
    }

    /* ---------- drawing primitives ---------- */
    function bresenham(a, b, plot) {
      let x0 = a.x, y0 = a.y; const x1 = b.x, y1 = b.y;
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        plot(x0, y0);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    function stamp(tool, x, y, col) {
      ctx.fillStyle = col;
      if (tool === "pencil") ctx.fillRect(x, y, 1, 1);
      else if (tool === "eraser") { const s = val("eraser"); ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s); }
      else if (tool === "brush") {
        const [shape, s] = val("brush");
        if (shape === "s" || s <= 2) ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s);
        else { ctx.beginPath(); ctx.arc(x + .5, y + .5, s / 2, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    function spray(p, col) {
      const r = val("air");
      ctx.fillStyle = col;
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2, d = r * Math.sqrt(Math.random());
        ctx.fillRect(Math.round(p.x + Math.cos(a) * d), Math.round(p.y + Math.sin(a) * d), 1, 1);
      }
    }
    function flood(x, y, col) {
      const img = ctx.getImageData(0, 0, W, H), d = img.data, [r, g, b] = rgb(col);
      const i0 = (y * W + x) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2];
      if (Math.abs(tr - r) + Math.abs(tg - g) + Math.abs(tb - b) < 3) return;
      const TOL = 60; // swallows anti-aliased edges
      const match = k => { const i = k * 4; return Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= TOL; };
      const seen = new Uint8Array(W * H), stack = [x, y];
      while (stack.length) {
        const py = stack.pop(), px = stack.pop();
        let xl = px; while (xl >= 0 && !seen[py * W + xl] && match(py * W + xl)) xl--;
        let xr = px; while (xr < W && !seen[py * W + xr] && match(py * W + xr)) xr++;
        for (let xi = xl + 1; xi < xr; xi++) {
          const k = py * W + xi, i = k * 4;
          seen[k] = 1; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
          for (const ny of [py - 1, py + 1]) if (ny >= 0 && ny < H && !seen[ny * W + xi] && match(ny * W + xi)) stack.push(xi, ny);
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    function rrectPath(p, x, y, w, hh, r) {
      p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + hh, r); p.arcTo(x + w, y + hh, x, y + hh, r);
      p.arcTo(x, y + hh, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
    }
    function constrain(a, p, tool) {
      const dx = p.x - a.x, dy = p.y - a.y;
      if (tool === "line") {
        const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy);
        return { x: Math.round(a.x + Math.cos(ang) * len), y: Math.round(a.y + Math.sin(ang) * len) };
      }
      const s = Math.max(Math.abs(dx), Math.abs(dy));
      return { x: a.x + Math.sign(dx || 1) * s, y: a.y + Math.sign(dy || 1) * s };
    }
    /* shapes use the Line width option for their border, and the fill-style option */
    function drawShape(c, tool, a, b, col1, col2) {
      const lw = val("line"), style = val("shape"), off = lw % 2 ? .5 : 0;
      c.save();
      c.lineWidth = lw; c.strokeStyle = col1; c.fillStyle = style === 2 ? col1 : col2;
      if (tool === "line") {
        if (lw === 1) { c.fillStyle = col1; bresenham(a, b, (x, y) => c.fillRect(x, y, 1, 1)); }
        else { c.lineCap = "round"; c.beginPath(); c.moveTo(a.x + off, a.y + off); c.lineTo(b.x + off, b.y + off); c.stroke(); }
        c.restore();
        return;
      }
      const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), hh = Math.abs(b.y - a.y);
      const p = new Path2D();
      if (tool === "rect") p.rect(x + off, y + off, w, hh);
      else if (tool === "rrect") rrectPath(p, x + off, y + off, w, hh, Math.min(12, w / 2, hh / 2));
      else if (tool === "ellipse") p.ellipse(x + w / 2 + off, y + hh / 2 + off, Math.max(.5, w / 2), Math.max(.5, hh / 2), 0, 0, Math.PI * 2);
      if (style > 0) c.fill(p);
      if (style < 2) c.stroke(p);
      c.restore();
    }
    function drawPoly(c, pts, col1, col2, closed) {
      const lw = val("line"), style = closed ? val("shape") : 0, off = lw % 2 ? .5 : 0;
      c.save();
      c.lineWidth = lw; c.lineJoin = "round"; c.strokeStyle = col1; c.fillStyle = style === 2 ? col1 : col2;
      const p = new Path2D();
      pts.forEach((q, i) => i ? p.lineTo(q.x + off, q.y + off) : p.moveTo(q.x + off, q.y + off));
      if (closed) p.closePath();
      if (style > 0) c.fill(p);
      if (style < 2) c.stroke(p);
      c.restore();
    }
    function drawCurve(c, cu) {
      const lw = val("line"), off = lw % 2 ? .5 : 0;
      c.save();
      c.lineWidth = lw; c.lineCap = "round"; c.strokeStyle = cu.col;
      c.beginPath();
      c.moveTo(cu.a.x + off, cu.a.y + off);
      if (cu.k1) c.bezierCurveTo(cu.k1.x + off, cu.k1.y + off, cu.k2.x + off, cu.k2.y + off, cu.b.x + off, cu.b.y + off);
      else c.lineTo(cu.b.x + off, cu.b.y + off);
      c.stroke();
      c.restore();
    }

    /* ---------- overlay: previews, selection marquee, floating selection ---------- */
    function paintOverlay() {
      octx.clearRect(0, 0, W, H);
      if (drag && drag.shape) drawShape(octx, S.tool, drag.a, drag.b, drag.c1, drag.c2);
      if (poly) drawPoly(octx, poly.pts, poly.c1, poly.c2, false);
      if (curve) drawCurve(octx, curve);
      octx.save();
      octx.setLineDash([3, 3]);
      octx.strokeStyle = "#000";
      octx.lineWidth = 1;
      if (sel) {
        if (sel.float) octx.drawImage(sel.float, sel.x, sel.y);
        if (sel.path && !sel.float) { octx.beginPath(); sel.path.forEach((q, i) => i ? octx.lineTo(q.x + .5, q.y + .5) : octx.moveTo(q.x + .5, q.y + .5)); octx.closePath(); octx.stroke(); }
        else octx.strokeRect(sel.x + .5, sel.y + .5, sel.w - 1, sel.h - 1);
      }
      if (drag && drag.lasso) { octx.beginPath(); drag.pts.forEach((q, i) => i ? octx.lineTo(q.x + .5, q.y + .5) : octx.moveTo(q.x + .5, q.y + .5)); octx.stroke(); }
      if (drag && (drag.selNew || drag.textBox)) {
        const x = Math.min(drag.a.x, drag.b.x), y = Math.min(drag.a.y, drag.b.y);
        octx.strokeRect(x + .5, y + .5, Math.abs(drag.b.x - drag.a.x), Math.abs(drag.b.y - drag.a.y));
      }
      octx.restore();
    }

    /* ---------- selections ---------- */
    function lift() {
      snapshot();
      const f = document.createElement("canvas");
      f.width = sel.w; f.height = sel.h;
      const fc = f.getContext("2d");
      if (sel.path) {
        const local = new Path2D(), global = new Path2D();
        sel.path.forEach((q, i) => { const fn = i ? "lineTo" : "moveTo"; local[fn](q.x - sel.x + .5, q.y - sel.y + .5); global[fn](q.x + .5, q.y + .5); });
        local.closePath(); global.closePath();
        fc.save(); fc.clip(local); fc.drawImage(cv, -sel.x, -sel.y); fc.restore();
        ctx.fillStyle = S.bg; ctx.fill(global);
      } else {
        fc.drawImage(cv, -sel.x, -sel.y);
        ctx.fillStyle = S.bg; ctx.fillRect(sel.x, sel.y, sel.w, sel.h);
      }
      sel.float = f;
      sel.path = null;
    }
    function commitSel() {
      if (sel && sel.float) ctx.drawImage(sel.float, sel.x, sel.y);
      sel = null;
      paintOverlay();
    }
    function deleteSel() {
      if (!sel) return;
      if (!sel.float) {
        snapshot();
        ctx.fillStyle = S.bg;
        if (sel.path) { const p = new Path2D(); sel.path.forEach((q, i) => i ? p.lineTo(q.x + .5, q.y + .5) : p.moveTo(q.x + .5, q.y + .5)); p.closePath(); ctx.fill(p); }
        else ctx.fillRect(sel.x, sel.y, sel.w, sel.h);
      }
      sel = null;
      paintOverlay();
    }
    function selectAll() { commitAll(); setTool("select"); sel = { x: 0, y: 0, w: W, h: H }; paintOverlay(); }
    function clampBox(x0, y0, x1, y1) {
      const x = Math.max(0, Math.min(x0, x1)), y = Math.max(0, Math.min(y0, y1));
      const x2 = Math.min(W, Math.max(x0, x1) + 1), y2 = Math.min(H, Math.max(y0, y1) + 1);
      return { x, y, w: x2 - x, h: y2 - y };
    }

    /* ---------- text ---------- */
    function placeText() {
      const z = S.zoom;
      Object.assign(tx.style, { left: text.x * z + "px", top: text.y * z + "px", width: text.w * z + "px", height: text.h * z + "px", fontSize: text.size * z + "px", color: S.fg });
    }
    function openText(a, b) {
      const size = val("text");
      text = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.max(Math.abs(b.x - a.x), 140), h: Math.max(Math.abs(b.y - a.y), Math.round(size * 1.6)), size };
      text.w = Math.min(text.w, W - text.x);
      placeText();
      tx.value = "";
      tx.hidden = false;
      tx.focus();
    }
    function cancelText() { if (text) { tx.hidden = true; text = null; } }
    function commitText() {
      if (!text) return;
      const v = tx.value;
      if (v.trim()) {
        snapshot();
        ctx.save();
        ctx.fillStyle = S.fg;
        ctx.font = `${text.size}px ${COMIC}`;
        ctx.textBaseline = "top";
        const lh = Math.round(text.size * 1.25);
        let y = text.y + 1;
        for (const para of v.split("\n")) {
          let line = "";
          for (const word of para.split(" ")) {
            const test = line ? line + " " + word : word;
            if (line && ctx.measureText(test).width > text.w - 2) { ctx.fillText(line, text.x + 1, y); y += lh; line = word; }
            else line = test;
          }
          ctx.fillText(line, text.x + 1, y);
          y += lh;
        }
        ctx.restore();
      }
      cancelText();
    }

    /* ---------- finishing in-progress work ---------- */
    function finishPoly() {
      if (!poly) return;
      const pts = poly.pts.filter((q, i, a) => i === 0 || dist(q, a[i - 1]) > 1);
      if (pts.length >= 2) { snapshot(); drawPoly(ctx, pts, poly.c1, poly.c2, pts.length > 2); }
      poly = null;
      paintOverlay();
    }
    function finishCurve() {
      if (curve && dist(curve.a, curve.b) > 0) { snapshot(); drawCurve(ctx, curve); }
      curve = null;
      paintOverlay();
    }
    function commitAll() { commitText(); commitSel(); finishPoly(); finishCurve(); drag = null; }

    /* ---------- toolbox, options, colours ---------- */
    const toolBtns = $$(".pt-tool", el);
    function setTool(id) {
      if (id !== S.tool) {
        if (id === "picker") S.prev = S.tool;
        commitAll();
      }
      S.tool = id;
      toolBtns.forEach(b => { const on = b.dataset.tool === id; b.classList.toggle("pressed", on); b.setAttribute("aria-pressed", on); });
      hintEl.textContent = TOOL[id].hint;
      ov.style.cursor = id === "text" ? "text" : id === "mag" ? "zoom-in" : "crosshair";
      ov.style.touchAction = id === "mag" ? "pan-x pan-y" : "none";
      renderOpts();
    }
    function renderOpts() {
      const g = OPT_OF[S.tool];
      optsEl.classList.toggle("grid", !!(g && OPTS[g].grid));
      if (!g) { optsEl.innerHTML = ""; return; }
      optsEl.innerHTML = OPTS[g].values.map((v, i) => `<button class="pt-opt${S.opt[g] === i ? " on" : ""}" data-i="${i}" aria-pressed="${S.opt[g] === i}" aria-label="${esc(g)} option ${i + 1}">${OPTS[g].glyph(v)}</button>`).join("");
    }
    optsEl.addEventListener("click", e => {
      const b = e.target.closest(".pt-opt");
      if (!b) return;
      const g = OPT_OF[S.tool];
      S.opt[g] = +b.dataset.i;
      renderOpts();
      $(`.pt-opt[data-i="${b.dataset.i}"]`, optsEl).focus();
      if (g === "mag") setZoom(val("mag"));
      paintOverlay();
    });
    toolBtns.forEach(b => {
      b.addEventListener("click", () => setTool(b.dataset.tool));
      b.addEventListener("pointerenter", () => { hintEl.textContent = TOOL[b.dataset.tool].hint; });
      b.addEventListener("pointerleave", () => { hintEl.textContent = TOOL[S.tool].hint; });
    });
    function showColors() {
      $(".pt-current .fg", el).style.background = S.fg;
      $(".pt-current .bg", el).style.background = S.bg;
      if (text) tx.style.color = S.fg;
    }
    const swap = () => { [S.fg, S.bg] = [S.bg, S.fg]; showColors(); };
    $(".pt-current", el).addEventListener("click", swap);
    const pal = $(".pt-palette", el);
    pal.addEventListener("click", e => { const b = e.target.closest(".pt-sw"); if (b) { S.fg = b.dataset.c; showColors(); } });
    pal.addEventListener("contextmenu", e => { const b = e.target.closest(".pt-sw"); if (b) { e.preventDefault(); S.bg = b.dataset.c; showColors(); } });

    /* ---------- pointer input on the canvas ---------- */
    ov.addEventListener("contextmenu", e => e.preventDefault());
    ov.addEventListener("pointerdown", e => {
      if (e.button === 1 || e.button > 2) return;
      closeMenu();
      const p = pos(e), right = e.button === 2;
      const c1 = right ? S.bg : S.fg, c2 = right ? S.fg : S.bg, t = S.tool;
      if (t === "mag" && e.pointerType === "touch") { /* allow panning, act on tap below */ }
      else e.preventDefault();
      try { ov.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (t !== "text" && text) commitText();
      switch (t) {
        case "pencil": case "brush": case "eraser": {
          snapshot();
          const col = t === "eraser" ? S.bg : c1;
          drag = { free: true, last: p, col };
          stamp(t, p.x, p.y, col);
          break;
        }
        case "air":
          snapshot();
          drag = { air: true, p, col: c1 };
          spray(p, c1);
          clearInterval(airTimer);
          airTimer = setInterval(() => drag && drag.air && spray(drag.p, drag.col), 30);
          break;
        case "fill":
          if (inside(p)) { snapshot(); flood(p.x, p.y, c1); }
          break;
        case "picker":
          if (inside(p)) {
            const d = ctx.getImageData(p.x, p.y, 1, 1).data;
            if (right) S.bg = hex(d[0], d[1], d[2]); else S.fg = hex(d[0], d[1], d[2]);
            showColors();
            setTool(S.prev);
          }
          break;
        case "mag":
          drag = { mag: true, a: p, sx: e.clientX, sy: e.clientY };
          break;
        case "line": case "rect": case "ellipse": case "rrect":
          drag = { shape: true, a: p, b: p, c1, c2 };
          break;
        case "curve":
          if (!curve) { curve = { a: p, b: p, k1: null, k2: null, phase: 0, col: c1 }; drag = { curveA: true }; }
          else { drag = { curveK: true }; setCurveCtrl(p); }
          paintOverlay();
          break;
        case "poly":
          if (!poly) poly = { pts: [p, { ...p }], c1, c2 };
          else poly.pts.push({ ...p });
          drag = { poly: true };
          paintOverlay();
          break;
        case "text":
          if (text) { commitText(); break; }
          drag = { textBox: true, a: p, b: p };
          break;
        case "free": case "select":
          if (sel && p.x >= sel.x && p.x < sel.x + sel.w && p.y >= sel.y && p.y < sel.y + sel.h) {
            if (!sel.float) lift();
            drag = { selMove: true, s: p, ox: sel.x, oy: sel.y };
          } else {
            commitSel();
            drag = t === "select" ? { selNew: true, a: p, b: p } : { lasso: true, pts: [p] };
          }
          paintOverlay();
          break;
      }
    });
    function setCurveCtrl(p) {
      if (curve.phase <= 1) { curve.k1 = { ...p }; curve.k2 = { ...p }; } else curve.k2 = { ...p };
    }
    ov.addEventListener("pointermove", e => {
      const p = pos(e);
      xyEl.textContent = inside(p) ? p.x + "," + p.y : "";
      if (!drag) return;
      if (drag.free) {
        bresenham(drag.last, p, (x, y) => stamp(S.tool, x, y, drag.col));
        drag.last = p;
      } else if (drag.air) drag.p = p;
      else if (drag.shape) {
        drag.b = e.shiftKey ? constrain(drag.a, p, S.tool) : p;
        sizeEl.textContent = Math.abs(drag.b.x - drag.a.x) + "x" + Math.abs(drag.b.y - drag.a.y);
        paintOverlay();
      } else if (drag.curveA) { curve.b = p; paintOverlay(); }
      else if (drag.curveK) { setCurveCtrl(p); paintOverlay(); }
      else if (drag.poly) { poly.pts[poly.pts.length - 1] = p; paintOverlay(); }
      else if (drag.textBox || drag.selNew) {
        drag.b = p;
        sizeEl.textContent = Math.abs(p.x - drag.a.x) + "x" + Math.abs(p.y - drag.a.y);
        paintOverlay();
      } else if (drag.lasso) { drag.pts.push(p); paintOverlay(); }
      else if (drag.selMove) { sel.x = drag.ox + p.x - drag.s.x; sel.y = drag.oy + p.y - drag.s.y; paintOverlay(); }
    });
    const up = e => {
      if (!drag) return;
      const p = pos(e), d = drag;
      drag = null;
      sizeEl.textContent = "";
      if (d.air) clearInterval(airTimer);
      if (d.mag) {
        // a tap/click zooms; a touch drag just pans the area
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8) zoomAt(d.a, S.zoom === 1 ? Math.max(2, val("mag")) : 1);
      } else if (d.shape) {
        if (dist(d.a, d.b) > 0 || S.tool === "line") { snapshot(); drawShape(ctx, S.tool, d.a, d.b, d.c1, d.c2); }
      } else if (d.curveA) {
        if (dist(curve.a, curve.b) === 0) curve = null; else curve.phase = 1;
      } else if (d.curveK) {
        if (curve.phase === 1) curve.phase = 2; else finishCurve();
      } else if (d.poly) {
        const pts = poly.pts, quick = Date.now() - lastUp.t < 400 && dist(p, lastUp) < 6;
        if (pts.length > 2 && (quick || (pts.length > 3 && dist(p, pts[0]) < 5))) finishPoly();
      } else if (d.textBox) openText(d.a, d.b);
      else if (d.selNew) {
        const b = clampBox(d.a.x, d.a.y, d.b.x, d.b.y);
        sel = b.w > 1 && b.h > 1 ? b : null;
      } else if (d.lasso) {
        const xs = d.pts.map(q => q.x), ys = d.pts.map(q => q.y);
        const b = clampBox(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
        sel = d.pts.length > 2 && b.w > 1 && b.h > 1 ? { ...b, path: d.pts } : null;
      }
      lastUp = { t: Date.now(), x: p.x, y: p.y };
      paintOverlay();
    };
    ov.addEventListener("pointerup", up);
    ov.addEventListener("pointercancel", up);
    ov.addEventListener("dblclick", () => { if (poly) finishPoly(); });
    ov.addEventListener("pointerleave", () => { xyEl.textContent = ""; });

    /* ---------- menus ---------- */
    function newImage() { commitAll(); snapshot(); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); paintOverlay(); }
    function clearImage() { commitAll(); snapshot(); ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H); paintOverlay(); }
    function flip(hz) {
      commitAll(); snapshot();
      const t = document.createElement("canvas"); t.width = W; t.height = H; t.getContext("2d").drawImage(cv, 0, 0);
      ctx.save(); ctx.setTransform(hz ? -1 : 1, 0, 0, hz ? 1 : -1, hz ? W : 0, hz ? 0 : H); ctx.drawImage(t, 0, 0); ctx.restore();
    }
    function saveAs() {
      commitAll();
      const a = document.createElement("a");
      a.download = "untitled.png";
      a.href = cv.toDataURL("image/png");
      document.body.append(a); a.click(); a.remove();
    }
    const MENUS = {
      File: [["New", "", newImage], ["Save As…", "", saveAs], null, ["Exit", "", () => close()]],
      Edit: [["Undo", "Ctrl+Z", doUndo], null, ["Select All", "Ctrl+A", selectAll], ["Clear Selection", "Del", deleteSel]],
      View: [["Normal Size", "", () => setZoom(1)], ["Large Size", "", () => zoomAt({ x: W / 2, y: H / 2 }, 4)]],
      Image: [["Flip Horizontal", "", () => flip(true)], ["Flip Vertical", "", () => flip(false)], null, ["Clear Image", "", clearImage]],
      Colors: [["Swap Colors", "", swap], ["Edit Colors…", "", () => wm.dialog({ title: "Edit Colors", icon: "i-err", message: "Only cyan, magenta, yellow and black are installed.<br>For more colours, please insert Disk 2." })]],
      Help: [["About Illustrator", "", () => wm.dialog({ title: "About Illustrator", icon: "i-info", message: "Illustrator 98 for FINAL_final, Issue 02.<br>Every masterpiece starts as untitled.png." })]]
    };
    function closeMenu() {
      if (!menu) return;
      menu.dd.remove();
      menu.btn.setAttribute("aria-expanded", "false");
      menu = null;
    }
    function openMenu(btn, focusFirst) {
      closeMenu();
      const items = MENUS[btn.dataset.m];
      const dd = h(`<div class="pt-dd" role="menu">${items.map((it, i) => it ? `<button role="menuitem" data-i="${i}"><span>${esc(it[0])}</span><span>${esc(it[1])}</span></button>` : '<hr class="etched">').join("")}</div>`);
      dd.style.left = btn.offsetLeft + "px";
      dd.style.top = btn.offsetTop + btn.offsetHeight + "px";
      root.append(dd);
      btn.setAttribute("aria-expanded", "true");
      menu = { dd, btn };
      dd.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const fn = items[+b.dataset.i][2]; closeMenu(); btn.focus(); fn(); });
      dd.addEventListener("keydown", e => {
        const bs = $$("button", dd), i = bs.indexOf(document.activeElement);
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(); btn.focus(); }
        else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bs[(i + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); }
        else if (e.key === "Tab") closeMenu();
      });
      if (focusFirst) $("button", dd).focus();
    }
    $$(".pt-menu > button", el).forEach(b => {
      b.addEventListener("click", e => { if (menu && menu.btn === b) closeMenu(); else openMenu(b, e.detail === 0); });
      b.addEventListener("pointerenter", () => { if (menu && menu.btn !== b) openMenu(b, false); });
    });
    const outside = e => { if (menu && !e.target.closest(".pt-dd, .pt-menu")) closeMenu(); };
    document.addEventListener("pointerdown", outside, true);

    /* ---------- keyboard ---------- */
    el.addEventListener("keydown", e => {
      if (e.target === tx) {
        if (e.key === "Escape") { e.preventDefault(); cancelText(); }
        return;
      }
      if (e.target.closest(".pt-dd")) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === "z") { e.preventDefault(); doUndo(); }
      else if (mod && k === "a") { e.preventDefault(); selectAll(); }
      else if ((e.key === "Delete" || e.key === "Backspace") && sel) { e.preventDefault(); deleteSel(); }
      else if (e.key === "Escape" && (poly || curve || sel || drag || menu)) {
        e.preventDefault();
        closeMenu(); poly = null; curve = null; drag = null; commitSel(); paintOverlay();
      }
    });
    // clicking outside the text box (but inside the window) places the text
    el.addEventListener("pointerdown", e => { if (text && e.target !== tx && !e.target.closest(".pt-area")) commitText(); });

    showColors();
    setTool("pencil");

    return () => { clearInterval(airTimer); document.removeEventListener("pointerdown", outside, true); };
  }

  FF.apps = FF.apps || {};
  FF.apps.paint = () => {
    let cleanup = null;
    wm.open({
      id: "paint", title: "untitled - Illustrator", icon: "i-paint", width: 660, height: 520, minWidth: 300, minHeight: 320,
      body: `<div class="pt">
        <div class="menubar pt-menu" role="menubar">${MENU_NAMES.map(n => `<button role="menuitem" aria-haspopup="true" aria-expanded="false" data-m="${n}"><u>${n[0]}</u>${n.slice(1)}</button>`).join("")}</div>
        <div class="pt-main">
          <div class="pt-side">
            <div class="pt-tools" role="toolbar" aria-label="Tools">
              ${TOOLS.map(t => `<button class="btn pt-tool" data-tool="${t.id}" aria-label="${esc(t.label)}" title="${esc(t.label)}" aria-pressed="false">${svg(t.ic)}</button>`).join("")}
            </div>
            <div class="pt-opts" role="group" aria-label="Tool options"></div>
          </div>
          <div class="pt-area">
            <div class="pt-stage">
              <canvas class="pt-canvas" aria-label="Drawing canvas" role="img"></canvas>
              <canvas class="pt-overlay" aria-hidden="true"></canvas>
              <textarea class="pt-text" hidden spellcheck="false" aria-label="Text"></textarea>
            </div>
          </div>
        </div>
        <div class="pt-colors">
          <button class="pt-current" aria-label="Swap foreground and background colours" title="Swap colours"><span class="bg"></span><span class="fg"></span></button>
          <div class="pt-palette" role="group" aria-label="Colours">
            ${PALETTE.map(col => col.map(c => `<button class="pt-sw" data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join("")).join("")}
          </div>
        </div>
        <div class="statusbar"><span class="pt-hint"></span><span class="pt-xy"></span><span class="pt-size"></span></div>
      </div>`,
      onInit(api) { cleanup = init(api); },
      onClose() { if (cleanup) cleanup(); }
    });
  };
})();
