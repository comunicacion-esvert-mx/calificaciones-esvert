import { h, clear, chip, vacio, toast, ventana, confirmar, abrirForm, rerender } from './ui.js';
import * as D from './datos.js';
import { graficasGrupo } from './graficas.js';
const { S } = D;

const ir = (r) => { location.hash = r; };
const fp = (x) => (Number.isInteger(x) ? String(x) : Number(x).toFixed(1));
const sinAcceso = () => vacio('Sin acceso', 'Tu usuario no tiene permiso para ver esta pantalla.', h('a', { class: 'btn', href: '#/' }, 'Ir al inicio'));
const cab = (titulo, sub, acc) => h('div', { class: 'cab' }, h('div', {}, h('h1', {}, titulo), sub && h('p', { class: 'sub' }, sub)), acc && h('div', { class: 'acc' }, acc));

function chipsPeriodo(nid, extra) {
  const ps = D.periodos(nid);
  if (S.p > ps.length) S.p = 1;
  return h('div', { class: 'seg', role: 'group', 'aria-label': 'Periodo' }, ps.map((p) =>
    h('button', { type: 'button', class: 'segb', 'aria-pressed': String(S.p === p), onclick: () => { S.p = p; rerender(); } },
      `${p}.º ${({ trimestre: 'trim.', bimestre: 'bim.', semestre: 'sem.' })[D.nivel(nid).nombrePeriodo.toLowerCase()] || 'per.'}`, D.cerrado(extra || '', p) ? ' 🔒' : '')));
}

// ---------------------------------------------------------------- Login
export function login(entrarFn) {
  const opc = [
    ['u1', 'Administración', 'Ve y administra todo el colegio.'],
    ['u2', 'Dirección de Primaria', 'Registra alumnos, cierra periodos e imprime boletas de su nivel.'],
    ['u3', 'Docente titular', 'Captura sus materias y escribe observaciones de su grupo.'],
    ['u4', 'Control escolar', 'Atiende todos los niveles: registra e inscribe alumnos, imprime boletas y fichas, consulta informes. No captura calificaciones.'],
  ];
  return h('div', { class: 'login' },
    h('img', { src: 'escudo.png', alt: 'Escudo del Colegio Esvert', class: 'login-escudo' }),
    h('h1', {}, 'Calificaciones'),
    h('p', { class: 'sub' }, D.DB.config.institucion + ' · uso interno'),
    h('div', { class: 'aviso' }, h('b', {}, 'Modo demostración. '), 'Los datos son de ejemplo y se guardan solo en este navegador. Entra con un perfil para probar sus permisos.'),
    h('div', { class: 'perfiles' }, opc.map(([id, t, d]) => h('button', { class: 'perfil', type: 'button', onclick: () => entrarFn(id) }, h('b', {}, t), h('span', {}, d)))));
}

// ---------------------------------------------------------------- Inicio
export function inicio() {
  const n = D.nivel(S.nivel);
  if (!n) return vacio('Todavía no hay niveles', 'Agrega el primer nivel desde Catálogo.', D.esAdmin() ? h('a', { class: 'btn', href: '#/catalogo' }, 'Ir a Catálogo') : null);
  const gs = D.gruposDeNivel(n.id).filter((g) => D.gruposVisibles().includes(g));
  const nal = gs.reduce((s, g) => s + D.alumnosDe(g.id).length, 0);
  const sub = `${gs.length} ${gs.length === 1 ? 'grupo' : 'grupos'} · ${nal} alumnos` + (n.cct ? ` · ${n.cct}` : '');
  const nuevo = D.edita(n.id) && h('button', { class: 'btn', type: 'button', onclick: () => formGrupo(n) }, '+ Nuevo grupo');
  const cards = gs.map((g) => {
    const t = D.nivel(g.nivelId), pr = D.promGrupo(g.id, S.p), av = D.avanceGrupo(g.id, S.p), c = D.cerrado(g.id, S.p);
    return h('a', { class: 'grupo', href: '#/grupo/' + g.id },
      h('div', { class: 'g-top' }, h('h3', {}, D.nombreGrupo(g)), c ? chip('Cerrado', 'gris') : null),
      h('p', { class: 'tit' }, 'Titular: ' + D.tituloDoc(D.docente(g.titularId))),
      h('div', { class: 'prom' }, h('strong', { class: D.bajoMinimo(t.id, pr) ? 'bajo' : '' }, D.fmt(pr)), h('span', {}, 'promedio del grupo')),
      h('div', { class: 'barra', role: 'img', 'aria-label': `Captura ${av} por ciento` }, h('i', { style: { width: av + '%' } })),
      h('footer', {}, h('span', {}, D.alumnosDe(g.id).length + ' alumnos'), h('span', { class: 'ab' }, av >= 100 ? 'Captura completa' : `Captura ${av} %`)));
  });
  return h('div', {}, cab(n.nombre, sub, [chipsPeriodo(n.id), D.ve(n.id) && h('a', { class: 'btn sec', href: '#/ficha/nivel/' + n.id }, 'Ficha del nivel'), nuevo]),
    cards.length ? h('section', { class: 'grupos', 'aria-label': 'Grupos' }, cards) : vacio('Aún no hay grupos', D.gestiona(n.id) ? 'Crea el primer grupo de este nivel.' : 'Todavía no tienes grupos asignados en este nivel.', nuevo || null));
}

function formGrupo(n, g) {
  const docs = D.DB.docentes.filter((d) => d.activo);
  abrirForm({
    titulo: g ? 'Editar grupo' : 'Nuevo grupo de ' + n.nombre,
    valores: g ? { grado: g.grado, letra: g.letra, titularId: g.titularId || '' } : { grado: 1, letra: 'A', titularId: '' },
    campos: [
      { k: 'grado', t: 'select', l: 'Grado', opts: D.rango(n.grados).map((x) => [x, x + '.º']), lectura: !!g },
      { k: 'letra', t: 'text', l: 'Grupo', req: true, max: 3, ayuda: 'Por ejemplo: A, B o 1.', valida: (v) => (/^[A-Za-z0-9ÁÉÍÓÚÑ]{1,3}$/.test(v) ? '' : 'Usa hasta 3 letras o números.') },
      { k: 'titularId', t: 'select', l: n.cargoTit || 'Docente titular', opts: [['', 'Sin asignar']].concat(docs.map((d) => [d.id, D.tituloDoc(d)])) },
    ],
    onOk: (v) => {
      const grado = Number(v.grado), letra = v.letra.toUpperCase();
      if (D.DB.grupos.some((x) => x.nivelId === n.id && x.cicloId === D.cicloVista().id && x.grado === grado && x.letra === letra && x !== g)) return `Ya existe el grupo ${grado}.º ${letra}.`;
      if (g) { g.letra = letra; g.titularId = v.titularId || null; } else D.crearGrupo(n.id, grado, letra, v.titularId);
      D.guardar(); rerender(); toast(g ? 'Grupo actualizado.' : 'Grupo creado.');
    },
  });
}

// ---------------------------------------------------------------- Grupo
export function vistaGrupo(gid) {
  const g = D.grupo(gid);
  if (!g || !D.gruposVisibles().includes(g)) return sinAcceso();
  const n = D.nivel(g.nivelId);
  S.nivel = n.id;
  const cerr = D.cerrado(g.id, S.p);
  const tabs = [['materias', 'Materias'], ['alumnos', 'Alumnos'], ['concentrado', 'Concentrado'], ['obs', 'Observaciones'], ['mural', 'Mural'], ['graficas', 'Gráficas']]
    .filter(([k]) => D.verTodasMaterias(g) || k === 'materias' || k === 'alumnos');
  if (!tabs.some(([k]) => k === S.tab)) S.tab = 'materias';
  const acc = [chipsPeriodo(n.id, g.id)];
  if (D.puedeBoleta(g)) acc.push(h('a', { class: 'btn sec', href: '#/imprimir/' + g.id }, 'Imprimir'));
  if (D.edita(n.id)) {
    acc.push(h('button', { class: 'btn ' + (cerr ? 'sec' : ''), type: 'button', onclick: () => cambiarCierre(g, !cerr) }, cerr ? 'Reabrir periodo' : 'Cerrar periodo'));
    acc.push(h('button', { class: 'btn sec', type: 'button', onclick: () => formGrupo(n, g) }, 'Editar'));
  }
  const panel = { materias: pMaterias, alumnos: pAlumnos, concentrado: pConcentrado, obs: pObs, mural: pMural, graficas: pGraficas }[S.tab](g, n);
  return h('div', {},
    h('a', { class: 'volver', href: '#/' }, '← ' + n.nombre),
    cab(`${D.nombreGrupo(g)}`, `${n.nombre} · Titular: ${D.tituloDoc(D.docente(g.titularId))} · ${D.nombrePeriodo(n.id, S.p)}${cerr ? ' (cerrado)' : ''}`, acc),
    cerr && h('div', { class: 'aviso gris' }, 'Este periodo está cerrado: las calificaciones y observaciones no se pueden cambiar.' + (D.gestiona(n.id) ? ' Dirección puede reabrirlo.' : '')),
    h('div', { class: 'pest', role: 'tablist' }, tabs.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.tab === k), onclick: () => { S.tab = k; rerender(); } }, t))),
    panel);
}

