// Listas, concentrado y boletas imprimibles.
import { h, vacio, rerender, toast } from './ui.js';
import * as D from './datos.js';
import { graficasGrupo, graficaBoleta } from './graficas.js';
const { S } = D;

const O = { gid: null, tipo: 'boletas', mes: null, anio: null, obs: true, graf: false, alumno: '' };

export function enc(n, titulo, sub) {
  const datos = n ? [n.cct, n.rvoe && 'RVOE ' + n.rvoe, n.turno && 'Turno ' + n.turno.toLowerCase(), n.modalidad].filter(Boolean).join(' · ') : '';
  return h('header', { class: 'enc' },
    h('img', { src: 'escudo.png', alt: 'Escudo del Colegio Esvert' }),
    h('div', { class: 'enc-t' }, h('div', { class: 'inst' }, D.DB.config.institucion), n && h('div', { class: 'banda' }, n.nombre), datos && h('div', { class: 'datos' }, datos)),
    h('div', { class: 'enc-d' }, h('b', {}, titulo), h('span', {}, sub)));
}
export const pagina = (n, cls, ...k) => h('section', { class: 'pagina ' + cls, style: { '--nc': n ? n.color : '#1FB594' } }, ...k);
const celdaN = (n, c) => h('td', { class: c != null && c < n.minimo ? 'rep' : '' }, D.fmt(c));

