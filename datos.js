// Datos, reglas de negocio y permisos (modo demostración: se guarda en este navegador).
const KEY = 'esvert_calif_v1';
export let DB = null;
export const S = { user: null, ciclo: null, nivel: null, p: 1, tab: 'materias', buscar: '', grupoF: '', estadoF: 'activo' };

export const uid = (p) => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const r1 = (x) => Math.round(x * 10 + 1e-9) / 10;
export const rango = (n) => Array.from({ length: n }, (_, i) => i + 1);
export const fmt = (x) => (x == null ? '—' : Number(x).toFixed(1));

export function guardar() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch {} }
export function cargar() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (d && d.v === 3) { // migra v3 → v4: tutor/teléfono/correo pasan a contactos
    for (const a of d.alumnos) {
      a.contactos = a.tutor || a.telefono || a.correo ? [{ tipo: 'Tutor', nombre: a.tutor || '', telefono: a.telefono || '', correo: a.correo || '' }] : [];
      delete a.tutor; delete a.telefono; delete a.correo;
    }
    d.v = 4;
  }
  DB = d && d.v === 4 ? d : semilla();
  guardar();
  try { const u = JSON.parse(sessionStorage.getItem('esvert_calif_user') || 'null'); if (u && DB.usuarios.some((x) => x.id === u.id)) S.user = DB.usuarios.find((x) => x.id === u.id); } catch {}
}
export function reiniciar() { DB = semilla(); guardar(); S.user = null; S.nivel = null; S.ciclo = null; sessionStorage.removeItem('esvert_calif_user'); }
export function entrar(id) { S.user = DB.usuarios.find((x) => x.id === id); sessionStorage.setItem('esvert_calif_user', JSON.stringify({ id })); S.nivel = null; }
export function salir() { S.user = null; sessionStorage.removeItem('esvert_calif_user'); }

// ---------- consultas
export const ciclo = (id) => DB.ciclos.find((x) => x.id === id);
export const cicloActivo = () => DB.ciclos.find((x) => x.estado === 'activo');
export const cicloVista = () => (S.user?.rol === 'docente' ? cicloActivo() : ciclo(S.ciclo)) || cicloActivo() || DB.ciclos[0];
export const cicloNombre = () => cicloVista()?.nombre || '';
export const cicloEditable = () => cicloVista()?.estado !== 'cerrado';
export const grupoEditable = (g) => ciclo(g.cicloId)?.estado !== 'cerrado';
export const directivo = (id) => DB.directivos.find((x) => x.id === id);
export const directorDe = (nid) => directivo(nivel(nid)?.directorId);
export const nivel = (id) => DB.niveles.find((x) => x.id === id);
export const grupo = (id) => DB.grupos.find((x) => x.id === id);
export const materia = (id) => DB.materias.find((x) => x.id === id);
export const docente = (id) => DB.docentes.find((x) => x.id === id);
export const alumno = (id) => DB.alumnos.find((x) => x.id === id);
export const asig = (id) => DB.asig.find((x) => x.id === id);
export const nombreGrupo = (g) => `${g.grado}.º ${g.letra}`;
export const nombreAlumno = (a) => `${a.apellidos}, ${a.nombres}`;
export const nombreDocente = (d) => (d ? `${d.nombres} ${d.apellidos}` : 'Sin asignar');
export const tituloDoc = (d) => (d ? `${d.titulo ? d.titulo + ' ' : ''}${d.nombres} ${d.apellidos}` : 'Sin asignar');
const cmp = (a, b) => String(a).localeCompare(String(b), 'es');
export const alumnosDe = (gid, baja = false) => DB.alumnos.filter((a) => a.grupoId === gid && (baja || a.estado === 'activo')).sort((a, b) => cmp(nombreAlumno(a), nombreAlumno(b)));
export const asigsDe = (gid) => DB.asig.filter((x) => x.grupoId === gid).sort((a, b) => (materia(a.materiaId)?.orden ?? 0) - (materia(b.materiaId)?.orden ?? 0));
export const gruposDeNivel = (nid, cid) => DB.grupos.filter((g) => g.nivelId === nid && g.cicloId === (cid || cicloVista().id)).sort((a, b) => a.grado - b.grado || cmp(a.letra, b.letra));
export const materiasDe = (nid, grado) => DB.materias.filter((m) => m.nivelId === nid && m.grado === grado).sort((a, b) => a.orden - b.orden);
export const periodos = (nid) => rango(nivel(nid).periodos);
export const nombrePeriodo = (nid, p) => `${p}.º ${nivel(nid).nombrePeriodo.toLowerCase()}`;
export const logros = () => DB.config.logros;

