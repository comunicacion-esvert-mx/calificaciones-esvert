import { h, clear, R } from './ui.js';
import * as D from './datos.js';
import { login, inicio, vistaGrupo, captura, alumnos, docentes, catalogo } from './vistas.js';
import { imprimir } from './impresion.js';
import { ficha, informes } from './fichas.js';
import { reinscripcion } from './ciclos.js';

const root = document.getElementById('app');

const rutas = [
  [/^#\/?$/, () => inicio(), 'inicio'],
  [/^#\/grupo\/(.+)$/, (m) => vistaGrupo(m[1]), 'inicio'],
  [/^#\/captura\/(.+)$/, (m) => captura(m[1]), 'inicio'],
  [/^#\/alumnos$/, () => alumnos(), 'alumnos'],
  [/^#\/docentes$/, () => docentes(), 'docentes'],
  [/^#\/catalogo$/, () => catalogo(), 'catalogo'],
  [/^#\/imprimir\/(.+)$/, (m) => imprimir(m[1]), 'inicio'],
  [/^#\/ficha\/([a-z]+)\/(.+)$/, (m) => ficha(m[1], m[2]), 'ficha'],
  [/^#\/informes$/, () => informes(), 'informes'],
  [/^#\/reinscripcion$/, () => reinscripcion(), 'reinscripcion'],
];

function selCiclo() {
  const s = h('select', { class: 'sel-ciclo', 'aria-label': 'Ciclo escolar' }, D.DB.ciclos.map((c) => h('option', { value: c.id }, `Ciclo ${c.nombre}${c.estado === 'preparacion' ? ' (en preparación)' : c.estado === 'cerrado' ? ' (cerrado)' : ''}`)));
  s.value = D.cicloVista().id;
  s.addEventListener('change', () => { D.S.ciclo = s.value; if (['#/', '#/alumnos', '#/docentes', '#/catalogo', '#/informes', '#/reinscripcion'].includes(location.hash)) render(); else location.hash = '#/'; });
  return s;
}
function avisoCiclo() {
  const c = D.cicloVista();
  if (!c || c.estado === 'activo') return null;
  return h('div', { class: 'aviso gris no-print' }, c.estado === 'cerrado' ? `Estás viendo el ciclo ${c.nombre}, que ya está cerrado: solo se puede consultar e imprimir.` : `Estás viendo el ciclo ${c.nombre}, que está en preparación. Aquí creas sus grupos e inscribes alumnos.`);
}
function render() {
  const y = window.scrollY;
  clear(root);
  document.querySelectorAll('dialog.dlg').forEach((d) => d.remove());
  if (!D.S.user) {
    document.body.style.setProperty('--nivel', '#1FB594');
    root.append(login((id) => { D.entrar(id); location.hash = '#/'; render(); }));
    return;
  }
  const niveles = D.nivelesVisibles();
  if (!niveles.some((n) => n.id === D.S.nivel)) D.S.nivel = niveles[0]?.id || null;
  const hash = location.hash || '#/';
  let vista, activa = 'inicio';
  for (const [re, fn, a] of rutas) {
    const m = hash.match(re);
    if (m) { vista = fn(m); activa = a; break; }
  }
  if (!vista) vista = h('div', { class: 'vacio' }, h('h3', {}, 'No encontramos esa pantalla'), h('a', { class: 'btn', href: '#/' }, 'Ir al inicio'));
  const nv = D.nivel(D.S.nivel);
  document.body.style.setProperty('--nivel', nv ? nv.color : '#1FB594');
  const u = D.S.user;
  const enlaces = [['#/', 'Inicio', 'inicio'], ['#/alumnos', 'Alumnos', 'alumnos']];
  if (D.esControl()) enlaces.push(['#/informes', 'Informes', 'informes'], ['#/reinscripcion', 'Reinscripción', 'reinscripcion']);
  else if (!D.esDoc()) enlaces.push(['#/docentes', 'Docentes', 'docentes'], ['#/informes', 'Informes', 'informes'], ['#/reinscripcion', 'Reinscripción', 'reinscripcion'], ['#/catalogo', 'Catálogo', 'catalogo']);
  root.append(
    h('header', { class: 'top no-print' },
      h('img', { src: 'escudo.png', alt: 'Escudo del Colegio Esvert' }),
      h('div', { class: 'marca' }, h('b', {}, 'Calificaciones'), h('small', {}, `${D.DB.config.institucion} · Ciclo ${D.cicloNombre()}`)),
      h('nav', { class: 'menu', 'aria-label': 'Principal' }, enlaces.map(([href, t, k]) => h('a', { href, 'aria-current': k === activa ? 'page' : null }, t))),
      h('div', { class: 'yo' }, !D.esDoc() && D.DB.ciclos.length > 1 && selCiclo(), h('span', {}, u.nombre), h('button', { class: 'salir', type: 'button', onclick: () => { D.salir(); location.hash = '#/'; render(); } }, 'Salir'))),
    h('nav', { class: 'carpetas no-print', role: 'tablist', 'aria-label': 'Niveles' }, niveles.map((n) =>
      h('button', {
        class: 'tab', role: 'tab', type: 'button', 'aria-selected': String(n.id === D.S.nivel), style: { '--nc': n.color },
        onclick: () => { D.S.nivel = n.id; D.S.grupoF = ''; D.S.gradoCat = 1; if (!['#/', '#/alumnos', '#/catalogo', '#/informes', '#/reinscripcion', ''].includes(location.hash)) location.hash = '#/'; else render(); },
      }, n.nombre)), D.DB.niveles.length === 0 && h('span', { class: 'tab-vacio' }, 'Sin niveles')),
    h('main', { id: 'contenido' }, avisoCiclo(), vista),
    D.DB && h('p', { class: 'demo no-print' }, 'Modo demostración · los datos viven solo en este navegador'));
  window.scrollTo(0, y);
}
R.fn = render;
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
try { D.cargar(); } catch (e) { root.textContent = 'No se pudo iniciar: ' + e.message; throw e; }
render();