async function cambiarCierre(g, cerrar) {
  const n = D.nivel(g.nivelId);
  if (cerrar) {
    const av = D.avanceGrupo(g.id, S.p);
    const ok = await confirmar({ titulo: `Cerrar ${D.nombrePeriodo(n.id, S.p)}`, texto: `${av < 100 ? `La captura va al ${av} %. ` : ''}Al cerrar, nadie podrá cambiar calificaciones ni observaciones de ${D.nombreGrupo(g)} hasta que Dirección o Administración lo reabra.`, ok: 'Cerrar periodo' });
    if (!ok) return;
    D.DB.cierre[g.id + '|' + S.p] = true; D.bitacora(g.id, `Cerró ${D.nombrePeriodo(n.id, S.p)} de ${D.nombreGrupo(g)}`);
  } else {
    const ok = await confirmar({ titulo: 'Reabrir periodo', texto: 'Se podrán volver a cambiar calificaciones y observaciones. El cambio queda en el historial.', ok: 'Reabrir' });
    if (!ok) return;
    delete D.DB.cierre[g.id + '|' + S.p]; D.bitacora(g.id, `Reabrió ${D.nombrePeriodo(n.id, S.p)} de ${D.nombreGrupo(g)}`);
  }
  D.guardar(); rerender(); toast(cerrar ? 'Periodo cerrado.' : 'Periodo reabierto.');
}

function pMaterias(g, n) {
  const filas = D.asigsVisibles(g).map((a) => {
    const m = D.materia(a.materiaId), [ok, t] = D.avance(a.id, S.p), mia = D.esDoc() && a.docenteId === S.user.docenteId;
    return h('div', { class: 'mat' + (mia ? ' mia' : '') },
      h('div', { class: 'mat-n' }, h('b', {}, m.nombre), chip(m.tipo === 'promedio' ? 'Promedio' : 'Logros', m.tipo === 'promedio' ? 'nv' : 'ol')),
      h('div', { class: 'mat-d' }, D.tituloDoc(D.docente(a.docenteId))),
      h('div', { class: 'mat-a' }, h('div', { class: 'barra' }, h('i', { style: { width: (t ? (ok / t) * 100 : 0) + '%' } })), h('small', {}, `${ok} de ${t} alumnos`)),
      h('div', { class: 'mat-b' },
        D.edita(n.id) && h('button', { class: 'btn sec peq', type: 'button', onclick: () => asignarDocente(a) }, 'Docente'),
        h('a', { class: 'btn peq' + (D.puedeCapturar(a, S.p) ? '' : ' sec'), href: '#/captura/' + a.id }, D.puedeCapturar(a, S.p) ? 'Capturar' : 'Ver')));
  });
  return filas.length ? h('div', { class: 'mats' }, filas) : vacio('Este grado todavía no tiene materias', D.gestiona(n.id) ? 'Agrégalas en Catálogo y aparecerán aquí.' : '', D.gestiona(n.id) ? h('a', { class: 'btn', href: '#/catalogo' }, 'Ir a Catálogo') : null);
}
function asignarDocente(a) {
  const m = D.materia(a.materiaId);
  abrirForm({
    titulo: 'Docente de ' + m.nombre, valores: { docenteId: a.docenteId || '' },
    campos: [{ k: 'docenteId', t: 'select', l: 'Docente', opts: [['', 'Sin asignar']].concat(D.DB.docentes.filter((d) => d.activo || d.id === a.docenteId).map((d) => [d.id, D.tituloDoc(d)])) }],
    onOk: (v) => { a.docenteId = v.docenteId || null; D.bitacora(a.id + '|' + S.p, `Asignó a ${D.tituloDoc(D.docente(a.docenteId))} en ${m.nombre}`); D.guardar(); rerender(); toast('Docente asignado.'); },
  });
}

function pAlumnos(g, n) {
  const als = D.alumnosDe(g.id, true);
  const nuevo = D.editaAlumnos(n.id) && h('button', { class: 'btn', type: 'button', onclick: () => formAlumno(null, g.id) }, '+ Registrar alumno');
  if (!als.length) return vacio('Este grupo no tiene alumnos', D.registra(n.id) ? 'Registra al primero con el formulario.' : '', nuevo || null);
  let i = 0;
  return h('div', {}, nuevo && h('div', { class: 'barra-acc' }, nuevo),
    h('div', { class: 'hoja' }, h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, h('th', {}, 'No.'), h('th', {}, 'Alumno'), D.ve(n.id) && h('th', {}, 'Contacto'), D.ve(n.id) && h('th', {}, ''))),
      h('tbody', {}, als.map((a) => h('tr', { class: a.estado === 'baja' ? 'baja' : '' },
        h('td', { 'data-l': 'No.' }, a.estado === 'baja' ? '—' : ++i), h('td', { 'data-l': 'Alumno', class: 'izq' }, D.nombreAlumno(a), a.estado === 'baja' && chip('Baja', 'gris')),
        D.ve(n.id) && h('td', { 'data-l': 'Contacto', class: 'izq' }, D.contactoPrincipal(a)?.nombre || '—'),
        D.ve(n.id) && h('td', { class: 'der' }, D.editaAlumnos(n.id) && h('button', { class: 'btn sec peq', type: 'button', onclick: () => formAlumno(a) }, 'Editar'), ' ', h('a', { class: 'btn sec peq', href: '#/ficha/alumno/' + a.id }, 'Ficha'))))))));
}

function pConcentrado(g, n) {
  const as = D.asigsDe(g.id), als = D.alumnosDe(g.id), lg = D.logros();
  if (!als.length || !as.length) return vacio('Aún no hay datos para el concentrado', 'Necesitas alumnos y materias en este grupo.');
  const head = h('tr', {}, h('th', {}, 'Alumno'), as.map((a) => h('th', {}, D.materia(a.materiaId).nombre)), h('th', {}, 'Promedio'));
  const cel = (a, al) => {
    const m = D.materia(a.materiaId);
    if (m.tipo === 'promedio') { const c = D.calif(a.id, S.p, al.id); return h('td', {}, h('span', { class: 'n ' + clase(n, c) }, D.fmt(c))); }
    const l = D.logroDe(a.id, S.p, al.id);
    return h('td', {}, l?.n != null ? h('span', { class: 'logro' }, lg[l.n]) : '—');
  };
  return h('div', {}, h('div', { class: 'hoja' }, h('table', { class: 'conc' }, h('thead', {}, head),
    h('tbody', {}, als.map((al, i) => { const pg = D.promGeneral(g.id, S.p, al.id); return h('tr', {}, h('td', { class: 'izq' }, `${i + 1}. ${D.nombreAlumno(al)}`), as.map((a) => cel(a, al)), h('td', { class: 'fin ' + (D.bajoMinimo(n.id, pg) ? 'bajo' : '') }, D.fmt(pg))); })))),
  leyenda(n));
}
export const clase = (n, c) => (c == null ? 'v' : c < n.minimo ? 'b' : c < 8 ? 'm' : '');
export const leyenda = (n) => h('div', { class: 'nota' }, h('span', { style: { '--c': 'var(--nivel)' } }, '8.0 o más'), h('span', { style: { '--c': '#E7B957' } }, `${n.minimo.toFixed(1)} a 7.9`), h('span', { style: { '--c': 'var(--bajo)' } }, `Menos de ${n.minimo.toFixed(1)} (mínimo de ${n.nombre})`));

