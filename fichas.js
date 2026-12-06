// Fichas imprimibles (nivel, grado, alumno, docente, dirección) e informes.
import { h, vacio, rerender, toast } from './ui.js';
import * as D from './datos.js';
import { enc, pagina } from './impresion.js';
import { figura, columnas, barrasH, apiladas } from './graficas.js';
import { crearXlsx } from './xlsx.js';
const { S } = D;

const fecha = (s) => (s ? new Date(s + 'T12:00:00').toLocaleDateString('es-MX', { dateStyle: 'long' }) : '');
const dato = (l, v) => h('div', { class: 'dt' }, h('small', {}, l), h('b', {}, v || '—'));
const grid = (...k) => h('div', { class: 'dts' }, ...k);
const sec = (t) => h('h3', { class: 'fh' }, t);
const tabla = (cols, rows, vacioTxt = 'Sin registros.') => h('table', { class: 'lb ft' },
  h('thead', {}, h('tr', {}, cols.map((c) => h('th', { class: 'izq' }, c)))),
  h('tbody', {}, rows.length ? rows.map((r) => h('tr', {}, r.map((c) => h('td', { class: 'izq' }, c ?? '')))) : h('tr', {}, h('td', { class: 'izq', colspan: cols.length }, vacioTxt))));
const marco = (volver, hojas, titulo) => h('div', { class: 'imp' },
  h('a', { class: 'volver no-print', href: volver }, '← Volver'),
  h('div', { class: 'cab no-print' }, h('div', {}, h('h1', {}, titulo), h('p', { class: 'sub' }, 'Vista previa de la hoja. Usa Imprimir para sacarla en papel o guardarla en PDF.')), h('div', { class: 'acc' }, h('button', { class: 'btn', type: 'button', onclick: () => window.print() }, 'Imprimir'))),
  h('div', { class: 'hojas' }, hojas));
const nada = () => vacio('No se encontró la ficha', 'Puede que se haya eliminado o que no tengas permiso para verla.', h('a', { class: 'btn', href: '#/' }, 'Ir al inicio'));
const pie = () => h('footer', { class: 'pie' }, `Ficha de uso interno · Ciclo ${D.cicloNombre()} · Impresa el ${new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })}`);
const nombreCompleto = (p) => D.tituloDoc(p);
const evalTxt = (m) => (m.tipo === 'promedio' ? 'Promedio' : 'Logros y observaciones');

export function ficha(tipo, id) {
  if (tipo === 'nivel') return fNivel(id);
  if (tipo === 'grado') return fGrado(id);
  if (tipo === 'alumno') return fAlumno(id);
  if (tipo === 'docente') return fDocente(id);
  if (tipo === 'dir') return fDir(id);
  return nada();
}

function fNivel(id) {
  const n = D.nivel(id);
  if (!n || !D.ve(n.id)) return nada();
  const dir = D.directorDe(n.id), gs = D.gruposDeNivel(n.id);
  const filas = D.rango(n.grados).map((g) => {
    const gg = gs.filter((x) => x.grado === g);
    return [g + '.º', gg.map((x) => x.letra).join(', ') || '—', String(gg.reduce((s, x) => s + D.alumnosDe(x.id).length, 0)), String(D.materiasDe(n.id, g).length)];
  });
  const total = gs.reduce((s, x) => s + D.alumnosDe(x.id).length, 0);
  return marco('#/catalogo', pagina(n, 'lista',
    enc(n, 'Ficha del nivel', `Ciclo ${D.cicloNombre()}`),
    grid(dato('Nombre del nivel', n.nombre), dato('CCT', n.cct), dato('RVOE o clave de incorporación', n.rvoe), dato('Turno', n.turno), dato('Modalidad', n.modalidad), dato('Zona escolar o sector', n.zona),
      dato('Dirección', dir ? nombreCompleto(dir) : ''), dato('Cargo de la dirección', n.cargoDir), dato('Cargo del titular', n.cargoTit), dato('Domicilio', n.domicilio), dato('Teléfono', n.telefono), dato('Correo', n.correo),
      dato('Mínimo aprobatorio', n.minimo.toFixed(1)), dato(n.nombrePeriodo + 's por ciclo', String(n.periodos)), dato('Grados', String(n.grados)), dato('Alumnos inscritos', String(total))),
    sec('Grados, grupos y alumnos'), tabla(['Grado', 'Grupos', 'Alumnos', 'Materias'], filas), pie()), 'Ficha del nivel');
}