// ---------- permisos
export const esAdmin = () => S.user?.rol === 'admin';
export const esDir = () => S.user?.rol === 'direccion';
export const esDoc = () => S.user?.rol === 'docente';
export const esControl = () => S.user?.rol === 'control';
export const gestiona = (nid) => esAdmin() || (esDir() && S.user.nivelIds.includes(nid));
export const ve = (nid) => esAdmin() || esControl() || (esDir() && S.user.nivelIds.includes(nid));
export const registra = (nid) => gestiona(nid) || esControl();
export const editaAlumnos = (nid) => registra(nid) && cicloEditable();
export const esTitular = (g) => esDoc() && g.titularId === S.user.docenteId;
export const gruposVisibles = () => DB.grupos.filter((g) => g.cicloId === cicloVista().id && (ve(g.nivelId) || (esDoc() && (g.titularId === S.user.docenteId || DB.asig.some((a) => a.grupoId === g.id && a.docenteId === S.user.docenteId)))));
export const nivelesVisibles = () => DB.niveles.filter((n) => n.activo && (ve(n.id) || (esDoc() && gruposVisibles().some((g) => g.nivelId === n.id))));
export const cerrado = (gid, p) => !!DB.cierre[gid + '|' + p];
export const edita = (nid) => gestiona(nid) && cicloEditable();
export const puedeCapturar = (a, p) => { const g = grupo(a.grupoId); return grupoEditable(g) && !cerrado(g.id, p) && (gestiona(g.nivelId) || (esDoc() && a.docenteId === S.user.docenteId)); };
export const puedeObs = (g, p) => grupoEditable(g) && !cerrado(g.id, p) && (gestiona(g.nivelId) || esTitular(g));
export const puedeBoleta = (g) => ve(g.nivelId) || esTitular(g);
export const verTodasMaterias = (g) => ve(g.nivelId) || esTitular(g);
export const asigsVisibles = (g) => asigsDe(g.id).filter((a) => verTodasMaterias(g) || a.docenteId === S.user.docenteId);

// ---------- historial
export function bitacora(ref, texto) {
  DB.hist.push({ id: uid('h'), t: Date.now(), u: S.user?.nombre || '—', ref, texto });
  if (DB.hist.length > 600) DB.hist.splice(0, DB.hist.length - 600);
}

