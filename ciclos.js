// Ciclos escolares y reinscripción: abrir ciclo, liberar alumnos, inscribirlos y activar el ciclo nuevo.
import { h, chip, vacio, toast, abrirForm, confirmar, rerender } from './ui.js';
import * as D from './datos.js';
const { S } = D;

const estadoCiclo = { activo: 'En curso', preparacion: 'En preparación', cerrado: 'Cerrado' };

function formCiclo(c) {
  abrirForm({
    titulo: c ? 'Renombrar ciclo' : 'Abrir ciclo nuevo', guardar: c ? 'Guardar' : 'Abrir ciclo',
    valores: c ? { nombre: c.nombre } : { nombre: '' },
    campos: [{ k: 'nombre', t: 'text', l: 'Nombre del ciclo', req: true, max: 9, ayuda: 'Por ejemplo: 2027-2028', valida: (v) => (/^\d{4}-\d{4}$/.test(v) ? '' : 'Usa el formato 2027-2028.') }],
    onOk: (v) => {
      if (D.DB.ciclos.some((x) => x !== c && x.nombre === v.nombre)) return 'Ya existe un ciclo con ese nombre.';
      if (c) c.nombre = v.nombre;
      else D.DB.ciclos.push({ id: D.uid('c'), nombre: v.nombre, estado: 'preparacion' });
      D.guardar(); rerender(); toast(c ? 'Ciclo renombrado.' : 'Ciclo abierto. Crea sus grupos y empieza a liberar alumnos.');
    },
  });
}

async function activar(prep, act, pendientes) {
  const ok = await confirmar({
    titulo: `Activar el ciclo ${prep.nombre}`,
    texto: `El ciclo ${act.nombre} pasará a cerrado y solo se podrá consultar. ${pendientes ? `Hay ${pendientes} ${pendientes === 1 ? 'alumno liberado' : 'alumnos liberados'} sin inscribir; podrás inscribirlos después, pero ya no desde esta pantalla.` : ''} Este paso no se puede deshacer.`,
    ok: 'Activar ciclo',
  });
  if (!ok) return;
  act.estado = 'cerrado'; prep.estado = 'activo'; S.ciclo = prep.id;
  D.bitacora('ciclos', `Activó el ciclo ${prep.nombre} y cerró ${act.nombre}`);
  D.guardar(); location.hash = '#/'; rerender(); toast(`Ciclo ${prep.nombre} activado.`);
}

function inscribir(a, grupoId, prep) {
  const g = D.grupo(grupoId);
  if (!g) return;
  D.DB.alumnos.push({
    id: D.uid('l'), personaId: a.personaId, nombres: a.nombres, apellidos: a.apellidos, curp: a.curp, fechaNac: a.fechaNac, contactos: JSON.parse(JSON.stringify(a.contactos || [])),
    grupoId, estado: 'activo', motivoBaja: '', fechaBaja: '', liberado: false,
  });
  D.bitacora('ciclos', `Inscribió a ${D.nombreAlumno(a)} en ${D.nivel(g.nivelId).nombre} ${D.nombreGrupo(g)} (${prep.nombre})`);
  D.guardar(); rerender(); toast('Alumno inscrito en ' + D.nombreGrupo(g) + '.');
}

