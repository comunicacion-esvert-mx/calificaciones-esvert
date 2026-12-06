// Gráficas en SVG (sin librerías). Cada barra lleva su valor escrito, así no depende solo del color.
import { h } from './ui.js';
import * as D from './datos.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v);
  for (const c of kids.flat()) if (c != null && c !== false) e.append(typeof c === 'string' ? document.createTextNode(c) : c);
  return e;
};
const corta = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
const W = 640;

export function figura(titulo, svg, nota) {
  return h('figure', { class: 'graf' }, h('figcaption', {}, titulo), svg, nota && h('small', { class: 'nota' }, nota));
}

// Columnas verticales. datos: [{et, v, cls}]
export function columnas({ datos, max, ref, refTxt, fmt = String, alto = 230, desc }) {
  const m = { t: 24, r: 12, b: 44, l: 12 };
  const iw = W - m.l - m.r, ih = alto - m.t - m.b;
  const top = max || Math.max(1, ...datos.map((d) => d.v));
  const bw = Math.min(70, (iw / datos.length) * 0.6), paso = iw / datos.length;
  const s = sv('svg', { viewBox: `0 0 ${W} ${alto}`, role: 'img', 'aria-label': desc || datos.map((d) => `${d.et}: ${fmt(d.v)}`).join('; '), class: 'svg-graf' });
  s.append(sv('line', { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, class: 'eje' }));
  datos.forEach((d, i) => {
    const x = m.l + paso * i + (paso - bw) / 2, hh = (d.v / top) * ih, y = m.t + ih - hh;
    s.append(sv('rect', { x, y, width: bw, height: Math.max(hh, d.v ? 1 : 0), rx: 3, class: 'b ' + (d.cls || 'b-ok') }),
      sv('text', { x: x + bw / 2, y: y - 6, class: 'val', 'text-anchor': 'middle' }, fmt(d.v)),
      sv('text', { x: x + bw / 2, y: m.t + ih + 16, class: 'et', 'text-anchor': 'middle' }, corta(d.et, paso < 80 ? 10 : 18), sv('title', {}, d.et)));
  });
  if (ref != null) {
    const y = m.t + ih - (ref / top) * ih;
    s.append(sv('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, class: 'ref' }), sv('text', { x: W - m.r, y: y - 4, class: 'et', 'text-anchor': 'end' }, refTxt || ''));
  }
  return s;
}

// Barras horizontales. datos: [{et, v, cls}]
export function barrasH({ datos, max, ref, refTxt, fmt = String, desc }) {
  const fila = 28, m = { t: 8, r: 46, b: ref != null ? 24 : 8, l: 170 };
  const alto = m.t + m.b + fila * datos.length;
  const iw = W - m.l - m.r;
  const top = max || Math.max(1, ...datos.map((d) => d.v));
  const s = sv('svg', { viewBox: `0 0 ${W} ${alto}`, role: 'img', 'aria-label': desc || datos.map((d) => `${d.et}: ${fmt(d.v)}`).join('; '), class: 'svg-graf' });
  s.append(sv('line', { x1: m.l, x2: m.l, y1: m.t, y2: alto - m.b, class: 'eje' }));
  datos.forEach((d, i) => {
    const y = m.t + fila * i, bw = (d.v / top) * iw;
    s.append(sv('text', { x: m.l - 8, y: y + 18, class: 'et', 'text-anchor': 'end' }, corta(d.et, 26), sv('title', {}, d.et)),
      sv('rect', { x: m.l, y: y + 4, width: Math.max(bw, d.v ? 1 : 0), height: 18, rx: 3, class: 'b ' + (d.cls || 'b-ok') }),
      sv('text', { x: m.l + bw + 6, y: y + 18, class: 'val' }, fmt(d.v)));
  });
  if (ref != null) {
    const x = m.l + (ref / top) * iw;
    s.append(sv('line', { x1: x, x2: x, y1: m.t, y2: alto - m.b + 4, class: 'ref' }), sv('text', { x, y: alto - 6, class: 'et', 'text-anchor': 'middle' }, refTxt || ''));
  }
  return s;
}

// Barras apiladas horizontales. datos: [{et, partes:[{v, cls, n}]}]
export function apiladas({ datos, desc }) {
  const fila = 30, m = { t: 8, r: 12, b: 30, l: 90 };
  const alto = m.t + m.b + fila * datos.length;
  const iw = W - m.l - m.r;
  const top = Math.max(1, ...datos.map((d) => d.partes.reduce((a, p) => a + p.v, 0)));
  const s = sv('svg', { viewBox: `0 0 ${W} ${alto}`, role: 'img', 'aria-label': desc || datos.map((d) => `${d.et}: ` + d.partes.map((p) => `${p.v} ${p.n}`).join(', ')).join('; '), class: 'svg-graf' });
  datos.forEach((d, i) => {
    const y = m.t + fila * i;
    let x = m.l;
    s.append(sv('text', { x: m.l - 8, y: y + 19, class: 'et', 'text-anchor': 'end' }, corta(d.et, 14)));
    for (const p of d.partes) {
      const w = (p.v / top) * iw;
      if (!p.v) continue;
      s.append(sv('rect', { x, y: y + 4, width: w, height: 20, class: 'b ' + p.cls }, sv('title', {}, `${p.n}: ${p.v}`)));
      if (w > 18) s.append(sv('text', { x: x + w / 2, y: y + 19, class: 'val dentro t-' + p.cls, 'text-anchor': 'middle' }, String(p.v)));
      x += w;
    }
  });
  const leyenda = [];
  for (const p of datos[0]?.partes || []) leyenda.push(p);
  let lx = m.l;
  for (const p of leyenda) {
    s.append(sv('rect', { x: lx, y: alto - 20, width: 12, height: 12, rx: 2, class: 'b ' + p.cls }), sv('text', { x: lx + 17, y: alto - 10, class: 'et' }, p.n));
    lx += 30 + p.n.length * 7;
  }
  return s;
}

const prom = (xs) => (xs.length ? D.r1(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

// Bandas de calificación según el mínimo del nivel.
export function bandas(n) {
  const b = [{ n: 'Bajo el mínimo', cls: 'b-rep', ok: (x) => x < n.minimo }];
  if (n.minimo < 8) b.push({ n: `${n.minimo.toFixed(1)} a 7.9`, cls: 'b-1', ok: (x) => x >= n.minimo && x < 8 });
  b.push({ n: '8.0 a 8.9', cls: 'b-2', ok: (x) => x >= Math.max(8, n.minimo) && x < 9 }, { n: '9.0 a 10', cls: 'b-ok', ok: (x) => x >= 9 });
  return b;
}

// Gráficas de un grupo en un periodo.
export function graficasGrupo(g, n, p) {
  const nums = D.numericas(g.id), als = D.alumnosDe(g.id);
  const out = [];
  if (!nums.length || !als.length) return [h('p', { class: 'ayuda' }, 'Aún no hay materias con promedio o alumnos para graficar.')];
  const proms = als.map((a) => D.promGeneral(g.id, p, a.id)).filter((x) => x != null);
  const sinProm = als.length - proms.length;
  const bs = bandas(n);
  const dist = bs.map((b) => ({ et: b.n, v: proms.filter(b.ok).length, cls: b.cls }));
  if (sinProm) dist.push({ et: 'Sin promedio', v: sinProm, cls: 'b-gris' });
  out.push(figura('Alumnos por rango de promedio general', columnas({ datos: dist, desc: 'Alumnos por rango de promedio: ' + dist.map((d) => `${d.et} ${d.v}`).join(', ') }), `${D.nombrePeriodo(n.id, p)}. Cada alumno cuenta una vez, según su promedio de todas las materias con calificación.`));
  const pm = nums.map((a) => {
    const v = als.map((al) => D.calif(a.id, p, al.id)).filter((x) => x != null);
    return { et: D.materia(a.materiaId).nombre, v: prom(v), cls: 'b-ok', n: v.length };
  }).filter((d) => d.v != null).map((d) => ({ ...d, cls: d.v < n.minimo ? 'b-rep' : 'b-ok' }));
  out.push(pm.length
    ? figura('Promedio del grupo por materia', barrasH({ datos: pm, max: 10, ref: n.minimo, refTxt: `mínimo ${n.minimo.toFixed(1)}`, fmt: D.fmt }), `${D.nombrePeriodo(n.id, p)}. Solo cuenta a los alumnos que ya tienen la materia capturada completa.`)
    : figura('Promedio del grupo por materia', h('p', { class: 'ayuda' }, 'Todavía no hay calificaciones completas en este periodo.')));
  const porPer = D.periodos(n.id).map((x) => ({ et: D.nombrePeriodo(n.id, x), v: D.promGrupo(g.id, x) })).filter((d) => d.v != null).map((d) => ({ ...d, cls: d.v < n.minimo ? 'b-rep' : 'b-ok' }));
  out.push(figura('Promedio del grupo en cada periodo', porPer.length ? columnas({ datos: porPer, max: 10, ref: n.minimo, refTxt: `mínimo ${n.minimo.toFixed(1)}`, fmt: D.fmt }) : h('p', { class: 'ayuda' }, 'Aún no hay periodos con calificaciones.')));
  const bajo = nums.map((a) => ({ et: D.materia(a.materiaId).nombre, v: als.filter((al) => { const c = D.calif(a.id, p, al.id); return c != null && c < n.minimo; }).length, cls: 'b-rep' }));
  out.push(figura('Alumnos bajo el mínimo por materia', bajo.some((d) => d.v) ? barrasH({ datos: bajo, max: Math.max(1, ...bajo.map((d) => d.v)), fmt: String }) : h('p', { class: 'ayuda' }, 'Ningún alumno está bajo el mínimo en este periodo.'), `${D.nombrePeriodo(n.id, p)}. Mínimo aprobatorio ${n.minimo.toFixed(1)}.`));
  return out;
}

// Gráfica del alumno para la boleta.
export function graficaBoleta(g, n, al, p) {
  const datos = D.numericas(g.id).map((a) => ({ et: D.materia(a.materiaId).nombre, v: D.calif(a.id, p, al.id) })).filter((d) => d.v != null).map((d) => ({ ...d, cls: d.v < n.minimo ? 'b-rep' : 'b-ok' }));
  if (!datos.length) return null;
  return figura('Calificaciones por materia', barrasH({ datos, max: 10, ref: n.minimo, refTxt: `mínimo ${n.minimo.toFixed(1)}`, fmt: D.fmt }));
}