// ---------- evaluación
export function criterios(aid, p) {
  const k = aid + '|' + p;
  if (DB.crit[k]) return DB.crit[k];
  const g = grupo(asig(aid).grupoId);
  return nivel(g.nivelId).plantilla.map((c) => ({ ...c }));
}
export function fijarCriterios(aid, p, lista) { DB.crit[aid + '|' + p] = lista.map((c) => ({ id: c.id, n: c.n, p: c.p })); }
export const claveCal = (aid, p, alid) => `${aid}|${p}|${alid}`;
// Cada casilla guarda los puntos obtenidos (de 0 hasta el peso del criterio). La suma, de 0 a 100, entre 10 es la calificación.
export function puntos(aid, p, alid) {
  const v = DB.cal[claveCal(aid, p, alid)];
  if (!v) return null;
  const xs = criterios(aid, p).map((c) => v[c.id]).filter((x) => x != null && x !== '');
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) * 10) / 10 : null;
}
export function calif(aid, p, alid) {
  const cr = criterios(aid, p);
  const v = DB.cal[claveCal(aid, p, alid)];
  if (!cr.length || !v) return null;
  let s = 0;
  for (const c of cr) { const x = v[c.id]; if (x == null || x === '') return null; s += x; }
  return r1(s / 10);
}
export const logroDe = (aid, p, alid) => DB.logro[claveCal(aid, p, alid)] || null;
export function califMateria(aid, alid) {
  const g = grupo(asig(aid).grupoId);
  const ps = periodos(g.nivelId).map((p) => calif(aid, p, alid));
  if (ps.some((x) => x == null)) return null;
  return r1(ps.reduce((a, b) => a + b, 0) / ps.length);
}
const prom = (xs) => { const v = xs.filter((x) => x != null); return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : null; };
export function numericas(gid) { return asigsDe(gid).filter((a) => materia(a.materiaId).tipo === 'promedio'); }
export const promGeneral = (gid, p, alid) => prom(numericas(gid).map((a) => calif(a.id, p, alid)));
export const finalGeneral = (gid, alid) => { const f = numericas(gid).map((a) => califMateria(a.id, alid)); return f.length && f.every((x) => x != null) ? prom(f) : null; };
export function promGrupo(gid, p) {
  const xs = [];
  for (const a of numericas(gid)) for (const al of alumnosDe(gid)) xs.push(calif(a.id, p, al.id));
  return prom(xs);
}
export function avance(aid, p) {
  const a = asig(aid), m = materia(a.materiaId), als = alumnosDe(a.grupoId);
  const ok = als.filter((al) => (m.tipo === 'promedio' ? calif(aid, p, al.id) != null : logroDe(aid, p, al.id)?.n != null)).length;
  return [ok, als.length];
}
export function avanceGrupo(gid, p) {
  let ok = 0, t = 0;
  for (const a of asigsDe(gid)) { const [o, n] = avance(a.id, p); ok += o; t += n; }
  return t ? Math.round((ok / t) * 100) : 0;
}
export const alumnoTieneCal = (alid) => [...Object.keys(DB.cal), ...Object.keys(DB.logro)].some((k) => k.endsWith('|' + alid));
export const asigTieneCal = (aid) => [...Object.keys(DB.cal), ...Object.keys(DB.logro)].some((k) => k.startsWith(aid + '|'));
export const materiaTieneCal = (mid) => DB.asig.filter((a) => a.materiaId === mid).some((a) => asigTieneCal(a.id));
export const obsGeneral = (gid, p, alid) => DB.obs[`${gid}|${p}|${alid}`] || '';
export const inscripcionEn = (pid, cid) => DB.alumnos.find((a) => a.personaId === pid && grupo(a.grupoId)?.cicloId === cid);
export const historialAlumno = (pid) => DB.alumnos.filter((a) => a.personaId === pid).sort((a, b) => cmp(ciclo(grupo(a.grupoId)?.cicloId)?.nombre, ciclo(grupo(b.grupoId)?.cicloId)?.nombre));
export const hoy = () => new Date().toISOString().slice(0, 10);
export function bajoMinimo(nid, x) { return x != null && x < nivel(nid).minimo; }

// ---------- altas y bajas
export function crearGrupo(nid, grado, letra, titularId, cid) {
  const g = { id: uid('g'), cicloId: cid || cicloVista().id, nivelId: nid, grado, letra, titularId: titularId || null };
  DB.grupos.push(g);
  for (const m of materiasDe(nid, grado)) DB.asig.push({ id: uid('a'), grupoId: g.id, materiaId: m.id, docenteId: null });
  return g;
}
export function sincronizarMateria(m) {
  for (const g of DB.grupos.filter((x) => x.nivelId === m.nivelId && x.grado === m.grado)) {
    if (!DB.asig.some((a) => a.grupoId === g.id && a.materiaId === m.id)) DB.asig.push({ id: uid('a'), grupoId: g.id, materiaId: m.id, docenteId: null });
  }
}
export function borrarClavesAsig(aid) {
  for (const o of [DB.cal, DB.logro, DB.crit]) for (const k of Object.keys(o)) if (k.startsWith(aid + '|')) delete o[k];
}