function fGrado(id) {
  const [nid, g] = id.split('~'), n = D.nivel(nid), grado = Number(g);
  if (!n || !D.ve(n.id) || !grado) return nada();
  const gs = D.gruposDeNivel(n.id).filter((x) => x.grado === grado), ms = D.materiasDe(n.id, grado);
  const lista = [];
  for (const x of gs) D.alumnosDe(x.id).forEach((a, i) => lista.push([String(i + 1), D.nombreAlumno(a), D.nombreGrupo(x)]));
  return marco('#/catalogo', pagina(n, 'lista',
    enc(n, `Ficha de ${grado}.º grado`, `Ciclo ${D.cicloNombre()}`),
    grid(dato('Nivel', n.nombre), dato('Grado', grado + '.º'), dato('Grupos', String(gs.length)), dato('Alumnos', String(lista.length))),
    sec('Grupos'), tabla(['Grupo', n.cargoTit || 'Titular', 'Alumnos', 'Bajas'], gs.map((x) => [D.nombreGrupo(x), nombreCompleto(D.docente(x.titularId)), String(D.alumnosDe(x.id).length), String(D.alumnosDe(x.id, true).length - D.alumnosDe(x.id).length)]), 'Este grado no tiene grupos en el ciclo.'),
    sec('Materias del grado'), tabla(['Materia', 'Se evalúa con'], ms.map((m) => [m.nombre, evalTxt(m)]), 'Sin materias.'),
    sec('Alumnos'), tabla(['No.', 'Alumno', 'Grupo'], lista, 'Sin alumnos.'), pie()), 'Ficha del grado');
}

function fAlumno(id) {
  const a = D.alumno(id), g = a && D.grupo(a.grupoId);
  if (!a || !g || !D.ve(g.nivelId)) return nada();
  const n = D.nivel(g.nivelId);
  const hist = D.historialAlumno(a.personaId).filter((x) => D.ve(D.grupo(x.grupoId).nivelId)).map((x) => {
    const gx = D.grupo(x.grupoId), c = D.ciclo(gx.cicloId), fin = D.finalGeneral(gx.id, x.id);
    return [c.nombre, D.nivel(gx.nivelId).nombre, D.nombreGrupo(gx), x.estado === 'baja' ? `Baja el ${fecha(x.fechaBaja) || 'fecha no registrada'}${x.motivoBaja ? ' · ' + x.motivoBaja : ''}` : (c.estado === 'cerrado' ? 'Cursó el ciclo' : 'Inscrito'), D.fmt(fin)];
  });
  return marco('#/alumnos', pagina(n, 'lista',
    enc(n, 'Ficha del alumno', `Ciclo ${D.cicloNombre()}`),
    h('div', { class: 'alu' }, h('div', {}, h('small', {}, 'Alumno'), h('b', {}, D.nombreAlumno(a))), h('div', {}, h('small', {}, 'Situación'), h('b', {}, a.estado === 'baja' ? 'Baja' : 'Inscrito')), h('div', {}, h('small', {}, 'Grupo'), h('b', {}, `${n.nombre} · ${D.nombreGrupo(g)}`))),
    sec('Datos personales'), grid(dato('Nombre(s)', a.nombres), dato('Apellidos', a.apellidos), dato('CURP', a.curp), dato('Fecha de nacimiento', fecha(a.fechaNac))),
    sec('Contactos de emergencia'),
    D.contactos(a).length ? h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, ['Parentesco', 'Nombre', 'Teléfono', 'Correo'].map((t) => h('th', {}, t)))),
      h('tbody', {}, D.contactos(a).map((c) => h('tr', {}, h('td', { class: 'izq' }, c.tipo), h('td', { class: 'izq' }, c.nombre || '—'), h('td', {}, c.telefono || '—'), h('td', { class: 'izq' }, c.correo || '—')))))
      : h('p', { class: 'ayuda' }, 'Sin contactos registrados.'),
    a.estado === 'baja' && h('div', {}, sec('Baja'), grid(dato('Fecha de baja', fecha(a.fechaBaja) || 'No registrada'), dato('Motivo', a.motivoBaja))),
    sec('Historial de inscripciones'), tabla(['Ciclo', 'Nivel', 'Grupo', 'Situación', 'Promedio final'], hist), pie()), 'Ficha del alumno');
}