function pObs(g, n) {
  const als = D.alumnosDe(g.id), puede = D.puedeObs(g, S.p);
  if (!als.length) return vacio('Este grupo no tiene alumnos');
  return h('div', {}, h('p', { class: 'sub' }, 'Comentario general de cada alumno para ' + D.nombrePeriodo(n.id, S.p) + '. Sale en la boleta si se elige mostrar observaciones.'),
    h('div', { class: 'obs-lista' }, als.map((al, i) => {
      const ta = h('textarea', { rows: 2, maxlength: 400, disabled: !puede, 'aria-label': 'Observación de ' + D.nombreAlumno(al), placeholder: puede ? 'Escribe una observación…' : '' });
      ta.value = D.obsGeneral(g.id, S.p, al.id);
      ta.addEventListener('change', () => { const k = `${g.id}|${S.p}|${al.id}`; const v = ta.value.trim(); if (v) D.DB.obs[k] = v; else delete D.DB.obs[k]; D.guardar(); toast('Observación guardada.'); });
      return h('div', { class: 'obs' }, h('label', {}, `${i + 1}. ${D.nombreAlumno(al)}`), ta);
    })));
}

function pGraficas(g, n) {
  return h('div', {}, h('p', { class: 'sub' }, 'Resumen visual de ' + D.nombrePeriodo(n.id, S.p) + '. Cambia de periodo con los botones de arriba.'), h('div', { class: 'grafs' }, graficasGrupo(g, n, S.p)));
}

function pMural(g, n) {
  const als = D.alumnosDe(g.id), as = D.numericas(g.id);
  if (!als.length) return vacio('Este grupo no tiene alumnos');
  return h('div', {}, h('div', { class: 'mural' }, als.map((al) => {
    const pg = D.promGeneral(g.id, S.p, al.id);
    const bajas = as.filter((a) => D.bajoMinimo(n.id, D.calif(a.id, S.p, al.id)));
    return h('article', { class: 'tarjeta' + (bajas.length ? ' riesgo' : '') },
      h('div', { class: 'ini', 'aria-hidden': 'true' }, (al.nombres[0] || '') + (al.apellidos[0] || '')),
      h('h3', {}, al.nombres + ' ' + al.apellidos.split(' ')[0]),
      h('div', { class: 'tp' }, h('strong', { class: D.bajoMinimo(n.id, pg) ? 'bajo' : '' }, D.fmt(pg)), h('small', {}, 'promedio')),
      h('div', { class: 'puntos' }, as.map((a) => { const c = D.calif(a.id, S.p, al.id); return h('span', { class: 'n ' + clase(n, c), title: D.materia(a.materiaId).nombre }, D.fmt(c)); })),
      bajas.length ? h('p', { class: 'rie' }, 'Atención: ' + bajas.map((a) => D.materia(a.materiaId).nombre).join(', ')) : null);
  })), leyenda(n));
}

// ---------------------------------------------------------------- Captura
export function captura(aid) {
  const a = D.asig(aid);
  if (!a) return sinAcceso();
  const g = D.grupo(a.grupoId), m = D.materia(a.materiaId), n = D.nivel(g.nivelId);
  if (!D.gruposVisibles().includes(g) || (!D.verTodasMaterias(g) && a.docenteId !== S.user.docenteId)) return sinAcceso();
  S.nivel = n.id;
  const p = S.p, edit = D.puedeCapturar(a, p), als = D.alumnosDe(g.id);
  const cr = D.criterios(a.id, p);
  const estado = h('small', { class: 'guardado', role: 'status' }, '');
  const ok = () => { estado.textContent = 'Guardado ✓'; clearTimeout(ok.t); ok.t = setTimeout(() => (estado.textContent = ''), 2000); };
  const avanceEl = h('small', {}, '');
  const refAv = () => { const [o, t] = D.avance(a.id, p); avanceEl.textContent = `${o} de ${t} alumnos con calificación completa`; };
  let cuerpo;
  if (m.tipo === 'promedio') {
    const filas = [];
    const mat = [];
    als.forEach((al, r) => {
      const fin = h('td', { class: 'fin' }, ''), suma = h('td', { class: 'suma' }, '');
      const pinta = () => { const c = D.calif(a.id, p, al.id), s = D.puntos(a.id, p, al.id); fin.textContent = D.fmt(c); fin.className = 'fin ' + (D.bajoMinimo(n.id, c) ? 'bajo' : ''); suma.textContent = s == null ? '—' : fp(s); };
      const v = D.DB.cal[D.claveCal(a.id, p, al.id)] || {};
      const fila = [];
      const tds = cr.map((c, ci) => {
        const inp = h('input', { class: 'nota-in', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 4, disabled: !edit, 'aria-label': `${c.n} de ${D.nombreAlumno(al)}, máximo ${c.p}`, title: `Máximo ${c.p}`, 'data-c': ci });
        inp.value = v[c.id] != null ? fp(v[c.id]) : '';
        inp.addEventListener('focus', () => inp.select());
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); (mat[r + 1]?.[ci] || inp).focus(); } });
        inp.addEventListener('change', () => {
          const s = inp.value.replace(',', '.').trim();
          const k = D.claveCal(a.id, p, al.id);
          if (s === '') { if (D.DB.cal[k]) { delete D.DB.cal[k][c.id]; if (!Object.keys(D.DB.cal[k]).length) delete D.DB.cal[k]; } inp.removeAttribute('aria-invalid'); }
          else {
            const x = Number(s);
            if (!Number.isFinite(x) || x < 0 || x > c.p) { inp.setAttribute('aria-invalid', 'true'); toast(`En ${c.n} escribe de 0 a ${c.p} (lo que vale el criterio).`, 'mal'); inp.focus(); return; }
            inp.removeAttribute('aria-invalid');
            const y = D.r1(x); inp.value = fp(y);
            (D.DB.cal[k] ||= {})[c.id] = y;
          }
          D.guardar(); pinta(); refAv(); ok();
        });
        fila.push(inp);
        return h('td', {}, inp);
      });
      mat.push(fila); pinta();
      filas.push(h('tr', {}, h('td', { class: 'izq' }, `${r + 1}. ${D.nombreAlumno(al)}`), tds, suma, fin));
    });
    cuerpo = h('div', { class: 'hoja' }, h('table', { class: 'cap' }, h('thead', {}, h('tr', {}, h('th', {}, 'Alumno'), cr.map((c) => h('th', {}, c.n, h('small', {}, 'vale ' + c.p + ' %'))), h('th', {}, 'Suma', h('small', {}, 'de 100')), h('th', {}, 'Calificación', h('small', {}, 'de 0 a 10')))), h('tbody', {}, filas)));
  } else {
    const lg = D.logros();
    const filas = als.map((al, r) => {
      const k = D.claveCal(a.id, p, al.id), cur = D.DB.logro[k] || {};
      const sel = h('select', { disabled: !edit, 'aria-label': 'Nivel de logro de ' + D.nombreAlumno(al) }, h('option', { value: '' }, 'Sin captura'), lg.map((x, i) => h('option', { value: i }, x)));
      sel.value = cur.n != null ? String(cur.n) : '';
      const obs = h('input', { type: 'text', maxlength: 200, disabled: !edit, placeholder: edit ? 'Observación (opcional)' : '', 'aria-label': 'Observación de ' + D.nombreAlumno(al) });
      obs.value = cur.obs || '';
      const guarda = () => { const n2 = sel.value === '' ? null : Number(sel.value); const o = obs.value.trim(); if (n2 == null && !o) delete D.DB.logro[k]; else D.DB.logro[k] = { n: n2, obs: o }; D.guardar(); refAv(); ok(); };
      sel.addEventListener('change', guarda); obs.addEventListener('change', guarda);
      return h('tr', {}, h('td', { class: 'izq' }, `${r + 1}. ${D.nombreAlumno(al)}`), h('td', {}, sel), h('td', { class: 'izq' }, obs));
    });
    cuerpo = h('div', { class: 'hoja' }, h('table', { class: 'cap logros' }, h('thead', {}, h('tr', {}, h('th', {}, 'Alumno'), h('th', {}, 'Nivel de logro'), h('th', {}, 'Observación'))), h('tbody', {}, filas)));
  }
  refAv();
  const hist = D.DB.hist.filter((x) => x.ref === a.id + '|' + p).reverse();
  return h('div', {},
    h('a', { class: 'volver', href: '#/grupo/' + g.id }, '← ' + D.nombreGrupo(g) + ' · ' + n.nombre),
    cab(m.nombre, `${D.nombreGrupo(g)} · ${D.tituloDoc(D.docente(a.docenteId))} · ${D.nombrePeriodo(n.id, p)}`, [chipsPeriodo(n.id, g.id)]),
    !edit && h('div', { class: 'aviso gris' }, D.cerrado(g.id, p) ? 'Periodo cerrado: solo lectura.' : 'Solo lectura: esta materia la captura otro docente.'),
    m.tipo === 'promedio' && h('div', { class: 'pesos' }, h('div', {}, h('b', {}, 'Cómo se calcula: '), cr.map((c) => h('span', { class: 'peso' }, `${c.n} ${c.p} %`))),
      edit && h('button', { class: 'btn sec peq', type: 'button', onclick: () => editarPesos(a, p) }, 'Ajustar pesos')),
    m.tipo === 'promedio' && h('p', { class: 'sub ayuda-cap' }, 'En cada casilla escribe los puntos que obtuvo el alumno, hasta lo que vale el criterio (por ejemplo, un examen que vale 40 % se captura de 0 a 40). La suma llega a 100 y entre 10 es la calificación.'),
    h('div', { class: 'barra-estado' }, avanceEl, estado),
    als.length ? cuerpo : vacio('Este grupo no tiene alumnos', 'Dirección o Administración deben registrarlos primero.'),
    m.tipo === 'promedio' && h('details', { class: 'hist' }, h('summary', {}, `Historial de cambios (${hist.length})`),
      hist.length ? h('ul', {}, hist.map((x) => h('li', {}, h('b', {}, new Date(x.t).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })), ' · ' + x.u + ' · ' + x.texto))) : h('p', { class: 'sub' }, 'Todavía no hay cambios.')));
}

