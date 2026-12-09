/**
 * Static triangle figures (recall rows, checkpoint cards, the inspection board, the labelling task):
 * the same geometry as the live canvas, drawn once from a spec. Side lengths, angles, ticks and the
 * right-angle square are all computed from the shape, never typed in.
 *
 * drawTriangleGroup draws into an SVG <g> at given corners (the live canvas uses it for its example rows);
 * buildTriangleFigure fits a spec into a box and wraps the group in its own <svg> (cards).
 */
import { cmPointsFromSpec, layoutFromSpec, measure, formatDeg, PX_PER_CM } from './triangle-model.js';
import { svgEl, fmt, sideLabelPoint, arcPath, squarePoints, tickSegment, outwardNormal, cornerFrame, valueHues } from './triangle-draw.js';

const MAX_SCALE = PX_PER_CM * 0.78;     // small shapes are never blown up past this

/** Where an angle's value sits inside its corner: along the bisector, clear of both sides and of the arc. */
export function insideLabelPoint(vertices, i, { radius, fontSize }) {
  const { bisector, theta } = cornerFrame(vertices, i);
  const clear = (fontSize * 1.05) / Math.max(0.2, Math.sin(theta / 2));       // half the text kept off both sides
  const distance = Math.max(radius + fontSize * 0.95, clear);
  return [vertices[i][0] + bisector[0] * distance, vertices[i][1] + bisector[1] * distance];
}

/**
 * Small or flat triangles can put two angle values on top of each other (a 60° beside the 90° of a short right
 * triangle, the 40° under a shallow 110°). Then the larger angle's value moves just outside its corner: above an
 * upper corner, or level with a lower corner beside it (never down into the name tag under the figure).
 * `points` is updated in place.
 */
function placeClearOfEachOther(vertices, points, texts, degrees, fontSize) {
  const half = (i) => [texts[i].length * fontSize * 0.29 + 3, fontSize * 0.5 + 2];
  const overlap = (i, j) => {
    const [wi, hi] = half(i);
    const [wj, hj] = half(j);
    return Math.abs(points[i][0] - points[j][0]) < wi + wj && Math.abs(points[i][1] - points[j][1]) < hi + hj;
  };
  for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) {
    if (!overlap(i, j)) continue;
    const k = degrees[i] >= degrees[j] ? i : j;
    const { bisector } = cornerFrame(vertices, k);
    const [w, h] = half(k);
    const [vx, vy] = vertices[k];
    if (bisector[1] < -0.2) {
      // a lower corner (its inside opens upward), so outside is below it: stay level and step out sideways
      const side = bisector[0] > 0 ? -1 : 1;
      points[k] = [vx + side * (w + 14), vy - h * 0.2];
    } else {
      // an upper or side corner: straight out past the vertex (the bisector points inside)
      points[k] = [vx - bisector[0] * (w + 10), vy - bisector[1] * (h + 12)];
    }
  }
}

/**
 * Draws a triangle at `vertices` (px) into a new <g>.
 * Options: labels 'sides' | 'angles' | 'both' | null; ticks; arcs (corner wedges); square (the right-angle mark);
 * stroke (line width); labelSize; radius (corner mark size); pxPerCm (the cm the lengths are read in);
 * highlight: 'equal' | 'right' | 'obtuse' | 'acute' (the defining sides / angles drawn stronger).
 */