function fDocente(id) {
  const d = D.docente(id);
  if (!d || !(D.esAdmin() || D.esDir())) return nada();
  const cid = D.cicloVista().id;
  const tit = D.DB.grupos.filter((g) => g.titularId === d.id && g.cicloId === cid && D.gestiona(g.nivelId));
  const as = D.DB.asig.filter((a) => a.docenteId === d.id && D.grupo(a.grupoId)?.cicloId === cid && D.gestiona(D.grupo(a.grupoId).nivelId));
  const niv = [...new Set(as.map((a) => D.grupo(a.grupoId).nivelId).concat(tit.map((g) => g.nivelId)))].map((x) => D.nivel(x).nombre);
  return marco('#/docentes', pagina(null, 'lista',
    enc(null, 'Ficha del docente', `Ciclo ${D.cicloNombre()}`),
    h('div', { class: 'alu' }, h('div', {}, h('small', {}, 'Docente'), h('b', {}, nombreCompleto(d))), h('div', {}, h('small', {}, 'Situación'), h('b', {}, d.activo ? 'Activo' : 'Inactivo')), h('div', {}, h('small', {}, 'Niveles'), h('b', {}, niv.join(', ') || 'Sin asignación'))),
    sec('Datos personales'), grid(dato('Correo', d.correo), dato('Teléfono', d.telefono), dato('Domicilio', d.domicilio), dato('Fecha de nacimiento', fecha(d.fechaNac)), dato('CURP', d.curp), dato('Cédula profesional', d.cedula), dato('Ingreso al colegio', fecha(d.fechaIngreso))),
    sec('Titular de'), tabla(['Nivel', 'Grupo', 'Alumnos'], tit.map((g) => [D.nivel(g.nivelId).nombre, D.nombreGrupo(g), String(D.alumnosDe(g.id).length)]), 'No es titular de ningún grupo.'),
    sec('Materias asignadas'), tabla(['Nivel', 'Grupo', 'Materia', 'Se evalúa con'], as.map((a) => { const g = D.grupo(a.grupoId), m = D.materia(a.materiaId); return [D.nivel(g.nivelId).nombre, D.nombreGrupo(g), m.nombre, evalTxt(m)]; }), 'Sin materias asignadas.'), pie()), 'Ficha del docente');
}

function fDir(id) {
  const d = D.directivo(id);
  if (!d || !D.esAdmin()) return nada();
  const ns = D.DB.niveles.filter((n) => n.directorId === d.id);
  return marco('#/docentes', pagina(ns.length === 1 ? ns[0] : null, 'lista',
    enc(ns.length === 1 ? ns[0] : null, 'Ficha de dirección', `Ciclo ${D.cicloNombre()}`),
    h('div', { class: 'alu' }, h('div', {}, h('small', {}, 'Nombre'), h('b', {}, nombreCompleto(d))), h('div', {}, h('small', {}, 'Puesto'), h('b', {}, d.puesto || '—')), h('div', {}, h('small', {}, 'Situación'), h('b', {}, d.activo ? 'Activa' : 'Inactiva'))),
    sec('Datos personales'), grid(dato('Correo', d.correo), dato('Teléfono', d.telefono), dato('Domicilio', d.domicilio), dato('Fecha de nacimiento', fecha(d.fechaNac)), dato('CURP', d.curp), dato('Cédula profesional', d.cedula), dato('Ingreso al colegio', fecha(d.fechaIngreso))),
    sec('Niveles a su cargo'), tabla(['Nivel', 'CCT', 'Grupos', 'Alumnos'], ns.map((n) => { const gs = D.gruposDeNivel(n.id); return [n.nombre, n.cct, String(gs.length), String(gs.reduce((s, g) => s + D.alumnosDe(g.id).length, 0))]; }), 'No tiene niveles asignados. Se asigna en la ficha del nivel, en Catálogo.'), pie()), 'Ficha de dirección');
}