export function editorLista({ titulo, lista, aviso, onGuardar }) {
  let filas = lista.map((c) => ({ ...c }));
  const cont = h('div', { class: 'crit' });
  const tot = h('div', { class: 'tot' });
  const btn = h('button', { class: 'btn', type: 'button' }, 'Guardar');
  const suma = () => filas.reduce((s, c) => s + (Number(c.p) || 0), 0);
  const pinta = () => {
    clear(cont);
    filas.forEach((c, i) => {
      const nom = h('input', { type: 'text', maxlength: 30, placeholder: 'Nombre del criterio', 'aria-label': 'Nombre del criterio ' + (i + 1) });
      nom.value = c.n; nom.addEventListener('input', () => { c.n = nom.value; valida(); });
      const pe = h('input', { type: 'text', inputmode: 'decimal', maxlength: 5, 'aria-label': 'Peso de ' + (c.n || 'criterio ' + (i + 1)) });
      pe.value = c.p; pe.addEventListener('input', () => { c.p = Number(pe.value.replace(',', '.')); valida(); });
      cont.append(h('div', { class: 'crit-f' }, nom, h('span', { class: 'pc' }, pe, '%'), h('button', { class: 'btn sec peq', type: 'button', disabled: filas.length <= 1, 'aria-label': 'Quitar ' + (c.n || 'criterio'), onclick: () => { filas.splice(i, 1); pinta(); } }, 'Quitar')));
    });
    valida();
  };
  const valida = () => {
    const s = suma(), okk = Math.abs(s - 100) < 1e-6 && filas.every((c) => c.n.trim() && c.p >= 0);
    tot.textContent = `Suma: ${Math.round(s * 100) / 100} %` + (Math.abs(s - 100) < 1e-6 ? '' : ' — debe ser 100 %');
    tot.className = 'tot ' + (okk ? 'ok' : 'mal'); btn.disabled = !okk;
  };
  const v = ventana({
    titulo, cuerpo: h('div', {}, aviso && h('p', { class: 'ayuda-b' }, aviso), cont,
      h('button', { class: 'btn sec peq', type: 'button', onclick: () => { if (filas.length < 8) { filas.push({ id: 'c' + Math.random().toString(36).slice(2, 7), n: '', p: 0 }); pinta(); } else toast('Máximo 8 criterios.', 'mal'); } }, '+ Agregar criterio'), tot),
    pie: [h('button', { class: 'btn sec', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'), btn],
  });
  btn.addEventListener('click', () => { onGuardar(filas.map((c) => ({ id: c.id, n: c.n.trim(), p: Number(c.p) }))); v.cerrar(); });
  pinta();
}
function editarPesos(a, p) {
  const m = D.materia(a.materiaId), g = D.grupo(a.grupoId), antes = D.criterios(a.id, p);
  const hay = D.alumnosDe(g.id).some((al) => D.DB.cal[D.claveCal(a.id, p, al.id)]);
  editorLista({
    titulo: `Pesos de ${m.nombre} · ${D.nombrePeriodo(g.nivelId, p)}`, lista: antes,
    aviso: hay ? 'Ya hay calificaciones capturadas. Si cambias un peso, los puntos ya capturados se ajustan en la misma proporción (por ejemplo, 32 de 40 pasa a 40 de 50). Si quitas un criterio, se pierden sus puntos.' : 'Los pesos deben sumar 100 %.',
    onGuardar: (lista) => {
      const ids = new Set(lista.map((c) => c.id)), pesoAntes = Object.fromEntries(antes.map((c) => [c.id, c.p])), pesoNuevo = Object.fromEntries(lista.map((c) => [c.id, c.p]));
      for (const al of D.alumnosDe(g.id, true)) {
        const k = D.claveCal(a.id, p, al.id);
        if (!D.DB.cal[k]) continue;
        for (const id of Object.keys(D.DB.cal[k])) {
          if (!ids.has(id)) { delete D.DB.cal[k][id]; continue; }
          const antesP = pesoAntes[id], nuevoP = pesoNuevo[id];
          if (antesP !== nuevoP) D.DB.cal[k][id] = antesP > 0 ? Math.min(nuevoP, D.r1((D.DB.cal[k][id] * nuevoP) / antesP)) : Math.min(nuevoP, D.DB.cal[k][id]);
        }
      }
      D.fijarCriterios(a.id, p, lista);
      D.bitacora(a.id + '|' + p, 'Cambió los pesos: ' + lista.map((c) => `${c.n} ${c.p} %`).join(', '));
      D.guardar(); rerender(); toast('Pesos actualizados.');
    },
  });
}

// ---------------------------------------------------------------- Alumnos
export function formAlumno(a, gid) {
  const gs = D.DB.grupos.filter((g) => g.cicloId === D.cicloVista().id && D.editaAlumnos(g.nivelId) && D.nivel(g.nivelId).activo).sort((x, y) => x.nivelId.localeCompare(y.nivelId) || x.grado - y.grado || x.letra.localeCompare(y.letra));
  if (!gs.length) { toast('Primero crea un grupo.', 'mal'); return; }
  const cts = a ? D.contactos(a) : [];
  const madre = cts.find((c) => c.tipo === 'Madre') || {}, padre = cts.find((c) => c.tipo === 'Padre') || {};
  const vTel = (v) => (/^[0-9+\s()-]{7,20}$/.test(v) ? '' : 'Escribe un teléfono válido.');
  const vCorreo = (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? '' : 'Escribe un correo válido.');
  const lista = h('div', { class: 'otros' });
  const MAX_OTROS = 4;
  const btnMas = h('button', { class: 'btn sec peq', type: 'button' }, '+ Agregar otro contacto de emergencia');
  const nuevaFila = (c = {}) => {
    const nom = h('input', { placeholder: 'Nombre', maxlength: 80, 'aria-label': 'Nombre del contacto', value: c.nombre || '' });
    const par = h('select', { 'aria-label': 'Parentesco' }, D.TIPOS_CONTACTO.map((t) => h('option', { value: t }, t)));
    par.value = c.tipo || 'Tutor';
    const tel = h('input', { placeholder: 'Teléfono', maxlength: 20, 'aria-label': 'Teléfono del contacto', value: c.telefono || '' });
    const fila = h('div', { class: 'otro' }, nom, par, tel, h('button', { class: 'btn sec peq', type: 'button', 'aria-label': 'Quitar contacto', onclick: () => { fila.remove(); btnMas.hidden = false; } }, 'Quitar'));
    fila._leer = () => ({ tipo: par.value, nombre: nom.value.trim(), telefono: tel.value.trim(), correo: c.correo || '' });
    lista.append(fila);
    btnMas.hidden = lista.children.length >= MAX_OTROS;
  };
  btnMas.addEventListener('click', () => nuevaFila());
  cts.filter((c) => c.tipo !== 'Madre' && c.tipo !== 'Padre').forEach(nuevaFila);
  const leerOtros = () => {
    const out = [];
    for (const f of lista.children) {
      const c = f._leer();
      if (!c.nombre && !c.telefono) continue;
      if (!c.nombre || !c.telefono) return 'Cada contacto adicional necesita nombre y teléfono.';
      if (vTel(c.telefono)) return 'Revisa el teléfono de ' + c.nombre + '.';
      out.push(c);
    }
    return out;
  };
  abrirForm({
    titulo: a ? 'Editar alumno' : 'Registrar alumno', ancho: 'ancha', guardar: a ? 'Guardar cambios' : 'Registrar',
    valores: a ? { ...a, madreNombre: madre.nombre, madreTel: madre.telefono, madreCorreo: madre.correo, padreNombre: padre.nombre, padreTel: padre.telefono, padreCorreo: padre.correo } : { grupoId: gid || (S.grupoF && gs.some((g) => g.id === S.grupoF) ? S.grupoF : gs.find((g) => g.nivelId === S.nivel)?.id || gs[0].id) },
    campos: [
      { k: 'nombres', t: 'text', l: 'Nombre(s)', req: true, max: 60 },
      { k: 'apellidos', t: 'text', l: 'Apellidos', req: true, max: 80 },
      { k: 'grupoId', t: 'select', l: 'Grupo', req: true, opts: gs.map((g) => [g.id, `${D.nivel(g.nivelId).nombre} · ${D.nombreGrupo(g)}`]) },
      { k: 'fechaNac', t: 'date', l: 'Fecha de nacimiento' },
      { k: 'curp', t: 'text', l: 'CURP', max: 18, ayuda: 'Opcional.', valida: (v) => (/^[A-Z]{4}\d{6}[HMX][A-Z]{2}[A-Z]{3}[A-Z0-9]\d$/.test(v.toUpperCase()) ? '' : 'La CURP debe tener 18 caracteres válidos.') },
      { t: 'sec', l: 'Madre' },
      { k: 'madreNombre', t: 'text', l: 'Nombre de la madre', max: 80, ayuda: 'Déjalo vacío si no aplica.' },
      { k: 'madreTel', t: 'text', l: 'Teléfono', max: 20, valida: vTel },
      { k: 'madreCorreo', t: 'email', l: 'Correo', max: 80, valida: vCorreo },
      { t: 'sec', l: 'Padre' },
      { k: 'padreNombre', t: 'text', l: 'Nombre del padre', max: 80, ayuda: 'Déjalo vacío si no aplica.' },
      { k: 'padreTel', t: 'text', l: 'Teléfono', max: 20, valida: vTel },
      { k: 'padreCorreo', t: 'email', l: 'Correo', max: 80, valida: vCorreo },
    ],
    onOk: (v) => {
      v.curp = v.curp.toUpperCase();
      const cs = [];
      for (const [t, n, tel, cor] of [['Madre', 'madreNombre', 'madreTel', 'madreCorreo'], ['Padre', 'padreNombre', 'padreTel', 'padreCorreo']]) {
        if (!v[n] && (v[tel] || v[cor])) return `Escribe el nombre de ${t === 'Madre' ? 'la madre' : 'el padre'} o borra sus datos de contacto.`;
        if (v[n]) cs.push({ tipo: t, nombre: v[n], telefono: v[tel], correo: v[cor] });
      }
      const otros = leerOtros();
      if (typeof otros === 'string') return otros;
      cs.push(...otros);
      const pers = { nombres: v.nombres, apellidos: v.apellidos, curp: v.curp, fechaNac: v.fechaNac, contactos: cs };
      if (a) {
        if (a.grupoId !== v.grupoId && D.alumnoTieneCal(a.id)) return 'Tiene calificaciones en su grupo actual; no se puede cambiar de grupo.';
        a.grupoId = v.grupoId;
        for (const x of D.DB.alumnos) if (x.personaId === a.personaId) Object.assign(x, { ...pers, contactos: JSON.parse(JSON.stringify(cs)) });
      } else D.DB.alumnos.push({ id: D.uid('l'), personaId: D.uid('p'), ...pers, grupoId: v.grupoId, estado: 'activo', motivoBaja: '', fechaBaja: '', liberado: false });
      D.guardar(); rerender(); toast(a ? 'Alumno actualizado.' : 'Alumno registrado.');
    },
    extra: h('div', { class: 'otros' }, h('h4', { class: 'fila sec' }, 'Otros contactos de emergencia'), h('small', { class: 'ayuda' }, 'Abuelos, tíos u otra persona autorizada. Hasta 4.'), lista, btnMas, a && h('div', { class: 'peligro-zona' },
      h('a', { class: 'btn sec', href: '#/ficha/alumno/' + a.id }, 'Imprimir ficha'),
      a.estado === 'activo'
        ? h('button', { class: 'btn sec', type: 'button', onclick: () => { document.querySelector('dialog.dlg')?.querySelector('.x')?.click(); darBaja(a); } }, 'Dar de baja')
        : h('button', { class: 'btn sec', type: 'button', onclick: () => { document.querySelector('dialog.dlg')?.querySelector('.x')?.click(); reactivar(a); } }, 'Reactivar'),
      D.esAdmin() && h('button', { class: 'btn peligro', type: 'button', onclick: () => { document.querySelector('dialog.dlg')?.querySelector('.x')?.click(); eliminarAlumno(a); } }, 'Eliminar definitivamente')))
  });
}
function darBaja(a) {
  abrirForm({
    titulo: 'Dar de baja a ' + D.nombreAlumno(a), guardar: 'Dar de baja',
    campos: [{ k: 'motivo', t: 'select', l: 'Motivo', req: true, opts: [['Cambio de escuela', 'Cambio de escuela'], ['Baja voluntaria', 'Baja voluntaria'], ['Otro', 'Otro']] }, { k: 'nota', t: 'text', l: 'Nota (opcional)', max: 120 }],
    onOk: (v) => { a.estado = 'baja'; a.fechaBaja = D.hoy(); a.motivoBaja = v.motivo + (v.nota ? ': ' + v.nota : ''); D.bitacora(a.grupoId, `Baja de ${D.nombreAlumno(a)} (${a.motivoBaja})`); D.guardar(); rerender(); toast('Alumno dado de baja. Sus calificaciones se conservan.'); },
  });
}
function reactivar(a) { a.estado = 'activo'; a.motivoBaja = ''; a.fechaBaja = ''; D.bitacora(a.grupoId, `Reactivó a ${D.nombreAlumno(a)}`); D.guardar(); rerender(); toast('Alumno reactivado.'); }
async function eliminarAlumno(a) {
  if (D.alumnoTieneCal(a.id)) { toast('Tiene calificaciones: solo puede darse de baja.', 'mal'); return; }
  const ok = await confirmar({ titulo: 'Eliminar definitivamente', texto: `Se borrará a ${D.nombreAlumno(a)} del sistema. No se puede deshacer.`, ok: 'Eliminar', peligro: true });
  if (!ok) return;
  D.DB.alumnos = D.DB.alumnos.filter((x) => x !== a); D.guardar(); rerender(); toast('Alumno eliminado.');
}

export function alumnos() {
  const n = D.nivel(S.nivel);
  if (!n) return vacio('Todavía no hay niveles');
  const gs = D.gruposDeNivel(n.id).filter((g) => D.gruposVisibles().includes(g));
  if (S.grupoF && !gs.some((g) => g.id === S.grupoF)) S.grupoF = '';
  const gestiona = D.ve(n.id);
  const q = S.buscar.trim().toLowerCase();
  let lista = D.DB.alumnos.filter((a) => gs.some((g) => g.id === a.grupoId) && (!S.grupoF || a.grupoId === S.grupoF) && (S.estadoF === 'todos' || a.estado === S.estadoF) && (!q || (D.nombreAlumno(a) + ' ' + D.contactos(a).map((c) => c.nombre).join(' ')).toLowerCase().includes(q)));
  lista.sort((a, b) => D.grupo(a.grupoId).grado - D.grupo(b.grupoId).grado || D.grupo(a.grupoId).letra.localeCompare(D.grupo(b.grupoId).letra) || D.nombreAlumno(a).localeCompare(D.nombreAlumno(b), 'es'));
  const bus = h('input', { type: 'search', placeholder: 'Buscar por alumno o contacto', 'aria-label': 'Buscar alumno', value: S.buscar });
  bus.addEventListener('input', () => { S.buscar = bus.value; clearTimeout(alumnos.t); alumnos.t = setTimeout(() => { rerender(); const e = document.querySelector('input[type=search]'); e?.focus(); e?.setSelectionRange(e.value.length, e.value.length); }, 250); });
  const selG = h('select', { 'aria-label': 'Grupo' }, h('option', { value: '' }, 'Todos los grupos'), gs.map((g) => h('option', { value: g.id }, D.nombreGrupo(g))));
  selG.value = S.grupoF; selG.addEventListener('change', () => { S.grupoF = selG.value; rerender(); });
  const selE = h('select', { 'aria-label': 'Estado' }, [['activo', 'Activos'], ['baja', 'En baja'], ['todos', 'Todos']].map(([v, t]) => h('option', { value: v }, t)));
  selE.value = S.estadoF; selE.addEventListener('change', () => { S.estadoF = selE.value; rerender(); });
  return h('div', {}, cab('Alumnos de ' + n.nombre, `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'}`, D.editaAlumnos(n.id) ? h('button', { class: 'btn', type: 'button', onclick: () => formAlumno(null) }, '+ Registrar alumno') : null),
    h('div', { class: 'filtros' }, bus, selG, selE),
    lista.length ? h('div', { class: 'hoja' }, h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, h('th', {}, 'Alumno'), h('th', {}, 'Grupo'), gestiona && h('th', {}, 'Contacto'), gestiona && h('th', {}, 'Teléfono'), h('th', {}, ''))),
      h('tbody', {}, lista.map((a) => h('tr', { class: a.estado === 'baja' ? 'baja' : '' },
        h('td', { 'data-l': 'Alumno', class: 'izq' }, h('b', {}, D.nombreAlumno(a)), a.estado === 'baja' && chip('Baja', 'gris')),
        h('td', { 'data-l': 'Grupo' }, D.nombreGrupo(D.grupo(a.grupoId))),
        gestiona && h('td', { 'data-l': 'Contacto', class: 'izq' }, D.contactoPrincipal(a)?.nombre || '—'), gestiona && h('td', { 'data-l': 'Teléfono' }, D.contactoPrincipal(a)?.telefono || '—'),
        h('td', { class: 'der' }, gestiona ? [D.editaAlumnos(n.id) && h('button', { class: 'btn sec peq', type: 'button', onclick: () => formAlumno(a) }, 'Editar'), ' ', h('a', { class: 'btn sec peq', href: '#/ficha/alumno/' + a.id }, 'Ficha')] : h('a', { class: 'btn sec peq', href: '#/grupo/' + a.grupoId }, 'Ver grupo')))))))
      : vacio(S.buscar || S.grupoF ? 'Sin resultados' : 'Todavía no hay alumnos', gestiona ? 'Registra alumnos con el botón de arriba.' : ''));
}

