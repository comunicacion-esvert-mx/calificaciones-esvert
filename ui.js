// Utilidades de interfaz: elementos, avisos, ventanas y formularios.
export function add(e, k) {
  for (const c of k.flat(9)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
export function h(tag, p = {}, ...k) {
  const e = document.createElement(tag);
  let valor;
  for (const [a, v] of Object.entries(p || {})) {
    if (v == null || v === false) continue;
    if (a === 'class') e.className = v;
    else if (a.startsWith('on')) e.addEventListener(a.slice(2), v);
    else if (a === 'value') valor = v;
    else if (a === 'checked') e.checked = !!v;
    else if (a === 'style' && typeof v === 'object') { for (const [kk, vv] of Object.entries(v)) { if (kk.startsWith('--')) e.style.setProperty(kk, vv); else e.style[kk] = vv; } }
    else e.setAttribute(a, v === true ? '' : v);
  }
  add(e, k);
  if (valor !== undefined) e.value = valor;
  return e;
}
export const clear = (e) => { while (e.firstChild) e.firstChild.remove(); return e; };

export const R = { fn: null };
export const rerender = () => R.fn && R.fn();

// ---- Avisos
let tc;
export function toast(texto, tipo = '') {
  if (!tc) { tc = h('div', { class: 'toasts', popover: 'manual' }); document.body.append(tc); }
  const e = h('div', { class: 'toast ' + tipo, role: 'status' }, texto);
  tc.append(e);
  try { tc.hidePopover(); } catch {}
  try { tc.showPopover(); } catch {}
  setTimeout(() => e.remove(), 3400);
}

// ---- Ventanas
export function ventana({ titulo, cuerpo, pie, ancho }) {
  const d = h('dialog', { class: 'dlg' + (ancho ? ' ' + ancho : '') });
  const cerrar = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  d.append(
    h('header', {}, h('h2', {}, titulo), h('button', { class: 'x', type: 'button', 'aria-label': 'Cerrar', onclick: cerrar }, '×')),
    h('div', { class: 'cuerpo' }, cuerpo),
    h('footer', {}, pie || []),
  );
  document.body.append(d);
  d.showModal();
  return { d, cerrar };
}

export function confirmar({ titulo, texto, ok = 'Aceptar', peligro = false }) {
  return new Promise((res) => {
    const v = ventana({
      titulo,
      cuerpo: h('p', { class: 'texto-dlg' }, texto),
      pie: [
        h('button', { class: 'btn sec', type: 'button', onclick: () => { v.cerrar(); res(false); } }, 'Cancelar'),
        h('button', { class: 'btn ' + (peligro ? 'peligro' : ''), type: 'button', onclick: () => { v.cerrar(); res(true); } }, ok),
      ],
    });
    v.d.addEventListener('close', () => res(false));
  });
}

// campos: [{k,t,l,req,opts,ayuda,ph,max,min,step,valida,mostrar,lectura}]
export function abrirForm({ titulo, campos, valores = {}, guardar = 'Guardar', onOk, ancho, extra }) {
  const form = h('form', { class: 'form', novalidate: true });
  const refs = {};
  const val = { ...valores };
  const filas = [];
  for (const c of campos) {
    if (c.t === 'sec') { form.append(h('h4', { class: 'fila sec' }, c.l)); continue; }
    let ctl;
    const v = val[c.k] ?? (c.t === 'check' ? false : '');
    if (c.t === 'select') {
      ctl = h('select', { id: 'f_' + c.k, disabled: c.lectura }, c.opts.map(([vv, ll]) => h('option', { value: vv }, ll)));
      ctl.value = String(v);
    } else if (c.t === 'textarea') {
      ctl = h('textarea', { id: 'f_' + c.k, rows: c.rows || 3, maxlength: c.max || 500, placeholder: c.ph || '', disabled: c.lectura }, '');
      ctl.value = v;
    } else if (c.t === 'check') {
      ctl = h('input', { id: 'f_' + c.k, type: 'checkbox', checked: v, disabled: c.lectura });
    } else {
      ctl = h('input', {
        id: 'f_' + c.k, type: c.t || 'text', maxlength: c.max, placeholder: c.ph || '', min: c.min, step: c.step,
        autocomplete: 'off', disabled: c.lectura, inputmode: c.t === 'number' ? 'decimal' : null,
      });
      ctl.value = v;
    }
    const err = h('small', { class: 'err', id: 'e_' + c.k, role: 'alert' });
    const fila = c.t === 'check'
      ? h('div', { class: 'fila chk' }, h('label', { for: 'f_' + c.k }, ctl, ' ', c.l), c.ayuda && h('small', { class: 'ayuda' }, c.ayuda), err)
      : h('div', { class: 'fila' }, h('label', { for: 'f_' + c.k }, c.l, c.req && h('span', { class: 'req', 'aria-hidden': 'true' }, ' *')), ctl,
        c.ayuda && h('small', { class: 'ayuda' }, c.ayuda), err);
    refs[c.k] = { ctl, err, c, fila };
    filas.push(fila);
    form.append(fila);
  }
  const leer = () => {
    const o = {};
    for (const [k, r] of Object.entries(refs)) {
      const t = r.c.t;
      if (t === 'check') o[k] = r.ctl.checked;
      else if (t === 'number') { const s = String(r.ctl.value).replace(',', '.').trim(); o[k] = s === '' ? null : Number(s); }
      else o[k] = String(r.ctl.value).trim();
    }
    return o;
  };
  const visibilidad = () => {
    const o = leer();
    for (const r of Object.values(refs)) if (r.c.mostrar) r.fila.hidden = !r.c.mostrar(o);
  };
  form.addEventListener('input', visibilidad);
  form.addEventListener('change', visibilidad);
  if (extra) form.append(extra);
  const v = ventana({
    titulo, cuerpo: form, ancho,
    pie: [
      h('button', { class: 'btn sec', type: 'button', onclick: () => v.cerrar() }, 'Cancelar'),
      h('button', { class: 'btn', type: 'submit', form: 'x' }, guardar),
    ],
  });
  const btn = v.d.querySelector('footer .btn:last-child');
  const enviar = async () => {
    const o = leer();
    let ok = true;
    for (const [k, r] of Object.entries(refs)) {
      r.err.textContent = '';
      if (r.fila.hidden) continue;
      let m = '';
      if (r.c.req && (o[k] === '' || o[k] == null)) m = 'Este dato es obligatorio.';
      else if (r.c.valida && o[k] !== '' && o[k] != null) m = r.c.valida(o[k], o) || '';
      if (m) { r.err.textContent = m; ok = false; r.ctl.setAttribute('aria-invalid', 'true'); } else r.ctl.removeAttribute('aria-invalid');
    }
    if (!ok) { v.d.querySelector('[aria-invalid]')?.focus(); return; }
    btn.disabled = true;
    try {
      const msg = await onOk(o);
      if (msg) { toast(msg, 'mal'); btn.disabled = false; return; }
      v.cerrar();
    } catch (e) { toast(String(e.message || e), 'mal'); btn.disabled = false; }
  };
  btn.type = 'button';
  btn.addEventListener('click', enviar);
  form.addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
  visibilidad();
  setTimeout(() => v.d.querySelector('input:not([type=checkbox]),select,textarea')?.focus(), 30);
  return v;
}

export const chip = (t, cls = '') => h('span', { class: 'chip ' + cls }, t);
export const vacio = (titulo, texto, accion) => h('div', { class: 'vacio' }, h('h3', {}, titulo), texto && h('p', {}, texto), accion);