// ---------------------------------------------------------------- Informes
const INFORMES = [
  ['inscripcion', 'Inscripción por grupo', false],
  ['bajas', 'Bajas del ciclo', false],
  ['aprovechamiento', 'Aprovechamiento por grupo y materia', true],
  ['avance', 'Avance de captura por docente', true],
  ['resultados', 'Resultados finales del ciclo', false],
  ['alumnos', 'Calificaciones por alumno', true],
];
const I = { tipo: 'inscripcion', g: '', p: 0, fmt: 'ancho' };

function construir(tipo, n, p) {
  const gs = D.gruposDeNivel(n.id);
  const min = n.minimo;
  if (tipo === 'inscripcion') {
    const rows = gs.map((g) => [D.nombreGrupo(g), D.nombreDocente(D.docente(g.titularId)), D.alumnosDe(g.id).length, D.alumnosDe(g.id, true).length - D.alumnosDe(g.id).length, D.alumnosDe(g.id, true).length]);
    const t = rows.reduce((a, r) => [a[0] + r[2], a[1] + r[3], a[2] + r[4]], [0, 0, 0]);
    rows.push(['Total', '', ...t]);
    const graf = [figura('Alumnos inscritos por grupo', columnas({ datos: rows.slice(0, -1).map((r) => ({ et: r[0], v: r[2] })) }), 'Solo alumnos activos.')];
    return { titulo: 'Inscripción por grupo', sub: `${n.nombre} · Ciclo ${D.cicloNombre()}`, cols: ['Grupo', n.cargoTit || 'Titular', 'Inscritos', 'Bajas', 'Total registrados'], rows, graf: rows.length > 1 ? graf : [] };
  }
  if (tipo === 'bajas') {
    const rows = [];
    for (const g of gs) for (const a of D.alumnosDe(g.id, true).filter((x) => x.estado === 'baja')) rows.push([D.nombreAlumno(a), D.nombreGrupo(g), fecha(a.fechaBaja) || 'No registrada', a.motivoBaja || '']);
    const cuenta = {};
    for (const r of rows) { const k = (r[3] || 'Sin motivo').split(':')[0]; cuenta[k] = (cuenta[k] || 0) + 1; }
    const graf = rows.length ? [figura('Bajas por motivo', barrasH({ datos: Object.entries(cuenta).map(([et, v]) => ({ et, v, cls: 'b-1' })) }))] : [];
    return { titulo: 'Bajas del ciclo', sub: `${n.nombre} · Ciclo ${D.cicloNombre()}`, cols: ['Alumno', 'Grupo', 'Fecha de baja', 'Motivo'], rows, graf };
  }
  if (tipo === 'aprovechamiento') {
    const rows = [];
    for (const g of gs) for (const a of D.numericas(g.id)) {
      const vals = D.alumnosDe(g.id).map((al) => D.calif(a.id, p, al.id)).filter((x) => x != null);
      rows.push([D.nombreGrupo(g), D.materia(a.materiaId).nombre, D.nombreDocente(D.docente(a.docenteId)), vals.length ? D.fmt(D.r1(vals.reduce((x, y) => x + y, 0) / vals.length)) : '—', `${vals.filter((x) => x < min).length} de ${vals.length}`]);
    }
    const porMat = {};
    for (const g of gs) for (const a of D.numericas(g.id)) {
      const vals = D.alumnosDe(g.id).map((al) => D.calif(a.id, p, al.id)).filter((x) => x != null);
      const k = D.materia(a.materiaId).nombre; (porMat[k] ||= []).push(...vals);
    }
    const dm = Object.entries(porMat).filter(([, v]) => v.length).map(([et, v]) => { const x = D.r1(v.reduce((a, b) => a + b, 0) / v.length); return { et, v: x, cls: x < min ? 'b-rep' : 'b-ok' }; });
    const graf = dm.length ? [figura('Promedio por materia (todos los grupos del nivel)', barrasH({ datos: dm, max: 10, ref: min, refTxt: `mínimo ${min.toFixed(1)}`, fmt: D.fmt }), D.nombrePeriodo(n.id, p) + '.')] : [];
    return { graf, titulo: 'Aprovechamiento por grupo y materia', sub: `${n.nombre} · ${D.nombrePeriodo(n.id, p)} · Ciclo ${D.cicloNombre()} · Mínimo ${min.toFixed(1)}`, cols: ['Grupo', 'Materia', 'Docente', 'Promedio', 'Alumnos bajo el mínimo'], rows };
  }
  if (tipo === 'avance') {
    const rows = [];
    for (const g of gs) for (const a of D.asigsDe(g.id)) { const [o, t] = D.avance(a.id, p); rows.push([D.nombreGrupo(g), D.materia(a.materiaId).nombre, D.nombreDocente(D.docente(a.docenteId)), `${o} de ${t}`, (t ? Math.round((o / t) * 100) : 0) + ' %', D.cerrado(g.id, p) ? 'Cerrado' : 'Abierto']); }
    const gAv = gs.map((g) => ({ et: D.nombreGrupo(g), v: D.avanceGrupo(g.id, p), cls: 'b-ok' }));
    return { graf: gAv.length ? [figura('Avance de captura por grupo (%)', barrasH({ datos: gAv, max: 100, fmt: (v) => v + ' %' }), D.nombrePeriodo(n.id, p) + '.')] : [], titulo: 'Avance de captura', sub: `${n.nombre} · ${D.nombrePeriodo(n.id, p)} · Ciclo ${D.cicloNombre()}`, cols: ['Grupo', 'Materia', 'Docente', 'Alumnos con captura', 'Avance', 'Periodo'], rows };
  }
  if (tipo === 'alumnos') return construirAlumnos(n, gs, p);
  const rows = gs.map((g) => {
    const als = D.alumnosDe(g.id), fin = als.map((a) => D.finalGeneral(g.id, a.id)).filter((x) => x != null);
    return [D.nombreGrupo(g), als.length, fin.length, fin.filter((x) => x >= min).length, fin.filter((x) => x < min).length, fin.length ? D.fmt(D.r1(fin.reduce((a, b) => a + b, 0) / fin.length)) : '—'];
  });
  const graf = rows.length ? [figura('Resultados finales por grupo', apiladas({ datos: rows.map((r) => ({ et: r[0], partes: [{ v: r[3], cls: 'b-ok', n: 'Aprobados' }, { v: r[4], cls: 'b-rep', n: 'Reprobados' }, { v: r[1] - r[2], cls: 'b-gris', n: 'Sin promedio final' }] })) }), 'Cuenta a los alumnos activos de cada grupo.')] : [];
  return { graf, titulo: 'Resultados finales del ciclo', sub: `${n.nombre} · Ciclo ${D.cicloNombre()} · Mínimo ${min.toFixed(1)}`, cols: ['Grupo', 'Alumnos', 'Con promedio final', 'Aprobados', 'Reprobados', 'Promedio final del grupo'], rows };
}