// ---------------------------------------------------------------- Docentes
export function docentes() {
  if (D.esDoc() || D.esControl()) return sinAcceso();
  const lista = [...D.DB.docentes].sort((a, b) => D.nombreDocente(a).localeCompare(D.nombreDocente(b), 'es'));
  const admin = D.esAdmin();
  const dirs = [...D.DB.directivos].sort((a, b) => D.nombreDocente(a).localeCompare(D.nombreDocente(b), 'es'));
  return h('div', {}, cab('Docentes', `${lista.filter((d) => d.activo).length} activos`, admin ? h('button', { class: 'btn', type: 'button', onclick: () => formPersona('docente') }, '+ Registrar docente') : null),
    lista.length ? h('div', { class: 'hoja' }, h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, h('th', {}, 'Docente'), h('th', {}, 'Grupos y materias'), h('th', {}, 'Contacto'), h('th', {}, ''))),
      h('tbody', {}, lista.map((d) => {
        const as = D.DB.asig.filter((a) => a.docenteId === d.id && D.grupo(a.grupoId)?.cicloId === D.cicloVista().id), tit = D.DB.grupos.filter((g) => g.titularId === d.id && g.cicloId === D.cicloVista().id);
        return h('tr', { class: d.activo ? '' : 'baja' },
          h('td', { 'data-l': 'Docente', class: 'izq' }, h('b', {}, D.tituloDoc(d)), !d.activo && chip('Inactivo', 'gris')),
          h('td', { 'data-l': 'Grupos', class: 'izq' }, (tit.length ? 'Titular de ' + tit.map(D.nombreGrupo).join(', ') + '. ' : '') + `${as.length} ${as.length === 1 ? 'materia asignada' : 'materias asignadas'}`),
          h('td', { 'data-l': 'Contacto', class: 'izq' }, d.correo || d.telefono || '—'),
          h('td', { class: 'der' }, admin && h('button', { class: 'btn sec peq', type: 'button', onclick: () => formPersona('docente', d) }, 'Editar'), ' ', h('a', { class: 'btn sec peq', href: '#/ficha/docente/' + d.id }, 'Ficha')));
      })))) : vacio('Todavía no hay docentes', admin ? 'Registra al primero con el formulario.' : ''),
    admin && h('div', {},
      h('div', { class: 'cab sec2' }, h('div', {}, h('h2', { class: 'sec' }, 'Direcciones'), h('p', { class: 'sub' }, 'Quienes firman las boletas de cada nivel. Asigna la dirección en la ficha del nivel, en Catálogo.')), h('div', { class: 'acc' }, h('button', { class: 'btn', type: 'button', onclick: () => formPersona('dir') }, '+ Registrar dirección'))),
      dirs.length ? h('div', { class: 'hoja' }, h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, h('th', {}, 'Nombre'), h('th', {}, 'Niveles a su cargo'), h('th', {}, 'Contacto'), h('th', {}, ''))),
        h('tbody', {}, dirs.map((d) => h('tr', { class: d.activo ? '' : 'baja' },
          h('td', { 'data-l': 'Nombre', class: 'izq' }, h('b', {}, D.tituloDoc(d)), !d.activo && chip('Inactivo', 'gris')),
          h('td', { 'data-l': 'Niveles', class: 'izq' }, D.DB.niveles.filter((n) => n.directorId === d.id).map((n) => n.nombre).join(', ') || 'Sin nivel asignado'),
          h('td', { 'data-l': 'Contacto', class: 'izq' }, d.correo || d.telefono || '—'),
          h('td', { class: 'der' }, h('button', { class: 'btn sec peq', type: 'button', onclick: () => formPersona('dir', d) }, 'Editar'), ' ', h('a', { class: 'btn sec peq', href: '#/ficha/dir/' + d.id }, 'Ficha'))))))) : vacio('Todavía no hay direcciones', 'Registra la primera con el formulario.')));
}
function formPersona(tipo, d) {
  const dir = tipo === 'dir', lista = dir ? D.DB.directivos : D.DB.docentes, et = dir ? 'dirección' : 'docente';
  const mail = (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? '' : 'Escribe un correo válido.');
  abrirForm({
    titulo: d ? 'Editar ' + et : 'Registrar ' + et, ancho: 'ancha', guardar: d ? 'Guardar cambios' : 'Registrar', valores: d || { titulo: '' },
    campos: [
      { k: 'titulo', t: 'select', l: 'Tratamiento', opts: [['', 'Sin tratamiento'], ['Mtro.', 'Mtro.'], ['Mtra.', 'Mtra.'], ['Prof.', 'Prof.'], ['Profra.', 'Profra.'], ['Lic.', 'Lic.'], ['Ing.', 'Ing.'], ['Dr.', 'Dr.'], ['Dra.', 'Dra.']] },
      { k: 'nombres', t: 'text', l: 'Nombre(s)', req: true, max: 60 },
      { k: 'apellidos', t: 'text', l: 'Apellidos', req: true, max: 80 },
      dir && { k: 'puesto', t: 'text', l: 'Puesto o cargo', max: 60, ayuda: 'Ejemplo: Dirección de Primaria' },
      { k: 'correo', t: 'email', l: 'Correo', max: 80, valida: mail },
      { k: 'telefono', t: 'text', l: 'Teléfono', max: 20, valida: (v) => (/^[0-9+\s()-]{7,20}$/.test(v) ? '' : 'Escribe un teléfono válido.') },
      { k: 'domicilio', t: 'text', l: 'Domicilio', max: 140 },
      { k: 'fechaNac', t: 'date', l: 'Fecha de nacimiento' },
      { k: 'curp', t: 'text', l: 'CURP', max: 18, valida: (v) => (/^[A-Z]{4}\d{6}[HMX][A-Z]{2}[A-Z]{3}[A-Z0-9]\d$/.test(v.toUpperCase()) ? '' : 'La CURP debe tener 18 caracteres válidos.') },
      { k: 'cedula', t: 'text', l: 'Cédula profesional', max: 20 },
      { k: 'fechaIngreso', t: 'date', l: 'Fecha de ingreso al colegio' },
    ].filter(Boolean),
    extra: d && h('div', { class: 'peligro-zona' },
      h('button', { class: 'btn sec', type: 'button', onclick: () => { document.querySelector('dialog.dlg .x')?.click(); d.activo = !d.activo; D.guardar(); rerender(); toast(d.activo ? 'Activado.' : 'Desactivado.'); } }, d.activo ? 'Desactivar' : 'Activar'),
      h('button', { class: 'btn peligro', type: 'button', onclick: async () => { document.querySelector('dialog.dlg .x')?.click(); await eliminarPersona(tipo, d); } }, 'Eliminar')),
    onOk: (v) => { v.curp = (v.curp || '').toUpperCase(); if (d) Object.assign(d, v); else lista.push({ id: D.uid(dir ? 'v' : 'd'), ...v, activo: true }); D.guardar(); rerender(); toast(d ? 'Datos actualizados.' : 'Registrado.'); },
  });
}
async function eliminarPersona(tipo, d) {
  const dir = tipo === 'dir';
  if (dir ? D.DB.niveles.some((n) => n.directorId === d.id) : (D.DB.asig.some((a) => a.docenteId === d.id) || D.DB.grupos.some((g) => g.titularId === d.id))) { toast(dir ? 'Está asignada como dirección de un nivel. Cambia la ficha del nivel o desactívala.' : 'Tiene grupos o materias asignadas. Desactívalo o cambia sus asignaciones.', 'mal'); return; }
  const ok = await confirmar({ titulo: 'Eliminar', texto: `Se borrará a ${D.nombreDocente(d)}. No se puede deshacer.`, ok: 'Eliminar', peligro: true });
  if (!ok) return;
  if (dir) D.DB.directivos = D.DB.directivos.filter((x) => x !== d); else D.DB.docentes = D.DB.docentes.filter((x) => x !== d);
  D.guardar(); rerender(); toast('Eliminado.');
}