// ---------- semilla de demostración
function semilla() {
  let sd = 7;
  const rnd = () => { sd |= 0; sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const plantilla = () => [{ id: 'c1', n: 'Exámenes', p: 40 }, { id: 'c2', n: 'Tareas', p: 20 }, { id: 'c3', n: 'Participación', p: 20 }, { id: 'c4', n: 'Proyecto', p: 20 }];
  const niv = (id, nombre, grados, color, cct, dirId) => ({
    id, nombre, grados, color, cct, rvoe: '', turno: 'Matutino', modalidad: 'Escolarizada', zona: '', directorId: dirId, cargoDir: 'Dirección de ' + nombre,
    cargoTit: id === 'pre' ? 'Educadora titular' : 'Docente titular', domicilio: '', telefono: '', correo: '',
    leyenda: 'Documento de uso interno del plantel. No sustituye los documentos oficiales.', minimo: 6, periodos: 3, nombrePeriodo: 'Trimestre', plantilla: plantilla(), activo: true,
  });
  const DBn = {
    v: 4,
    ciclos: [{ id: 'c26', nombre: '2026-2027', estado: 'activo' }],
    directivos: [],
    config: { institucion: 'Colegio Esvert', logros: ['Requiere apoyo', 'En proceso', 'Logrado', 'Destacado'] },
    niveles: [
      niv('pre', 'Preescolar', 3, '#D9A441', 'CCT por registrar', 'v1'),
      niv('pri', 'Primaria', 6, '#1FB594', 'CCT por registrar', 'v2'),
      niv('sec', 'Secundaria', 3, '#28A9D6', 'CCT por registrar', 'v3'),
    ],
    materias: [], grupos: [], docentes: [], asig: [], alumnos: [], crit: {}, cal: {}, logro: {}, obs: {}, cierre: {}, hist: [], usuarios: [],
  };
  let n = 0;
  const mat = (nid, grado, nombre, tipo) => DBn.materias.push({ id: 'm' + ++n, nivelId: nid, grado, nombre, tipo, orden: n });
  for (let g = 1; g <= 3; g++) {
    mat('pre', g, 'Lenguaje y comunicación', 'promedio'); mat('pre', g, 'Pensamiento matemático', 'promedio'); mat('pre', g, 'Inglés', 'promedio');
    mat('pre', g, 'Exploración del mundo', 'logros'); mat('pre', g, 'Artes', 'logros'); mat('pre', g, 'Educación física', 'logros');
  }
  for (let g = 1; g <= 6; g++) {
    mat('pri', g, 'Español', 'promedio'); mat('pri', g, 'Matemáticas', 'promedio');
    mat('pri', g, g < 3 ? 'Conocimiento del medio' : 'Ciencias naturales', 'promedio');
    if (g >= 3) mat('pri', g, 'Historia', 'promedio');
    mat('pri', g, 'Formación cívica', 'promedio'); mat('pri', g, 'Inglés', 'promedio');
    mat('pri', g, 'Educación artística', 'logros'); mat('pri', g, 'Educación física', 'logros');
  }
  for (let g = 1; g <= 3; g++) {
    ['Español', 'Matemáticas', 'Ciencias', 'Historia', 'Formación cívica y ética', 'Inglés', 'Tecnología'].forEach((x) => mat('sec', g, x, 'promedio'));
    if (g === 1) mat('sec', g, 'Geografía', 'promedio');
    mat('sec', g, 'Artes', 'logros'); mat('sec', g, 'Educación física', 'logros');
  }
  const dir = (id, titulo, nombres, apellidos, puesto) => DBn.directivos.push({ id, titulo, nombres, apellidos, puesto, correo: '', telefono: '', domicilio: '', fechaNac: '', curp: '', cedula: '', fechaIngreso: '', activo: true });
  dir('v1', 'Mtra.', 'Carmen', 'Rivas Luna', 'Dirección de Preescolar'); dir('v2', 'Mtra.', 'Elena', 'Ortega Mora', 'Dirección de Primaria'); dir('v3', 'Mtro.', 'Jorge', 'Salinas Cruz', 'Dirección de Secundaria');
  const doc = (id, titulo, nombres, apellidos) => { DBn.docentes.push({ id, titulo, nombres, apellidos, correo: '', telefono: '', domicilio: '', fechaNac: '', curp: '', cedula: '', fechaIngreso: '', activo: true }); return id; };
  const dAna = doc('d1', 'Mtra.', 'Ana', 'Torres Gil'), dLuis = doc('d2', 'Prof.', 'Luis', 'Navarro Paz');
  const dLau = doc('d3', 'Mtra.', 'Laura', 'Mendoza Ríos'), dRosa = doc('d4', 'Mtra.', 'Rosa', 'Vidal Soto'), dIvan = doc('d5', 'Prof.', 'Iván', 'Soto Lara');
  const dDan = doc('d6', 'Prof.', 'Daniel', 'Cruz Vega'), dMar = doc('d7', 'Mtra.', 'Marta', 'Ibarra Ruiz');
  const grp = [['pre', 2, 'A', dAna, dLuis], ['pri', 1, 'A', dLau, dIvan], ['pri', 3, 'A', dRosa, dIvan], ['sec', 1, 'A', dDan, dMar]];
  const noms = ['Mateo', 'Valeria', 'Emiliano', 'Camila', 'Santiago', 'Regina', 'Diego', 'Ximena', 'Leonardo', 'Renata', 'Sebastián', 'Fernanda'];
  const aps = ['Aguilar Pérez', 'Barrios Luna', 'Cano Ríos', 'Díaz Soto', 'Espinosa Mora', 'Flores Cruz', 'García León', 'Herrera Nava', 'Ibarra Gil', 'Juárez Pino', 'Lara Vidal', 'Mora Salas'];
  const frases = ['Propone ideas y apoya a sus compañeros.', 'Termina sus trabajos con cuidado.', 'Participa con entusiasmo.', 'Requiere más constancia en clase.'];
  for (const [nid, grado, letra, tit, esp] of grp) {
    const g = crearGrupoSeed(DBn, nid, grado, letra, tit);
    const mats = DBn.asig.filter((a) => a.grupoId === g.id);
    mats.forEach((a, i) => { a.docenteId = i < 5 && (nid !== 'pre' || i < 2) ? tit : esp; });
    for (let i = 0; i < 8; i++) {
      DBn.alumnos.push({ id: uid('l'), personaId: uid('p'), fechaBaja: '', liberado: false, nombres: noms[i + (grado % 3)], apellidos: aps[(i * 2 + grado) % 12], curp: '', fechaNac: '', contactos: [{ tipo: 'Madre', nombre: 'Madre de ' + noms[i + (grado % 3)], telefono: '55 1234 56' + String(10 + i + grado), correo: '' }], grupoId: g.id, estado: 'activo', motivoBaja: '' });
    }
    const als = DBn.alumnos.filter((a) => a.grupoId === g.id);
    for (const a of mats) {
      const m = DBn.materias.find((x) => x.id === a.materiaId);
      for (const al of als) {
        if (m.tipo === 'promedio') {
          const v = {}; plantilla().forEach((c) => { v[c.id] = Math.round((5 + rnd() * 5) * c.p) / 10; });
          DBn.cal[`${a.id}|1|${al.id}`] = v;
        } else DBn.logro[`${a.id}|1|${al.id}`] = { n: 1 + Math.floor(rnd() * 3), obs: frases[Math.floor(rnd() * 3)] };
      }
    }
    DBn.cierre[g.id + '|1'] = true;
    if (nid === 'pri' && grado === 3) {
      const mate = mats.find((a) => DBn.materias.find((x) => x.id === a.materiaId).nombre === 'Matemáticas');
      als.slice(0, 5).forEach((al) => { const v = {}; plantilla().forEach((c) => { v[c.id] = Math.round((5.5 + rnd() * 4.5) * c.p) / 10; }); DBn.cal[`${mate.id}|2|${al.id}`] = v; });
      als.forEach((al, i) => { DBn.obs[`${g.id}|1|${al.id}`] = frases[i % 4]; });
    }
  }
  DBn.usuarios = [
    { id: 'u1', rol: 'admin', nombre: 'Administración' },
    { id: 'u2', rol: 'direccion', nombre: 'Dirección de Primaria', nivelIds: ['pri'] },
    { id: 'u3', rol: 'docente', nombre: 'Mtra. Rosa Vidal Soto', docenteId: dRosa },
    { id: 'u4', rol: 'control', nombre: 'Control escolar' },
  ];
  return DBn;
}
function crearGrupoSeed(D, nid, grado, letra, tit) {
  const g = { id: uid('g'), cicloId: 'c26', nivelId: nid, grado, letra, titularId: tit };
  D.grupos.push(g);
  D.materias.filter((m) => m.nivelId === nid && m.grado === grado).sort((a, b) => a.orden - b.orden).forEach((m) => D.asig.push({ id: uid('a'), grupoId: g.id, materiaId: m.id, docenteId: null }));
  return g;
}

// ---------- contactos de emergencia
export const TIPOS_CONTACTO = ['Tutor', 'Abuelo/a', 'Tío/a', 'Hermano/a mayor', 'Otro'];
export const contactos = (a) => a.contactos || [];
export const contactoPrincipal = (a) => contactos(a).find((c) => c.nombre) || null;
export const textoContactos = (a) => contactos(a).map((c) => `${c.tipo}: ${c.nombre} ${c.telefono || ''}`).join(' · ');