function boleta(g, n, al, p, obsOn, grafOn) {
  const np = n.periodos, ps = D.rango(np), lg = D.logros();
  const nums = D.numericas(g.id), logs = D.asigsDe(g.id).filter((a) => D.materia(a.materiaId).tipo === 'logros');
  const tit = D.docente(g.titularId);
  const th = (extra) => h('tr', {}, h('th', { class: 'izq' }, 'Materia'), ps.map((x) => h('th', {}, `${x}.º`)), extra);
  const tNum = nums.length && h('table', { class: 'bol' }, h('thead', {}, th(h('th', {}, 'Final'))), h('tbody', {},
    nums.map((a) => h('tr', {}, h('td', { class: 'izq' }, D.materia(a.materiaId).nombre), ps.map((x) => (x <= p ? celdaN(n, D.calif(a.id, x, al.id)) : h('td', {}, ''))), p === np ? celdaN(n, D.califMateria(a.id, al.id)) : h('td', {}, ''))),
    h('tr', { class: 'tot' }, h('td', { class: 'izq' }, 'Promedio general'), ps.map((x) => (x <= p ? celdaN(n, D.promGeneral(g.id, x, al.id)) : h('td', {}, ''))), p === np ? celdaN(n, D.finalGeneral(g.id, al.id)) : h('td', {}, ''))));
  const tLog = logs.length && h('table', { class: 'bol' }, h('thead', {}, h('tr', {}, h('th', { class: 'izq' }, 'Materias con logros'), ps.map((x) => h('th', {}, `${x}.º`)), obsOn && h('th', { class: 'izq' }, 'Observación'))),
    h('tbody', {}, logs.map((a) => h('tr', {}, h('td', { class: 'izq' }, D.materia(a.materiaId).nombre),
      ps.map((x) => { const l = x <= p ? D.logroDe(a.id, x, al.id) : null; return h('td', { class: 'lg' }, l?.n != null ? lg[l.n] : x <= p ? '—' : ''); }),
      obsOn && h('td', { class: 'izq peq' }, D.logroDe(a.id, p, al.id)?.obs || '')))));
  const ob = D.obsGeneral(g.id, p, al.id);
  return pagina(n, 'boleta',
    enc(n, 'Boleta de evaluación', `Ciclo escolar ${D.cicloNombre()} · ${D.nombrePeriodo(n.id, p)}`),
    h('div', { class: 'alu' }, h('div', {}, h('small', {}, 'Alumno'), h('b', {}, D.nombreAlumno(al))), h('div', {}, h('small', {}, 'Grupo'), h('b', {}, D.nombreGrupo(g))),
      al.curp && h('div', {}, h('small', {}, 'CURP'), h('b', {}, al.curp))),
    tNum, tLog, grafOn && graficaBoleta(g, n, al, p),
    h('p', { class: 'min' }, `Mínimo aprobatorio de ${n.nombre}: ${n.minimo.toFixed(1)}. Las calificaciones por debajo del mínimo aparecen subrayadas.`),
    obsOn && h('div', { class: 'obs-b' }, h('small', {}, 'Observaciones'), h('p', {}, ob || ' ')),
    h('div', { class: 'firmas' },
      h('div', {}, h('i', {}), h('b', {}, D.tituloDoc(tit) === 'Sin asignar' ? ' ' : D.tituloDoc(tit)), h('span', {}, n.cargoTit || 'Docente titular')),
      h('div', {}, h('i', {}), h('b', {}, D.directorDe(n.id) ? D.tituloDoc(D.directorDe(n.id)) : '\u00a0'), h('span', {}, n.cargoDir || 'Dirección')),
      h('div', {}, h('i', {}), h('b', {}, ' '), h('span', {}, 'Recibí la boleta · Madre, padre o tutor'), h('em', {}, 'Nombre y fecha: ____________________'))),
    h('footer', { class: 'pie' }, n.leyenda, [n.domicilio, n.telefono, n.correo].filter(Boolean).length ? h('div', {}, [n.domicilio, n.telefono, n.correo].filter(Boolean).join(' · ')) : null));
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function diasHabiles(anio, mes) {
  const out = [], total = new Date(anio, mes + 1, 0).getDate();
  for (let d = 1; d <= total; d++) { const w = new Date(anio, mes, d).getDay(); if (w >= 1 && w <= 5) out.push([d, 'DLMMJVS'[w]]); }
  return out;
}
function listaAsistencia(g, n) {
  const als = D.alumnosDe(g.id), dias = diasHabiles(O.anio, O.mes);
  return pagina(n, 'conc land flujo asis',
    enc(n, 'Lista de asistencia', `${MESES[O.mes]} ${O.anio} · ${D.nombreGrupo(g)}`),
    h('div', { class: 'alu' }, h('div', {}, h('small', {}, 'Mes y año'), h('b', {}, `${MESES[O.mes]} ${O.anio}`)), h('div', {}, h('small', {}, 'Grupo'), h('b', {}, D.nombreGrupo(g))),
      h('div', {}, h('small', {}, n.cargoTit || 'Titular'), h('b', {}, D.tituloDoc(D.docente(g.titularId)))), h('div', {}, h('small', {}, 'Ciclo escolar'), h('b', {}, D.cicloNombre()))),
    h('table', { class: 'lb' }, h('thead', {}, h('tr', {}, h('th', {}, 'No.'), h('th', { class: 'izq' }, 'Alumno'), dias.map(([d, l]) => h('th', { class: 'dia' }, h('span', {}, d), h('small', {}, l))), h('th', {}, 'Faltas'))),
      h('tbody', {}, als.map((al, i) => h('tr', {}, h('td', {}, i + 1), h('td', { class: 'izq' }, D.nombreAlumno(al)), dias.map(() => h('td', {}, '')), h('td', {}, ''))))),
    h('footer', { class: 'pie' }, 'A asistencia · F falta · R retardo · J falta justificada. Lista de uso interno.'));
}
function listaGrupo(g, n) {
  const als = D.alumnosDe(g.id);
  return pagina(n, 'lista',
    enc(n, 'Lista de grupo', `${D.nombreGrupo(g)} · Ciclo ${D.cicloNombre()}`),
    h('div', { class: 'alu' }, h('div', {}, h('small', {}, n.cargoTit || 'Titular'), h('b', {}, D.tituloDoc(D.docente(g.titularId)))), h('div', {}, h('small', {}, 'Alumnos'), h('b', {}, als.length))),
    h('table', { class: 'lb' }, h('thead', {}, h('tr', {}, h('th', {}, 'No.'), h('th', { class: 'izq' }, 'Alumno'))), h('tbody', {}, als.map((al, i) => h('tr', {}, h('td', {}, i + 1), h('td', { class: 'izq' }, D.nombreAlumno(al)))))));
}
function reporteGraficas(g, n, p) {
  return pagina(n, 'lista flujo',
    enc(n, 'Reporte gráfico del grupo', `${D.nombreGrupo(g)} · ${D.nombrePeriodo(n.id, p)} · Ciclo ${D.cicloNombre()}`),
    h('div', { class: 'grafs' }, graficasGrupo(g, n, p)),
    h('footer', { class: 'pie' }, `Mínimo aprobatorio: ${n.minimo.toFixed(1)}.`));
}
function concentrado(g, n, p) {
  const as = D.asigsDe(g.id), als = D.alumnosDe(g.id), lg = D.logros();
  return pagina(n, 'conc land',
    enc(n, 'Concentrado de calificaciones', `${D.nombreGrupo(g)} · ${D.nombrePeriodo(n.id, p)} · Ciclo ${D.cicloNombre()}`),
    h('table', { class: 'lb cc' }, h('thead', {}, h('tr', {}, h('th', {}, 'No.'), h('th', { class: 'izq' }, 'Alumno'), as.map((a) => h('th', {}, D.materia(a.materiaId).nombre)), h('th', {}, 'Promedio'))),
      h('tbody', {}, als.map((al, i) => h('tr', {}, h('td', {}, i + 1), h('td', { class: 'izq' }, D.nombreAlumno(al)),
        as.map((a) => { const m = D.materia(a.materiaId); if (m.tipo === 'promedio') return celdaN(n, D.calif(a.id, p, al.id)); const l = D.logroDe(a.id, p, al.id); return h('td', { class: 'lg' }, l?.n != null ? lg[l.n] : '—'); }),
        celdaN(n, D.promGeneral(g.id, p, al.id)))))),
    h('footer', { class: 'pie' }, `Mínimo aprobatorio: ${n.minimo.toFixed(1)}.`));
}

export function imprimir(gid) {
  const g = D.grupo(gid);
  if (!g || !D.gruposVisibles().includes(g)) return vacio('Sin acceso', 'Tu usuario no puede imprimir este grupo.', h('a', { class: 'btn', href: '#/' }, 'Ir al inicio'));
  const n = D.nivel(g.nivelId);
  S.nivel = n.id;
  if (O.gid !== gid) Object.assign(O, { gid, alumno: '', tipo: D.puedeBoleta(g) ? 'boletas' : 'asistencia' });
  if (O.mes == null || !D.cicloNombre().split('-').map(Number).includes(O.anio)) {
    const hoy = new Date(), [a1, a2] = D.cicloNombre().split('-').map(Number);
    O.anio = [a1, a2].includes(hoy.getFullYear()) ? hoy.getFullYear() : a1;
    O.mes = O.anio === hoy.getFullYear() ? hoy.getMonth() : 7;
  }
  const [c1, c2] = D.cicloNombre().split('-').map(Number);
  const p = S.p > n.periodos ? 1 : S.p;
  const full = D.puedeBoleta(g);
  const tipos = [['boletas', 'Boletas'], ['asistencia', 'Lista de asistencia (por mes)'], ['lista', 'Lista del grupo'], ['concentrado', 'Concentrado de calificaciones'], ['graficas', 'Reporte con gráficas']].filter(([k]) => full || k === 'asistencia' || k === 'lista');
  if (!tipos.some(([k]) => k === O.tipo)) O.tipo = tipos[0][0];
  const als = D.alumnosDe(g.id);
  const sel = (id, lab, opts, val, fn) => { const s = h('select', { id }, opts.map(([v, t]) => h('option', { value: v }, t))); s.value = String(val); s.addEventListener('change', () => { fn(s.value); rerender(); }); return h('div', { class: 'fila' }, h('label', { for: id }, lab), s); };
  const opciones = [
    sel('o_tipo', 'Qué imprimir', tipos, O.tipo, (v) => (O.tipo = v)),
    O.tipo !== 'lista' && O.tipo !== 'asistencia' && sel('o_p', n.nombrePeriodo, D.periodos(n.id).map((x) => [x, D.nombrePeriodo(n.id, x)]), p, (v) => (S.p = Number(v))),
    O.tipo === 'asistencia' && sel('o_mes', 'Mes', MESES.map((m, i) => [i, m]), O.mes, (v) => (O.mes = Number(v))),
    O.tipo === 'asistencia' && sel('o_anio', 'Año', [...new Set([c1, c2])].map((x) => [x, String(x)]), O.anio, (v) => (O.anio = Number(v))),
    O.tipo === 'boletas' && sel('o_a', 'Alumno', [['', 'Todo el grupo (' + als.length + ')']].concat(als.map((a) => [a.id, D.nombreAlumno(a)])), O.alumno, (v) => (O.alumno = v)),
    O.tipo === 'boletas' && h('div', { class: 'fila chk' }, h('label', {}, h('input', { type: 'checkbox', checked: O.graf, onchange: (e) => { O.graf = e.target.checked; rerender(); } }), ' Incluir gráfica de calificaciones por materia'),
      h('small', { class: 'ayuda' }, 'Aparece debajo de la tabla. Por defecto no se incluye.')),
    O.tipo === 'boletas' && h('div', { class: 'fila chk' }, h('label', {}, h('input', { type: 'checkbox', checked: O.obs, onchange: (e) => { O.obs = e.target.checked; rerender(); } }), ' Mostrar observaciones en la boleta'),
      h('small', { class: 'ayuda' }, O.obs ? 'Incluye el comentario general y las observaciones de las materias con logros.' : 'La boleta sale sin observaciones. Se siguen guardando en el sistema.')),
  ].filter(Boolean);
  let paginas = [];
  if (!als.length) paginas = [vacio('Este grupo no tiene alumnos', 'Registra alumnos para imprimir.')];
  else if (O.tipo === 'boletas') { const l = O.alumno ? als.filter((a) => a.id === O.alumno) : als; paginas = l.map((a) => boleta(g, n, a, p, O.obs, O.graf)); }
  else if (O.tipo === 'asistencia') paginas = [listaAsistencia(g, n)];
  else if (O.tipo === 'lista') paginas = [listaGrupo(g, n)];
  else if (O.tipo === 'graficas') paginas = [reporteGraficas(g, n, p)];
  else paginas = [concentrado(g, n, p)];
  return h('div', { class: 'imp' },
    h('a', { class: 'volver no-print', href: '#/grupo/' + g.id }, '← ' + D.nombreGrupo(g) + ' · ' + n.nombre),
    h('div', { class: 'cab no-print' }, h('div', {}, h('h1', {}, 'Imprimir'), h('p', { class: 'sub' }, 'Elige qué imprimir; abajo ves la vista previa en hoja carta o A4.')),
      h('div', { class: 'acc' }, h('button', { class: 'btn', type: 'button', disabled: !als.length, onclick: () => window.print() }, 'Imprimir'))),
    h('div', { class: 'opciones no-print' }, opciones),
    h('div', { class: 'hojas' }, paginas));
}
