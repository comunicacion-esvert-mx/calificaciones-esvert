// Fichas imprimibles (nivel, grado, alumno, docente, dirección) e informes.
import { h, vacio, rerender, toast } from './ui.js';
import * as D from './datos.js';
import { enc, pagina } from './impresion.js';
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
    sec('Madre, padre o tutor'), grid(dato('Nombre', a.tutor), dato('Teléfono', a.telefono), dato('Correo', a.correo)),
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
];
const I = { tipo: 'inscripcion' };

function construir(tipo, n, p) {
  const gs = D.gruposDeNivel(n.id);
  const min = n.minimo;
  if (tipo === 'inscripcion') {
    const rows = gs.map((g) => [D.nombreGrupo(g), D.nombreDocente(D.docente(g.titularId)), D.alumnosDe(g.id).length, D.alumnosDe(g.id, true).length - D.alumnosDe(g.id).length, D.alumnosDe(g.id, true).length]);
    const t = rows.reduce((a, r) => [a[0] + r[2], a[1] + r[3], a[2] + r[4]], [0, 0, 0]);
    rows.push(['Total', '', ...t]);
    return { titulo: 'Inscripción por grupo', sub: `${n.nombre} · Ciclo ${D.cicloNombre()}`, cols: ['Grupo', n.cargoTit || 'Titular', 'Inscritos', 'Bajas', 'Total registrados'], rows };
  }
  if (tipo === 'bajas') {
    const rows = [];
    for (const g of gs) for (const a of D.alumnosDe(g.id, true).filter((x) => x.estado === 'baja')) rows.push([D.nombreAlumno(a), D.nombreGrupo(g), fecha(a.fechaBaja) || 'No registrada', a.motivoBaja || '']);
    return { titulo: 'Bajas del ciclo', sub: `${n.nombre} · Ciclo ${D.cicloNombre()}`, cols: ['Alumno', 'Grupo', 'Fecha de baja', 'Motivo'], rows };
  }
  if (tipo === 'aprovechamiento') {
    const rows = [];
    for (const g of gs) for (const a of D.numericas(g.id)) {
      const vals = D.alumnosDe(g.id).map((al) => D.calif(a.id, p, al.id)).filter((x) => x != null);
      rows.push([D.nombreGrupo(g), D.materia(a.materiaId).nombre, D.nombreDocente(D.docente(a.docenteId)), vals.length ? D.fmt(D.r1(vals.reduce((x, y) => x + y, 0) / vals.length)) : '—', `${vals.filter((x) => x < min).length} de ${vals.length}`]);
    }
    return { titulo: 'Aprovechamiento por grupo y materia', sub: `${n.nombre} · ${D.nombrePeriodo(n.id, p)} · Ciclo ${D.cicloNombre()} · Mínimo ${min.toFixed(1)}`, cols: ['Grupo', 'Materia', 'Docente', 'Promedio', 'Alumnos bajo el mínimo'], rows };
  }
  if (tipo === 'avance') {
    const rows = [];
    for (const g of gs) for (const a of D.asigsDe(g.id)) { const [o, t] = D.avance(a.id, p); rows.push([D.nombreGrupo(g), D.materia(a.materiaId).nombre, D.nombreDocente(D.docente(a.docenteId)), `${o} de ${t}`, (t ? Math.round((o / t) * 100) : 0) + ' %', D.cerrado(g.id, p) ? 'Cerrado' : 'Abierto']); }
    return { titulo: 'Avance de captura', sub: `${n.nombre} · ${D.nombrePeriodo(n.id, p)} · Ciclo ${D.cicloNombre()}`, cols: ['Grupo', 'Materia', 'Docente', 'Alumnos con captura', 'Avance', 'Periodo'], rows };
  }
  const rows = gs.map((g) => {
    const als = D.alumnosDe(g.id), fin = als.map((a) => D.finalGeneral(g.id, a.id)).filter((x) => x != null);
    return [D.nombreGrupo(g), als.length, fin.length, fin.filter((x) => x >= min).length, fin.filter((x) => x < min).length, fin.length ? D.fmt(D.r1(fin.reduce((a, b) => a + b, 0) / fin.length)) : '—'];
  });
  return { titulo: 'Resultados finales del ciclo', sub: `${n.nombre} · Ciclo ${D.cicloNombre()} · Mínimo ${min.toFixed(1)}`, cols: ['Grupo', 'Alumnos', 'Con promedio final', 'Aprobados', 'Reprobados', 'Promedio final del grupo'], rows };
}

function descargarCsv(inf) {
  const guard = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const txt = '﻿' + [inf.cols, ...inf.rows].map((r) => r.map(guard).join(',')).join('\r\n');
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
  return h('div', { class: 'imp' },
    h('div', { class: 'cab no-print' }, h('div', {}, h('h1', {}, 'Informes'), h('p', { class: 'sub' }, `${n.nombre} · ciclo ${D.cicloNombre()}. Cambia de nivel con las pestañas de arriba.`)),
      h('div', { class: 'acc' }, h('button', { class: 'btn sec', type: 'button', onclick: () => descargarCsv(inf) }, 'Descargar para hoja de cálculo'), h('button', { class: 'btn', type: 'button', onclick: () => window.print() }, 'Imprimir'))),
    h('div', { class: 'opciones no-print' }, h('div', { class: 'fila' }, h('label', { for: 'i_t' }, 'Informe'), selT), selP && h('div', { class: 'fila' }, h('label', { for: 'i_p' }, n.nombrePeriodo), selP)),
    h('div', { class: 'hojas' }, pagina(n, 'lista', enc(n, inf.titulo, inf.sub), tabla(inf.cols, inf.rows.map((r) => r.map(String)), 'No hay datos para este informe.'), pie())));
}