// ---------------------------------------------------------------- Catálogo
export function catalogo() {
  if (D.esDoc() || D.esControl()) return sinAcceso();
  const admin = D.esAdmin();
  const niveles = D.DB.niveles.filter((n) => admin || D.gestiona(n.id));
  const n = D.nivel(S.nivel);
  S.gradoCat = S.gradoCat && n && S.gradoCat <= n.grados ? S.gradoCat : 1;
  return h('div', {}, cab('Catálogo', 'Niveles, materias y criterios de evaluación.'),
    h('h2', { class: 'sec' }, 'Niveles'),
    h('div', { class: 'niveles' }, niveles.map(cartaNivel), admin && h('button', { class: 'nivel nuevo', type: 'button', onclick: () => formNivel() }, h('b', {}, '+ Agregar nivel'), h('span', {}, 'Preparatoria general, tecnológica u otro.'))),
    n && D.gestiona(n.id) && h('div', {},
      h('h2', { class: 'sec' }, 'Materias de ' + n.nombre),
      h('p', { class: 'sub' }, 'Cada grado tiene su propia lista. El tipo de evaluación se define por materia.'),
      h('div', { class: 'fila-acc' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'Grado' }, D.rango(n.grados).map((g) => h('button', { type: 'button', class: 'segb', 'aria-pressed': String(S.gradoCat === g), onclick: () => { S.gradoCat = g; rerender(); } }, g + '.º'))), h('a', { class: 'btn sec peq', href: '#/ficha/grado/' + n.id + '~' + S.gradoCat }, 'Ficha del grado')),
      listaMaterias(n, S.gradoCat),
      h('h2', { class: 'sec' }, 'Criterios de evaluación de ' + n.nombre),
      h('p', { class: 'sub' }, 'Plantilla que se aplica a cada materia con promedio. Cada docente puede ajustar sus pesos; los cambios quedan en el historial.'),
      h('div', { class: 'pesos' }, h('div', {}, n.plantilla.map((c) => h('span', { class: 'peso' }, `${c.n} ${c.p} %`))), h('button', { class: 'btn sec peq', type: 'button', onclick: () => editorLista({ titulo: 'Plantilla de ' + n.nombre, lista: n.plantilla, aviso: 'Se usa en las materias que no tengan pesos propios. Los pesos deben sumar 100 %.', onGuardar: (l) => { n.plantilla = l; D.guardar(); rerender(); toast('Plantilla actualizada.'); } }) }, 'Editar plantilla'))),
    admin && h('div', {},
      h('h2', { class: 'sec' }, 'General'),
      h('div', { class: 'gen' },
        h('div', {}, h('b', {}, 'Ciclos escolares: '), D.DB.ciclos.map((c) => chip(c.nombre + ' · ' + ({ activo: 'en curso', preparacion: 'en preparación', cerrado: 'cerrado' })[c.estado], c.estado === 'cerrado' ? 'gris' : '')), ' ', h('a', { class: 'btn sec peq', href: '#/reinscripcion' }, 'Reinscripción y ciclos')),
        h('div', {}, h('b', {}, 'Niveles de logro: '), D.logros().join(' · '), ' ', h('button', { class: 'btn sec peq', type: 'button', onclick: formLogros }, 'Editar')),
        h('div', {}, h('b', {}, 'Datos de demostración: '), h('button', { class: 'btn sec peq', type: 'button', onclick: async () => { if (await confirmar({ titulo: 'Reiniciar demostración', texto: 'Se borran los cambios hechos en este navegador y vuelven los datos de ejemplo.', ok: 'Reiniciar', peligro: true })) { D.reiniciar(); location.hash = '#/'; rerender(); } } }, 'Volver a los datos de ejemplo')))));
}
function cartaNivel(n) {
  const admin = D.esAdmin(), gr = D.gruposDeNivel(n.id).length;
  return h('article', { class: 'nivel' + (n.activo ? '' : ' off'), style: { '--nc': n.color } },
    h('div', { class: 'nv-top' }, h('span', { class: 'sw', 'aria-hidden': 'true' }), h('h3', {}, n.nombre), !n.activo && chip('Inactivo', 'gris')),
    h('p', {}, `${n.grados} grados · ${gr} grupos · mínimo ${n.minimo.toFixed(1)} · ${n.periodos} periodos`),
    h('p', { class: 'sub' }, 'Dirección: ' + (D.tituloDoc(D.directorDe(n.id)) === 'Sin asignar' ? 'sin asignar' : D.tituloDoc(D.directorDe(n.id)))),
    h('p', { class: 'sub' }, n.cct || 'Sin CCT'), h('div', { class: 'acc' },
      h('button', { class: 'btn sec peq', type: 'button', onclick: () => formNivel(n) }, 'Editar ficha'),
      h('a', { class: 'btn sec peq', href: '#/ficha/nivel/' + n.id }, 'Imprimir ficha'),
      admin && h('button', { class: 'btn sec peq', type: 'button', onclick: () => { n.activo = !n.activo; if (!n.activo && S.nivel === n.id) S.nivel = null; D.guardar(); rerender(); toast(n.activo ? 'Nivel activado.' : 'Nivel desactivado.'); } }, n.activo ? 'Desactivar' : 'Activar'),
      admin && !D.DB.grupos.some((x) => x.nivelId === n.id) && h('button', { class: 'btn peligro peq', type: 'button', onclick: async () => { if (await confirmar({ titulo: 'Eliminar nivel', texto: `Se borrará ${n.nombre} y sus materias.`, ok: 'Eliminar', peligro: true })) { D.DB.niveles = D.DB.niveles.filter((x) => x !== n); D.DB.materias = D.DB.materias.filter((m) => m.nivelId !== n.id); if (S.nivel === n.id) S.nivel = null; D.guardar(); rerender(); } } }, 'Eliminar')));
}
function formNivel(n) {
  const nuevo = !n, tieneG = n && D.DB.grupos.some((g) => g.nivelId === n.id), maxG = n ? Math.max(1, ...D.DB.grupos.filter((g) => g.nivelId === n.id).map((g) => g.grado)) : 1;
  abrirForm({
    titulo: nuevo ? 'Agregar nivel' : 'Ficha de ' + n.nombre, ancho: 'ancha', guardar: nuevo ? 'Agregar nivel' : 'Guardar ficha',
    valores: n || { directorId: '', color: '#7A5BB5', grados: 3, minimo: 6, periodos: 3, nombrePeriodo: 'Trimestre', turno: 'Matutino', modalidad: 'Escolarizada', cargoTit: 'Docente titular', leyenda: 'Documento de uso interno del plantel. No sustituye los documentos oficiales.' },
    campos: [
      { k: 'nombre', t: 'text', l: 'Nombre del nivel', req: true, max: 40, ayuda: 'Por ejemplo: Preparatoria general o Preparatoria tecnológica.', lectura: !D.esAdmin() },
      { k: 'color', t: 'color', l: 'Color del nivel', lectura: !D.esAdmin() },
      { k: 'grados', t: 'number', l: 'Número de grados', req: true, min: 1, valida: (v) => (!Number.isInteger(v) || v < 1 || v > 12 ? 'Entre 1 y 12.' : n && v < maxG ? `Hay grupos de ${maxG}.º grado.` : ''), lectura: !D.esAdmin() },
      { k: 'minimo', t: 'number', l: 'Mínimo aprobatorio', req: true, valida: (v) => (v < 0 || v > 10 ? 'Entre 0 y 10.' : '') },
      { k: 'periodos', t: 'number', l: 'Número de periodos', req: true, lectura: tieneG || !D.esAdmin(), ayuda: tieneG ? 'No se puede cambiar cuando ya hay grupos.' : '', valida: (v) => (!Number.isInteger(v) || v < 1 || v > 6 ? 'Entre 1 y 6.' : '') },
      { k: 'nombrePeriodo', t: 'select', l: 'Nombre del periodo', opts: ['Trimestre', 'Bimestre', 'Semestre', 'Periodo'].map((x) => [x, x]), lectura: !D.esAdmin() },
      { k: 'cct', t: 'text', l: 'CCT (clave de centro de trabajo)', max: 30 },
      { k: 'rvoe', t: 'text', l: 'RVOE o clave de incorporación', max: 40 },
      { k: 'turno', t: 'select', l: 'Turno', opts: ['Matutino', 'Vespertino', 'Mixto'].map((x) => [x, x]) },
      { k: 'modalidad', t: 'select', l: 'Modalidad', opts: ['Escolarizada', 'Mixta', 'No escolarizada'].map((x) => [x, x]) },
      { k: 'zona', t: 'text', l: 'Zona escolar o sector', max: 30 },
      { k: 'directorId', t: 'select', l: 'Dirección del nivel (firma)', opts: [['', 'Sin asignar']].concat(D.DB.directivos.filter((x) => x.activo || (n && x.id === n.directorId)).map((x) => [x.id, D.tituloDoc(x)])), ayuda: 'Se registran en Docentes → Direcciones.' },
      { k: 'cargoDir', t: 'text', l: 'Cargo de la dirección', max: 60, ayuda: 'Ejemplo: Dirección de Primaria' },
      { k: 'cargoTit', t: 'text', l: 'Cargo del titular (firma)', max: 40, ayuda: 'Ejemplo: Docente titular o Educadora titular' },
      { k: 'domicilio', t: 'text', l: 'Domicilio', max: 120 },
      { k: 'telefono', t: 'text', l: 'Teléfono', max: 20 },
      { k: 'correo', t: 'email', l: 'Correo', max: 80, valida: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? '' : 'Escribe un correo válido.') },
      { k: 'leyenda', t: 'textarea', l: 'Leyenda al pie de la boleta', max: 200 },
    ],
    onOk: (v) => {
      v.grados = Number(v.grados); v.minimo = Math.round(v.minimo * 10) / 10; v.periodos = Number(v.periodos);
      if (v.nombre && D.DB.niveles.some((x) => x !== n && x.nombre.toLowerCase() === v.nombre.toLowerCase())) return 'Ya existe un nivel con ese nombre.';
      if (n) Object.assign(n, v);
      else { const nn = { id: D.uid('n'), ...v, plantilla: [{ id: 'c1', n: 'Exámenes', p: 40 }, { id: 'c2', n: 'Tareas', p: 20 }, { id: 'c3', n: 'Participación', p: 20 }, { id: 'c4', n: 'Proyecto', p: 20 }], activo: true }; D.DB.niveles.push(nn); S.nivel = nn.id; S.gradoCat = 1; }
      D.guardar(); rerender(); toast(nuevo ? 'Nivel agregado. Ahora agrega sus materias por grado.' : 'Ficha actualizada.');
    },
  });
}
function listaMaterias(n, grado) {
  const ms = D.materiasDe(n.id, grado);
  return h('div', {}, h('div', { class: 'hoja' }, ms.length ? h('table', { class: 'tc' }, h('thead', {}, h('tr', {}, h('th', {}, 'Materia'), h('th', {}, 'Se evalúa con'), h('th', {}, ''))),
    h('tbody', {}, ms.map((m) => h('tr', {}, h('td', { 'data-l': 'Materia', class: 'izq' }, h('b', {}, m.nombre)), h('td', { 'data-l': 'Se evalúa con' }, chip(m.tipo === 'promedio' ? 'Promedio' : 'Logros y observaciones', m.tipo === 'promedio' ? 'nv' : 'ol')),
      h('td', { class: 'der' }, h('button', { class: 'btn sec peq', type: 'button', onclick: () => formMateria(n, m) }, 'Editar')))))) : vacio('Este grado todavía no tiene materias', 'Agrega la primera.')),
  h('div', { class: 'barra-acc' }, h('button', { class: 'btn', type: 'button', onclick: () => formMateria(n, null, grado) }, '+ Agregar materia')));
}
function formMateria(n, m, grado) {
  const bloq = m && D.materiaTieneCal(m.id);
  abrirForm({
    titulo: m ? 'Editar materia' : 'Nueva materia', valores: m || { tipo: 'promedio', aplicar: String(grado) },
    campos: [
      { k: 'nombre', t: 'text', l: 'Nombre de la materia', req: true, max: 60 },
      { k: 'tipo', t: 'select', l: 'Se evalúa con', opts: [['promedio', 'Promedio (calificación de 0 a 10)'], ['logros', 'Logros y observaciones (sin número)']], lectura: bloq, ayuda: bloq ? 'Ya tiene calificaciones capturadas, no se puede cambiar.' : 'Las materias con logros no cuentan para el promedio general.' },
      !m && { k: 'aplicar', t: 'select', l: 'Aplicar a', opts: [['todos', 'Todos los grados de ' + n.nombre]].concat(D.rango(n.grados).map((x) => [String(x), x + '.º grado'])) },
    ].filter(Boolean),
    extra: m && h('div', { class: 'peligro-zona' }, h('button', { class: 'btn peligro', type: 'button', onclick: async () => {
      document.querySelector('dialog.dlg .x')?.click();
      if (D.materiaTieneCal(m.id)) { toast('Tiene calificaciones capturadas; no se puede eliminar.', 'mal'); return; }
      if (await confirmar({ titulo: 'Eliminar materia', texto: `Se quitará ${m.nombre} de ${m.grado}.º grado y de sus grupos.`, ok: 'Eliminar', peligro: true })) {
        for (const a of D.DB.asig.filter((x) => x.materiaId === m.id)) D.borrarClavesAsig(a.id);
        D.DB.asig = D.DB.asig.filter((x) => x.materiaId !== m.id); D.DB.materias = D.DB.materias.filter((x) => x !== m); D.guardar(); rerender(); toast('Materia eliminada.');
      }
    } }, 'Eliminar materia')),
    onOk: (v) => {
      if (m) { m.nombre = v.nombre; if (!bloq) m.tipo = v.tipo; D.guardar(); rerender(); toast('Materia actualizada.'); return; }
      const gr = v.aplicar === 'todos' ? D.rango(n.grados) : [Number(v.aplicar)];
      for (const g of gr) {
        if (D.materiasDe(n.id, g).some((x) => x.nombre.toLowerCase() === v.nombre.toLowerCase())) continue;
        const orden = Math.max(0, ...D.DB.materias.map((x) => x.orden)) + 1;
        const nm = { id: D.uid('m'), nivelId: n.id, grado: g, nombre: v.nombre, tipo: v.tipo, orden };
        D.DB.materias.push(nm); D.sincronizarMateria(nm);
      }
      D.guardar(); rerender(); toast('Materia agregada.');
    },
  });
}
function formLogros() {
  abrirForm({
    titulo: 'Niveles de logro', valores: { lista: D.logros().join('\n') }, guardar: 'Guardar',
    campos: [{ k: 'lista', t: 'textarea', l: 'Un nivel por línea, de menor a mayor', rows: 6, max: 300, req: true, ayuda: 'Entre 2 y 6 niveles. Si cambias el orden, las capturas ya hechas conservan la posición.' }],
    onOk: (v) => { const l = v.lista.split('\n').map((x) => x.trim()).filter(Boolean); if (l.length < 2 || l.length > 6) return 'Escribe entre 2 y 6 niveles.'; if (l.length < D.logros().length && Object.keys(D.DB.logro).length) return 'No se pueden quitar niveles cuando ya hay capturas. Puedes renombrarlos.'; D.DB.config.logros = l; D.guardar(); rerender(); toast('Niveles de logro actualizados.'); },
  });
}