export function reinscripcion() {
  if (D.esDoc()) return vacio('Sin acceso', 'Esta pantalla es de Administración, Dirección y Control escolar.');
  const act = D.cicloActivo(), prep = D.DB.ciclos.find((c) => c.estado === 'preparacion');
  const admin = D.esAdmin();
  const nivs = D.DB.niveles.filter((n) => n.activo && D.ve(n.id));
  const acc = [];
  if (admin && !prep) acc.push(h('button', { class: 'btn', type: 'button', onclick: () => formCiclo() }, 'Abrir ciclo nuevo'));
  const ciclosEl = h('div', { class: 'ciclos' }, D.DB.ciclos.map((c) => h('div', { class: 'ciclo-i' + (c.estado === 'activo' ? ' on' : '') },
    h('b', {}, c.nombre), chip(estadoCiclo[c.estado], c.estado === 'cerrado' ? 'gris' : ''),
    admin && c.estado !== 'cerrado' && h('button', { class: 'btn sec peq', type: 'button', onclick: () => formCiclo(c) }, 'Renombrar'))));
  if (!prep) {
    return h('div', {}, h('div', { class: 'cab' }, h('div', {}, h('h1', {}, 'Reinscripción'), h('p', { class: 'sub' }, 'Ciclos escolares y paso de alumnos al ciclo siguiente.')), h('div', { class: 'acc' }, acc)),
      ciclosEl,
      vacio('No hay un ciclo en preparación', admin ? 'Abre el ciclo nuevo para crear sus grupos y empezar a liberar e inscribir alumnos. El ciclo actual sigue en curso hasta que lo actives.' : 'Administración abre el ciclo nuevo cuando sea momento de reinscribir.', admin ? h('button', { class: 'btn', type: 'button', onclick: () => formCiclo() }, 'Abrir ciclo nuevo') : null));
  }
  // filtros
  if (!S.reNivel || !nivs.some((n) => n.id === S.reNivel)) S.reNivel = nivs.some((n) => n.id === S.nivel) ? S.nivel : nivs[0]?.id;
  const destinos = D.DB.grupos.filter((g) => g.cicloId === prep.id && D.registra(g.nivelId) && D.nivel(g.nivelId).activo)
    .sort((a, b) => D.nivel(a.nivelId).nombre.localeCompare(D.nivel(b.nivelId).nombre) || a.grado - b.grado || a.letra.localeCompare(b.letra));
  const origen = D.DB.alumnos.filter((a) => a.estado === 'activo' && D.grupo(a.grupoId)?.cicloId === act.id);
  const filas = origen.filter((a) => {
    const g = D.grupo(a.grupoId), ins = D.inscripcionEn(a.personaId, prep.id);
    return (g.nivelId === S.reNivel && D.ve(g.nivelId)) || (a.liberado && !ins && g.nivelId !== S.reNivel);
  }).sort((a, b) => D.grupo(a.grupoId).grado - D.grupo(b.grupoId).grado || D.grupo(a.grupoId).letra.localeCompare(D.grupo(b.grupoId).letra) || D.nombreAlumno(a).localeCompare(D.nombreAlumno(b), 'es'));
  const cuenta = { sin: 0, lib: 0, ins: 0 };
  for (const a of origen.filter((x) => D.ve(D.grupo(x.grupoId).nivelId))) { if (D.inscripcionEn(a.personaId, prep.id)) cuenta.ins++; else if (a.liberado) cuenta.lib++; else cuenta.sin++; }
  const pendientes = origen.filter((a) => a.liberado && !D.inscripcionEn(a.personaId, prep.id)).length;
  if (admin) acc.push(h('button', { class: 'btn', type: 'button', onclick: () => activar(prep, act, pendientes) }, `Activar ciclo ${prep.nombre}`));
  const selN = h('select', { 'aria-label': 'Nivel' }, nivs.map((n) => h('option', { value: n.id }, n.nombre)));
  selN.value = S.reNivel; selN.addEventListener('change', () => { S.reNivel = selN.value; rerender(); });
  const liberarTodos = h('button', { class: 'btn sec', type: 'button', onclick: async () => {
    const lista = origen.filter((a) => D.grupo(a.grupoId).nivelId === S.reNivel && !a.liberado && !D.inscripcionEn(a.personaId, prep.id));
    if (!lista.length) { toast('No hay alumnos por liberar en este nivel.'); return; }
    if (!(await confirmar({ titulo: 'Liberar a todo el nivel', texto: `Se liberarán ${lista.length} alumnos de ${D.nivel(S.reNivel).nombre}. Luego inscribes a cada uno en el grado y grupo que corresponda. Quienes no deban continuar, déjalos sin liberar o dalos de baja.`, ok: 'Liberar a todos' }))) return;
    lista.forEach((a) => { a.liberado = true; }); D.bitacora('ciclos', `Liberó a ${lista.length} alumnos de ${D.nivel(S.reNivel).nombre}`); D.guardar(); rerender(); toast('Alumnos liberados.');
  } }, 'Liberar a todo el nivel');
  const fila = (a) => {
    const g = D.grupo(a.grupoId), ins = D.inscripcionEn(a.personaId, prep.id), fin = D.finalGeneral(g.id, a.id);
    let estado, accion;
    if (ins) {
      const gi = D.grupo(ins.grupoId);
      estado = chip(`Inscrito en ${D.nivel(gi.nivelId).nombre} ${D.nombreGrupo(gi)}`, '');
      accion = !D.alumnoTieneCal(ins.id) && D.registra(gi.nivelId) ? h('button', { class: 'btn sec peq', type: 'button', onclick: () => { D.DB.alumnos = D.DB.alumnos.filter((x) => x !== ins); D.guardar(); rerender(); toast('Inscripción quitada.'); } }, 'Quitar inscripción') : null;
    } else if (a.liberado) {
      estado = chip('Liberado', 'ol');
      const sel = h('select', { 'aria-label': 'Grupo del ciclo nuevo para ' + D.nombreAlumno(a) }, h('option', { value: '' }, destinos.length ? 'Elegir grado y grupo' : 'Sin grupos disponibles'), destinos.map((x) => h('option', { value: x.id }, `${D.nivel(x.nivelId).nombre} · ${D.nombreGrupo(x)}`)));
      accion = h('div', { class: 'insc' }, sel,
        h('button', { class: 'btn peq', type: 'button', onclick: () => (sel.value ? inscribir(a, sel.value, prep) : toast('Elige el grado y grupo.', 'mal')) }, 'Inscribir'),
        D.gestiona(g.nivelId) && h('button', { class: 'btn sec peq', type: 'button', onclick: () => { a.liberado = false; D.guardar(); rerender(); } }, 'Quitar liberación'));
    } else {
      estado = chip('Sin decidir', 'gris');
      accion = D.gestiona(g.nivelId) ? h('button', { class: 'btn sec peq', type: 'button', onclick: () => { a.liberado = true; D.bitacora('ciclos', `Liberó a ${D.nombreAlumno(a)}`); D.guardar(); rerender(); } }, 'Liberar') : h('span', { class: 'sub' }, 'Pendiente de Dirección');
    }
    return h('tr', {}, h('td', { 'data-l': 'Alumno', class: 'izq' }, h('b', {}, D.nombreAlumno(a))), h('td', { 'data-l': 'Grupo actual' }, `${D.nivel(g.nivelId).nombre} · ${D.nombreGrupo(g)}`),
      h('td', { 'data-l': 'Promedio final' }, h('span', { class: 'n ' + (fin == null ? 'v' : fin < D.nivel(g.nivelId).minimo ? 'b' : '') }, D.fmt(fin))), h('td', { 'data-l': 'Estado', class: 'izq' }, estado), h('td', { class: 'der' }, accion));
  };
  return h('div', {},
    h('div', { class: 'cab' }, h('div', {}, h('h1', {}, 'Reinscripción'), h('p', { class: 'sub' }, `De ${act.nombre} a ${prep.nombre}.`)), h('div', { class: 'acc' }, acc)),
    ciclosEl,
    h('div', { class: 'aviso' }, h('b', {}, 'Cómo funciona. '), `1) Crea los grupos del ciclo ${prep.nombre} desde cero. 2) Libera a cada alumno que continúa. 3) Inscríbelo en el grado y grupo que le toque, sea cual sea. 4) Administración activa el ciclo nuevo.`,
      ' ', h('button', { class: 'btn sec peq', type: 'button', onclick: () => { S.ciclo = prep.id; location.hash = '#/'; rerender(); } }, `Crear grupos de ${prep.nombre}`)),
    h('div', { class: 'resumen' }, h('div', {}, h('b', {}, cuenta.sin), ' sin decidir'), h('div', {}, h('b', {}, cuenta.lib), ' liberados sin inscribir'), h('div', {}, h('b', {}, cuenta.ins), ' inscritos en el ciclo nuevo')),
    h('div', { class: 'filtros' }, selN, D.gestiona(S.reNivel) && liberarTodos),
    filas.length ? h('div', { class: 'hoja' }, h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, h('th', {}, 'Alumno'), h('th', {}, 'Grupo actual'), h('th', {}, 'Promedio final'), h('th', {}, 'Estado'), h('th', {}, ''))), h('tbody', {}, filas.map(fila))))
      : vacio('No hay alumnos activos en este nivel', 'Los alumnos dados de baja no aparecen aquí.'));
}