// Calificaciones por alumno (grupo = '' → todos los del nivel; p = 0 → todos los periodos)
function construirAlumnos(n, gs, p0) {
  const sel = I.g && gs.some((g) => g.id === I.g) ? gs.filter((g) => g.id === I.g) : gs;
  const ps = I.p && I.p <= n.periodos ? [I.p] : D.periodos(n.id);
  const nombresP = (x) => D.nombrePeriodo(n.id, x);
  const lg = D.logros();
  const sub = `${n.nombre} · ${sel.length === 1 ? D.nombreGrupo(sel[0]) : 'todos los grupos'} · ${ps.length === 1 ? nombresP(ps[0]) : 'todos los periodos'} · Ciclo ${D.cicloNombre()} · Mínimo ${n.minimo.toFixed(1)}`;
  const base = { titulo: 'Calificaciones por alumno', sub, dec: true };
  const txtLogro = (aid, x, alid) => { const l = D.logroDe(aid, x, alid); return l?.n != null ? lg[l.n] : ''; };
  const filasAl = [];
  for (const g of sel) for (const al of D.alumnosDe(g.id, true)) filasAl.push([g, al]);
  if (I.fmt === 'largo') {
    const cols = ['Grupo', 'Alumno', 'Estado', 'Materia', 'Se evalúa con', 'Periodo', 'Calificación', 'Nivel de logro', 'Observación'];
    const rows = [], raw = [];
    for (const [g, al] of filasAl) for (const a of D.asigsDe(g.id)) {
      const m = D.materia(a.materiaId);
      for (const x of ps) {
        const l = D.logroDe(a.id, x, al.id);
        rows.push([D.nombreGrupo(g), D.nombreAlumno(al), al.estado === 'baja' ? 'Baja' : 'Activo', m.nombre, m.tipo === 'promedio' ? 'Promedio' : 'Logros y observaciones', nombresP(x),
          m.tipo === 'promedio' ? D.calif(a.id, x, al.id) : null, m.tipo === 'logros' ? txtLogro(a.id, x, al.id) : '', m.tipo === 'logros' ? (l?.obs || '') : '']);
      }
    }
    return { ...base, cols, rows, graf: grafAlumnos(n, sel, ps), hoja: 'Por materia' };
  }
  // formato ancho: una fila por alumno
  const orden = []; // materias (por nombre) en orden de aparición
  for (const g of sel) for (const a of D.asigsDe(g.id)) { const m = D.materia(a.materiaId); if (!orden.some((o) => o.nombre === m.nombre && o.tipo === m.tipo)) orden.push({ nombre: m.nombre, tipo: m.tipo }); }
  const cols = ['Grupo', 'Alumno', 'Estado'];
  for (const o of orden) for (const x of ps) cols.push(ps.length === 1 ? o.nombre + (o.tipo === 'logros' ? ' (logro)' : '') : `${o.nombre} · ${nombresP(x)}`);
  if (ps.length > 1) for (const o of orden.filter((q) => q.tipo === 'promedio')) cols.push(`${o.nombre} · Final`);
  for (const x of ps) cols.push(ps.length === 1 ? 'Promedio general' : `Promedio general · ${nombresP(x)}`);
  if (ps.length > 1) cols.push('Promedio final');
  const rows = filasAl.map(([g, al]) => {
    const as = D.asigsDe(g.id), r = [D.nombreGrupo(g), D.nombreAlumno(al), al.estado === 'baja' ? 'Baja' : 'Activo'];
    const por = (o) => as.find((a) => D.materia(a.materiaId).nombre === o.nombre && D.materia(a.materiaId).tipo === o.tipo);
    for (const o of orden) for (const x of ps) { const a = por(o); r.push(!a ? '' : o.tipo === 'promedio' ? D.calif(a.id, x, al.id) : txtLogro(a.id, x, al.id)); }
    if (ps.length > 1) for (const o of orden.filter((q) => q.tipo === 'promedio')) { const a = por(o); r.push(a ? D.califMateria(a.id, al.id) : ''); }
    for (const x of ps) r.push(D.promGeneral(g.id, x, al.id));
    if (ps.length > 1) r.push(D.finalGeneral(g.id, al.id));
    return r;
  });
  return { ...base, cols, rows, graf: grafAlumnos(n, sel, ps), hoja: 'Por alumno' };
}
function grafAlumnos(n, sel, ps) {
  const ult = [...ps].reverse().find((x) => sel.some((g) => D.promGrupo(g.id, x) != null)) || ps[ps.length - 1];
  const datos = sel.map((g) => ({ et: D.nombreGrupo(g), v: D.promGrupo(g.id, ult) })).filter((d) => d.v != null).map((d) => ({ ...d, cls: d.v < n.minimo ? 'b-rep' : 'b-ok' }));
  return datos.length ? [figura('Promedio del grupo · ' + D.nombrePeriodo(n.id, ult), columnas({ datos, max: 10, ref: n.minimo, refTxt: `mínimo ${n.minimo.toFixed(1)}`, fmt: D.fmt }))] : [];
}
const celdaTxt = (inf, v) => (typeof v === 'number' && inf.dec ? D.fmt(v) : v == null ? '' : String(v));

