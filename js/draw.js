// Drawing letters: finished forms from their traced strokes, moving ones from matched pairs of points.
export function drawGlyph(c, g, x, y, size, pen, colour, rot = 0) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(size, size);
  c.lineWidth = pen / size; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = colour;
  c.stroke(g.path);
  for (const [a, b] of g.dots) { c.beginPath(); c.arc(a, b, pen / size * 0.62, 0, 7); c.fill(); }
  c.restore();
}

export function drawMorph(c, m, t, x, y, size, pen, colour, rot = 0) {
  const P = m.P, n = P.length / 6, u = 1 - t;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(size, size);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = colour;
  const X = (i) => P[i * 6] * u + P[i * 6 + 2] * t, Y = (i) => P[i * 6 + 1] * u + P[i * 6 + 3] * t, W = (i) => P[i * 6 + 4] * u + P[i * 6 + 5] * t;
  c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(X(i), Y(i)); c.fill('nonzero');
  let i = 0;
  while (i < n) {                                   // runs of equal pen pressure become one stroke
    const w = Math.min(W(i), W((i + 1) % n)); let j = i;
    while (j + 1 < n && Math.abs(Math.min(W(j + 1), W((j + 2) % n)) - w) < 1e-3) j++;
    if (w > 0.06) {
      c.lineWidth = pen / size * w; c.beginPath(); c.moveTo(X(i), Y(i));
      for (let k = i + 1; k <= j + 1; k++) c.lineTo(X(k % n), Y(k % n));
      c.stroke();
    }
    i = j + 1;
  }
  c.restore();
}

export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