export function drawTriangleGroup(vertices, { labels = null, ticks = false, arcs = false, square = true, stroke = 6, labelSize = 22, radius = 34, pxPerCm = PX_PER_CM, highlight = null, className = '' } = {}) {
  const m = measure(vertices, pxPerCm);
  const g = svgEl('g', { class: `ws-figure-group ${className}`.trim() });
  const angleHue = valueHues(m.shownDeg);
  const sideHue = valueHues(m.shownCm);
  const showSides = labels === 'sides' || labels === 'both';
  const showAngles = labels === 'angles' || labels === 'both';

  // Corner marks UNDER the sides: a slice rimmed by its arc, or the right-angle square.
  const corners = svgEl('g', { class: 'ws-figure__marks' });
  for (let i = 0; i < 3; i += 1) {
    const isRight = m.rightAt === i;
    const strong = (highlight === 'right' && isRight) || (highlight === 'obtuse' && m.obtuseAt === i) || highlight === 'acute';
    const tint = `ws-corner--${m.obtuseAt === i ? 'obtuse' : angleHue[i]}${strong ? ' is-strong' : ''}`;
    if (square && isRight && (arcs || showAngles)) {
      const sq = squarePoints(vertices, i, radius * 0.72).split(' ');
      corners.appendChild(svgEl('path', { d: `M ${fmt(vertices[i][0])} ${fmt(vertices[i][1])} L ${sq.join(' L ')} Z`, class: `ws-figure__wedge ${tint}` }));
      corners.appendChild(svgEl('polyline', { points: sq.join(' '), class: `ws-figure__square ${tint}` }));
    } else if (arcs) {
      const arc = arcPath(vertices, i, radius);
      corners.appendChild(svgEl('path', { d: `M ${fmt(vertices[i][0])} ${fmt(vertices[i][1])} L ${arc.slice(2)} Z`, class: `ws-figure__wedge ${tint}` }));
      corners.appendChild(svgEl('path', { d: arc, class: `ws-figure__arc ${tint}` }));
    }
  }
  g.appendChild(corners);

  const sides = svgEl('g', { class: 'ws-figure__sides' });
  for (let i = 0; i < 3; i += 1) {
    const [x1, y1] = vertices[i];
    const [x2, y2] = vertices[(i + 1) % 3];
    const attrs = { x1: fmt(x1), y1: fmt(y1), x2: fmt(x2), y2: fmt(y2), 'data-index': i };
    const strong = highlight === 'equal' && m.equalSides[i];
    sides.append(
      svgEl('line', { ...attrs, class: 'ws-figure__edge', style: `stroke-width:${fmt(stroke + 3)}` }),
      svgEl('line', { ...attrs, class: `ws-figure__body${strong ? ' is-strong' : ''}`, style: `stroke-width:${fmt(stroke)}` }),
    );
  }
  g.appendChild(sides);

  const marks = svgEl('g', { class: 'ws-figure__ticks' });
  if (ticks) {
    m.equalSides.forEach((equal, i) => {
      if (equal) marks.appendChild(svgEl('line', { ...tickSegment(vertices, i, Math.max(7, stroke * 1.3)), class: 'ws-figure__tick', style: `stroke-width:${fmt(Math.max(2.5, stroke * 0.55))}` }));
    });
  }
  g.appendChild(marks);
  for (let i = 0; i < 3; i += 1) {
    const [x, y] = vertices[i];
    g.appendChild(svgEl('circle', { cx: fmt(x), cy: fmt(y), r: fmt(Math.max(3.5, stroke * 0.75)), class: 'ws-figure__node' }));
  }
  if (showSides) {
    for (let i = 0; i < 3; i += 1) {
      // Clear of the line and its tick whichever way the side runs: the gap grows by half the text's
      // extent along the side's normal (its width on an upright side, its height on a flat one).
      const text = m.shownCm[i];
      const n = outwardNormal(vertices, i);
      const gap = stroke + 8 + Math.abs(n[0]) * (text.length * labelSize * 0.29) + Math.abs(n[1]) * (labelSize * 0.55);
      const [x, y] = sideLabelPoint(vertices, i, gap);
      g.appendChild(svgEl('text', { x: fmt(x), y: fmt(y), 'data-index': i, class: `ws-figure__label ws-figure__label--side ws-sidehue--${sideHue[i]}`, style: `font-size:${labelSize}px` }, [document.createTextNode(text)]));
    }
  }
  if (showAngles) {
    // Inside the corner, along its bisector (QA row 25: the values sit inside the triangle).
    const texts = [0, 1, 2].map((i) => formatDeg(m.shownDeg[i]));
    const points = [0, 1, 2].map((i) => insideLabelPoint(vertices, i, { radius: (arcs || (square && m.rightAt === i)) ? radius : 0, fontSize: labelSize }));
    placeClearOfEachOther(vertices, points, texts, m.shownDeg, labelSize);
    for (let i = 0; i < 3; i += 1) {
      const [x, y] = points[i];
      g.appendChild(svgEl('text', { x: fmt(x), y: fmt(y), 'data-index': i, class: `ws-figure__label ws-figure__label--angle ws-corner--${m.obtuseAt === i ? 'obtuse' : angleHue[i]}`, style: `font-size:${labelSize}px` }, [document.createTextNode(texts[i])]));
    }
  }
  return { group: g, vertices, measured: m };
}

/** A spec placed at a given size: corners in px around (cx, cy), and the scale used. */
export function placeSpec(spec, { cx, cy, pxPerCm }) {
  return layoutFromSpec(spec, { cx, cy, pxPerCm });
}

/** The scale that fits a spec into a box of `width` x `height` px with `pad` px around it. */
export function fitScale(spec, width, height, pad) {
  const pts = cmPointsFromSpec(spec);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  return Math.min(MAX_SCALE, (width - pad * 2) / spanX, (height - pad * 2) / spanY);
}

/** A figure fitted into its own <svg> of width x height (cards). Options as drawTriangleGroup, plus pad. */
export function buildTriangleFigure(spec, { width = 260, height = 200, pad = 34, ...options } = {}) {
  const labelSize = options.labelSize ?? 22;
  const labelPad = options.labels === 'sides' || options.labels === 'both' ? pad + labelSize * 1.6 : pad;
  const scale = fitScale(spec, width, height, labelPad);
  const vertices = placeSpec(spec, { cx: width / 2, cy: height / 2, pxPerCm: scale });
  const svg = svgEl('svg', { class: 'ws-figure', viewBox: `0 0 ${width} ${height}`, width, height, 'aria-hidden': 'true' });
  const drawn = drawTriangleGroup(vertices, { ...options, pxPerCm: scale });
  svg.appendChild(drawn.group);
  return { svg, vertices, measured: drawn.measured, scale };
}