function descargarXlsx(inf) {
  const blob = crearXlsx({ cols: inf.cols, rows: inf.rows, hoja: inf.hoja || inf.titulo });
  const a = h('a', { href: URL.createObjectURL(blob), download: `informe-${I.tipo}-${D.cicloNombre()}.xlsx` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Archivo de Excel descargado.');
}

function descargarCsv(inf) {
  const guard = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const txt = '﻿' + [inf.cols, ...inf.rows.map((r) => r.map((v) => celdaTxt(inf, v)))].map((r) => r.map(guard).join(',')).join('\r\n');
  const a = h('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })), download: `informe-${I.tipo}-${D.cicloNombre()}.csv` });
  document.body.append(a); a.click(); a.remove(); toast('Archivo descargado.');
}

export function informes() {
  if (D.esDoc()) return vacio('Sin acceso', 'Los informes son de Administración, Dirección y Control escolar.');
  const n = D.nivel(S.nivel);
  if (!n || !D.ve(n.id)) return vacio('Elige un nivel', 'Selecciona una pestaña de nivel arriba.');
  const def = INFORMES.find((x) => x[0] === I.tipo) || INFORMES[0];
  const p = S.p > n.periodos ? 1 : S.p;
  const inf = construir(def[0], n, p);
  const selT = h('select', { id: 'i_t' }, INFORMES.map(([k, t]) => h('option', { value: k }, t)));
  selT.value = def[0]; selT.addEventListener('change', () => { I.tipo = selT.value; rerender(); });
  const selP = def[2] && h('select', { id: 'i_p' }, D.periodos(n.id).map((x) => h('option', { value: x }, D.nombrePeriodo(n.id, x))));
  if (selP) { selP.value = String(p); selP.addEventListener('change', () => { S.p = Number(selP.value); rerender(); }); }
  const selG = def[0] === 'alumnos' && h('select', { id: 'i_g' }, h('option', { value: '' }, 'Todos los grupos'), D.gruposDeNivel(n.id).map((g) => h('option', { value: g.id }, D.nombreGrupo(g))));
  if (selG) { selG.value = I.g; selG.addEventListener('change', () => { I.g = selG.value; rerender(); }); }
  const selTodos = def[0] === 'alumnos' && h('select', { id: 'i_pp' }, h('option', { value: '0' }, 'Todos los periodos'), D.periodos(n.id).map((x) => h('option', { value: x }, D.nombrePeriodo(n.id, x))));
  if (selTodos) { selTodos.value = String(I.p); selTodos.addEventListener('change', () => { I.p = Number(selTodos.value); rerender(); }); }
  const selF = def[0] === 'alumnos' && h('select', { id: 'i_f' }, h('option', { value: 'ancho' }, 'Una fila por alumno'), h('option', { value: 'largo' }, 'Una fila por materia'));
  if (selF) { selF.value = I.fmt; selF.addEventListener('change', () => { I.fmt = selF.value; rerender(); }); }
  const esAl = def[0] === 'alumnos';
  return h('div', { class: 'imp' },
    h('div', { class: 'cab no-print' }, h('div', {}, h('h1', {}, 'Informes'), h('p', { class: 'sub' }, `${n.nombre} · ciclo ${D.cicloNombre()}. Cambia de nivel con las pestañas de arriba.`)),
      h('div', { class: 'acc' }, esAl && h('button', { class: 'btn sec', type: 'button', onclick: () => descargarXlsx(inf) }, 'Descargar Excel (.xlsx)'), h('button', { class: 'btn sec', type: 'button', onclick: () => descargarCsv(inf) }, esAl ? 'Descargar CSV' : 'Descargar para hoja de cálculo'), h('button', { class: 'btn', type: 'button', onclick: () => window.print() }, 'Imprimir'))),
    h('div', { class: 'opciones no-print' }, h('div', { class: 'fila' }, h('label', { for: 'i_t' }, 'Informe'), selT), !esAl && selP && h('div', { class: 'fila' }, h('label', { for: 'i_p' }, n.nombrePeriodo), selP),
      selG && h('div', { class: 'fila' }, h('label', { for: 'i_g' }, 'Grupo'), selG), selTodos && h('div', { class: 'fila' }, h('label', { for: 'i_pp' }, 'Periodo'), selTodos), selF && h('div', { class: 'fila' }, h('label', { for: 'i_f' }, 'Formato'), selF)),
    h('div', { class: 'hojas' }, pagina(n, 'lista flujo' + (esAl ? ' land ancho' : ''), enc(n, inf.titulo, inf.sub),
      inf.graf?.length ? h('div', { class: 'grafs' }, inf.graf) : null,
      tabla(inf.cols, inf.rows.map((r) => r.map((v) => celdaTxt(inf, v))), 'No hay datos para este informe.'), esAl && inf.rows.length > 40 ? h('p', { class: 'ayuda no-print' }, 'Tabla grande: para trabajarla conviene descargarla en Excel.') : null, pie())));
}
