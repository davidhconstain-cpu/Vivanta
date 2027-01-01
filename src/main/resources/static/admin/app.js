// =====================================================================
// BeautyStock - panel de administracion del negocio
// Cada "vista" (Panel, Ventas, Inventario...) es una funcion que dibuja
// su contenido dentro de <div id="vista"> usando datos de la API.
// =====================================================================

// ---------- Utilidades ----------

const $ = (selector, raiz = document) => raiz.querySelector(selector);
const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

/** Formato de pesos colombianos sin decimales: $125.000 */
const cop = (n) => (Math.round(n || 0) < 0 ? '−$' : '$') + Math.abs(Math.round(n || 0)).toLocaleString('es-CO');

/** Evita que un texto escrito por el usuario se interprete como HTML. */
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fecha = (iso) => iso ? new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const fechaCorta = (iso) => iso ? new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const fechaHora = (iso) => iso ? new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const hoyISO = () => new Date().toLocaleDateString('en-CA');
const METODOS = { EFECTIVO: 'Efectivo', NEQUI: 'Nequi', TRANSFERENCIA: 'Transferencia' };
const opcionesMetodo = (sel) => Object.entries(METODOS).map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`).join('');
const telWa = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.length === 10 ? '57' + d : d; };
const normalizar = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Foto principal del producto o, si no tiene, el icono del negocio. */
const fotoProducto = (p) => p.imagenes?.length ? `/api/public/imagenes/${p.imagenes[0]}` : (negocio.iconoUrl || '/img/sin-foto.svg');

/** Opciones tipo "pastilla" (radios), como en el diseno. */
const pastillas = (nombre, opciones, elegida) => opciones.map(([valor, texto]) =>
  `<label class="opcion"><input type="radio" name="${nombre}" value="${valor}" ${valor === elegida ? 'checked' : ''}>${texto}</label>`).join('');

/** Iconos de linea (mismo estilo del menu). */
const ICONOS = {
  alerta: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/>',
  caja: '<path d="M3 8l9-5 9 5v8l-9 5-9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chat: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.4A8.5 8.5 0 1 1 21 12z"/>',
  campana: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15L6 17z"/><path d="M10 21h4"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="M16 16l4 4"/>',
  editar: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  foto: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/>',
  etiqueta: '<path d="M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01"/>',
  repetir: '<path d="M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>',
  derecha: '<path d="M9 5l7 7-7 7"/>',
  izquierda: '<path d="M15 5l-7 7 7 7"/>',
  camion: '<path d="M2 6h11v10H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="16" cy="18" r="2"/>',
  clientes: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/>',
  cartera: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',
  grafica: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  ajustes: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  llave: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
  luna: '<path d="M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z"/>',
  salir: '<path d="M14 5H5v14h9M10 12h10M17 9l3 3-3 3"/>',
  archivo: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  subir: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  tienda: '<path d="M4 10l1-6h14l1 6M5 10v10h14V10M4 10h16M10 20v-6h4v6"/>',
  telefono: '<path d="M7 3h10v18H7zM11 18h2"/>',
  whatsapp: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.4A8.5 8.5 0 1 1 21 12z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2L9 9.5z"/>',
};
const icono = (nombre, tam = 20) => `<svg class="icono-svg" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre]}</svg>`;

/** Datos del negocio (nombre para mensajes de WhatsApp). Se cargan al iniciar. */
let negocio = { nombreNegocio: '' };

/** Llama a la API. Lanza un error con el mensaje del servidor si algo falla. */
const envios = new Map();
async function api(url, opciones = {}) {
  // Doble clic: un envio igual al que va en camino (o recien hecho) no se repite, se usa el mismo resultado.
  if (opciones.metodo !== 'POST' || opciones.formulario) return pedirApi(url, opciones);
  const clave = url + JSON.stringify(opciones.datos ?? null);
  if (envios.has(clave)) return envios.get(clave);
  const envio = pedirApi(url, opciones);
  envios.set(clave, envio);
  envio.then(() => setTimeout(() => envios.delete(clave), 1500), () => envios.delete(clave));
  return envio;
}
async function pedirApi(url, { metodo = 'GET', datos, formulario } = {}) {
  const opciones = { method: metodo, headers: {} };
  if (formulario) {
    opciones.body = formulario;
  } else if (datos !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(datos);
  }
  const respuesta = await fetch(url, opciones);
  if (respuesta.status === 401) {
    location.href = '/login.html?expiro';
    throw new Error('Sesión expirada');
  }
  if (respuesta.status === 204) return null;
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = new Error(cuerpo.mensaje || 'Ocurrió un error (' + respuesta.status + ')');
    error.estado = respuesta.status;
    error.advertencias = cuerpo.advertencias;
    throw error;
  }
  return cuerpo;
}

/** Descarga un archivo de la API (Excel, plantillas) con el nombre indicado. */
function descargarArchivo(url, nombre) {
  return intentar(async () => {
    const respuesta = await fetch(url);
    if (respuesta.status === 401) { location.href = '/login.html?expiro'; return; }
    if (!respuesta.ok) throw new Error((await respuesta.json().catch(() => ({}))).mensaje || 'No se pudo descargar el archivo.');
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(await respuesta.blob());
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
  });
}

function avisar(texto, tipo = '') {
  if ($$('#avisos .aviso').some((x) => x.textContent === texto)) return; // no repetir el mismo aviso
  const caja = document.createElement('div');
  caja.className = 'aviso ' + tipo;
  caja.textContent = texto;
  $('#avisos').append(caja);
  setTimeout(() => caja.remove(), tipo === 'error' ? 6000 : 3500);
}

/** Cambia cada vez que se abre otra vista (ver navegar). */
let generacionVista = 0;

/** Ejecuta una accion y muestra el error si falla. */
async function intentar(accion) {
  const generacion = generacionVista;
  try {
    return await accion();
  } catch (e) {
    // Si el usuario cambio de vista mientras algo cargaba, los elementos ya no existen:
    // ese error de pantalla no importa. Los errores del servidor si se muestran siempre.
    if (generacion !== generacionVista && e instanceof TypeError) return;
    avisar(e.message, 'error');
  }
}

/** Abre una ventana modal. Devuelve el elemento para buscar dentro de el. */
function abrirModal(titulo, html, { grande = false } = {}) {
  cerrarModal();
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.id = 'modal';
  fondo.innerHTML = `<div class="modal ${grande ? 'grande' : ''}" role="dialog" aria-modal="true">
      <div class="modal-cabecera"><h2>${titulo}</h2><button type="button" class="icono" data-cerrar aria-label="Cerrar">✕</button></div>
      ${html}</div>`;
  fondo.addEventListener('click', (e) => {
    if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrarModal();
  });
  document.body.append(fondo);
  const primero = $('input:not([type=hidden]):not([type=radio]), select, textarea', fondo);
  if (primero) primero.focus();
  return fondo;
}
function cerrarModal() { $('#modal')?.remove(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarModal(); });

/** Ventana para pedir un motivo obligatorio (anulaciones). Devuelve el texto o null. */
function pedirMotivo(titulo, explicacion, textoBoton, ejemplo) {
  return new Promise((resolver) => {
    const m = abrirModal(titulo, `
      <form id="form-motivo">
        <p>${explicacion}</p>
        <label>Motivo (obligatorio) <input name="motivo" required placeholder="${esc(ejemplo)}"></label>
      </form>
      <div class="modal-pie"><button data-cerrar>Volver</button><button class="primario" form="form-motivo">${textoBoton}</button></div>`);
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-cerrar]')) resolver(null); });
    $('#form-motivo', m).addEventListener('submit', (e) => {
      e.preventDefault();
      const motivo = e.target.motivo.value.trim();
      cerrarModal();
      resolver(motivo || null);
    });
  });
}

/** Lee los campos de un formulario como objeto. Los campos con data-numero se convierten en numero. */
function leerFormulario(form) {
  const datos = {};
  for (const campo of form.elements) {
    if (!campo.name) continue;
    if (campo.type === 'radio') { if (campo.checked) datos[campo.name] = campo.value; continue; }
    if (campo.type === 'checkbox') datos[campo.name] = campo.checked;
    else if (campo.dataset.numero !== undefined) datos[campo.name] = campo.value === '' ? null : Number(campo.value);
    else datos[campo.name] = campo.value.trim() === '' ? null : campo.value.trim();
  }
  return datos;
}

const vista = () => $('#vista');

/** Boton para seguir viendo una lista larga: se dibuja por partes para que la pantalla no se vuelva pesada. */
const botonVerMas = (mostrados, total) => mostrados < total
  ? `<button type="button" class="contorno ver-mas" data-ver-mas>Ver más (${total - mostrados} restantes)</button>` : '';

/** Mensaje de cobro amable, listo para enviar por WhatsApp. */
const textoCobro = (c) => `Hola ${c.nombre.trim().split(/\s+/)[0]}, te saludamos de ${negocio.nombreNegocio}. Te recordamos que tienes un saldo pendiente de ${cop(c.saldo)}. ¿Qué día te queda bien hacer el pago? ¡Muchas gracias!`;
const enlaceCobro = (c) => `https://wa.me/${telWa(c.telefono)}?text=${encodeURIComponent(textoCobro(c))}`;
const botonCobro = (c, clase = '') => c.saldo > 0 && c.telefono
  ? `<a class="boton pequeno ${clase}" target="_blank" rel="noopener" href="${enlaceCobro(c)}">${icono('whatsapp', 16)}Cobrar</a>` : '';

/** Filtro con el que debe abrirse la siguiente vista (por ejemplo, desde una alerta del panel). */
let abrirCon = null;
const tomarFiltro = () => { const f = abrirCon; abrirCon = null; return f; };
document.addEventListener('click', (e) => { const x = e.target.closest?.('[data-abrir-con]'); if (x) abrirCon = x.dataset.abrirCon; });

/**
 * Reduce una foto antes de subirla (las del celular pesan varios MB): maximo 1600 px
 * de lado, en JPEG. Si algo falla, se sube la original.
 */
async function reducirFoto(archivo, maximo = 1600) {
  if (!archivo.type.startsWith('image/') || archivo.type === 'image/gif') return archivo;
  try {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));
    if (escala === 1 && archivo.size < 500 * 1024) return archivo;
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    const g = lienzo.getContext('2d');
    g.fillStyle = '#ffffff'; // fondo blanco para imagenes PNG con transparencia
    g.fillRect(0, 0, lienzo.width, lienzo.height);
    g.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.85));
    return blob ? new File([blob], archivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : archivo;
  } catch {
    return archivo;
  }
}

/** Arma el formulario de envio con las fotos ya reducidas. */
async function formularioFotos(archivos, campo = 'archivos') {
  const envio = new FormData();
  for (const archivo of archivos) envio.append(campo, await reducirFoto(archivo));
  return envio;
}

/**
 * En el celular las tablas se muestran como tarjetas (ver index.html). Para que cada dato
 * diga que es, se copia el encabezado de su columna en data-label. Se hace solo cada vez
 * que cambia la pagina, asi ninguna vista tiene que acordarse de hacerlo.
 */
function etiquetarTablas() {
  $$('.tabla-contenedor table').forEach((tabla) => {
    const titulos = $$('thead th', tabla).map((th) => th.textContent.trim());
    $$('tbody tr', tabla).forEach((fila) => [...fila.children].forEach((celda, i) => {
      if (titulos[i] && i > 0 && !celda.hasAttribute('colspan')) celda.dataset.label = titulos[i];
    }));
  });
}
new MutationObserver(etiquetarTablas).observe(document.body, { childList: true, subtree: true });

// ---------- Navegacion ----------

const vistas = {
  panel, ventas, 'nueva-venta': nuevaVenta, pedidos, inventario, compras, 'nueva-compra': nuevaCompra, clientes, gastos, reportes, configuracion, mas,
  productos: inventario, // la antigua seccion "Productos" ahora es parte de Inventario
};
/** Opcion del menu que se marca para cada vista. */
const MENU_DE = { 'nueva-venta': 'ventas', 'nueva-compra': 'compras', productos: 'inventario' };

let vistaActual = null;
/** Si una vista tiene trabajo sin guardar (venta a medias), devuelve true para preguntar antes de salir. */
let hayCambiosSinGuardar = null;

async function navegar() {
  const nombre = location.hash.slice(1) || 'panel';
  if (hayCambiosSinGuardar?.() && nombre !== vistaActual
      && !confirm('Tienes una venta sin terminar. ¿Salir y descartarla?')) {
    history.replaceState(null, '', '#' + vistaActual);
    return;
  }
  hayCambiosSinGuardar = null;
  vistaActual = nombre;
  if (!['inventario', 'clientes', 'compras'].includes(nombre)) abrirCon = null;
  generacionVista++;
  const dibujar = vistas[nombre] || panel;
  const enMenu = MENU_DE[nombre] || (vistas[nombre] ? nombre : 'panel');
  $$('.lateral nav a').forEach((a) => a.classList.toggle('activo', a.dataset.vista === enMenu));
  const enBarra = $(`#nav-movil [data-vista="${enMenu}"]`) ? enMenu : 'mas';
  $$('#nav-movil a').forEach((a) => a.classList.toggle('activo', a.dataset.vista === enBarra && nombre !== 'nueva-venta'));
  $('#app').dataset.vista = enMenu;
  $('.cuenta').open = false;
  cerrarModal();
  vista().innerHTML = '<p class="suave">Cargando…</p>';
  window.scrollTo(0, 0);
  await intentar(dibujar);
  actualizarContadorPedidos();
}
window.addEventListener('hashchange', navegar);
/** Botones de «Mi cuenta» (menu del computador y pantalla Más del celular). */
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-cuenta]');
  if (b) ({ clave: formularioClave, tema: cambiarTema })[b.dataset.cuenta]();
});

async function actualizarContadorPedidos() {
  const lista = await api('/api/pedidos').catch(() => []);
  const n = lista.filter((p) => p.estado === 'PENDIENTE').length;
  $$('[data-pedidos]').forEach((contador) => { contador.hidden = n === 0; contador.textContent = n; });
}

// ---------- Sesion activa mientras se usa la app ----------
// El servidor cierra la sesion tras 30 minutos sin peticiones. Si estas usando la pantalla
// (mouse, teclado, toques) pero sin consultar nada, se le avisa cada 4 minutos que sigues aqui.
// Si de verdad no hay actividad en 30 minutos, se vuelve al inicio de sesion.

const MINUTO = 60 * 1000;
let ultimaActividad = Date.now();
let ultimoLatido = Date.now();

['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'].forEach((evento) =>
  window.addEventListener(evento, () => { ultimaActividad = Date.now(); }, { passive: true }));

async function latido() {
  const inactivo = Date.now() - ultimaActividad;
  if (inactivo >= 30 * MINUTO) {
    location.href = '/login.html?expiro';
    return;
  }
  // Solo avisa si hubo actividad desde el ultimo aviso.
  if (ultimaActividad > ultimoLatido) {
    ultimoLatido = Date.now();
    await api('/api/sesion').catch(() => { /* api() ya envia al login si la sesion expiro */ });
    actualizarContadorPedidos(); // asi ves los pedidos nuevos del catalogo sin recargar
  }
}
setInterval(latido, 4 * MINUTO);
// Al volver a la pestana (por ejemplo, desde el celular) se revisa enseguida.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (Date.now() - ultimaActividad >= 30 * MINUTO) {
    location.href = '/login.html?expiro';
  } else {
    ultimaActividad = Date.now();
    ultimoLatido = Date.now();
    api('/api/sesion').catch(() => {});
  }
});

// Tema claro / oscuro (se recuerda en este navegador).
/** Cambiar la contrasena del administrador (boton al pie del menu). */
function formularioClave() {
  const m = abrirModal('Cambiar contraseña', `
    <form id="form-clave" class="campos">
      <label class="ancho">Contraseña actual * <input name="actual" type="password" required autocomplete="current-password"></label>
      <label class="ancho">Contraseña nueva * <input name="nueva" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></label>
      <label class="ancho">Repite la contraseña nueva * <input name="confirmacion" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></label>
      <label class="check ancho"><input type="checkbox" id="ver-claves"> Mostrar contraseñas</label>
      <p class="ancho suave" style="margin:0;font-size:13px">Mínimo 8 caracteres. Mejor una frase fácil de recordar para ti y difícil de adivinar para otros, por ejemplo tres palabras con un número.
        Al cambiarla se cierra la sesión en tus otros dispositivos (aquí sigues dentro).</p>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-clave">Cambiar contraseña</button></div>`);
  $('#ver-claves', m).addEventListener('change', (e) => {
    $$('input[type="password"], input[data-clave]', m).forEach((i) => { i.dataset.clave = '1'; i.type = e.target.checked ? 'text' : 'password'; });
  });
  $('#form-clave', m).addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.nueva.value !== f.confirmacion.value) { avisar('La confirmación no coincide con la contraseña nueva.', 'error'); return; }
    intentar(async () => {
      const r = await api('/api/sesion/clave', { metodo: 'POST', datos: { actual: f.actual.value, nueva: f.nueva.value, confirmacion: f.confirmacion.value } });
      cerrarModal();
      avisar('Contraseña cambiada' + (r.sesionesCerradas ? ' · se cerró la sesión en ' + r.sesionesCerradas + ' otro(s) dispositivo(s)' : ''));
    });
  });
}

function aplicarTema(tema) {
  if (tema) document.documentElement.dataset.theme = tema;
}
try { aplicarTema(localStorage.getItem('tema')); } catch { /* sin almacenamiento */ }
function cambiarTema() {
  const oscuro = document.documentElement.dataset.theme === 'dark';
  const nuevo = oscuro ? 'light' : 'dark';
  aplicarTema(nuevo);
  try { localStorage.setItem('tema', nuevo); } catch { /* sin almacenamiento */ }
}

// =====================================================================
// PANEL PRINCIPAL
// =====================================================================

const ALERTA_ESTILO = {
  stock: ['caja', '', 'Pedir'], agotado: ['caja', 'rosa', 'Pedir'], transito: ['camion', 'rosa', 'Ver'], 'por-vencer': ['reloj', '', 'Ver'],
  vencido: ['reloj', 'rosa', 'Ver'], pedido: ['chat', '', 'Ver pedidos'], 'pedido-demorado': ['reloj', 'rosa', 'Ver pedidos'], perdida: ['alerta', 'rosa', 'Revisar'],
  'lote-vencido': ['reloj', 'rosa', 'Ver'], 'lote-por-vencer': ['reloj', '', 'Ver'],
};

/** Junta las alertas repetidas (decenas de agotados) en una sola linea, para que lo urgente quede a la vista. */
function agruparAlertas(alertas) {
  const urgentes = alertas.filter((a) => !['agotado', 'stock', 'oferta'].includes(a.tipo))
    .map((a) => a.tipo.startsWith('lote-') ? { ...a, filtro: 'vencen' } : a.vista === 'compras' ? { ...a, filtro: a.tipo === 'transito' ? 'en-camino' : 'por-pagar' } : a);
  const juntar = (tipo, titulo, explicacion) => {
    const lista = alertas.filter((a) => a.tipo === tipo);
    return lista.length ? [{ tipo, vista: 'compras', filtro: 'por-pedir', titulo: titulo(lista.length),
      detalle: explicacion || lista.slice(0, 3).map((a) => a.titulo).join(', ') + (lista.length > 3 ? '…' : '') }] : [];
  };
  return [...urgentes, ...juntar('stock', (n) => n === 1 ? '1 producto con stock bajo' : `${n} productos con stock bajo`),
    ...juntar('agotado', (n) => n === 1 ? '1 producto agotado' : `${n} productos agotados`, 'No se pueden vender hasta registrar una compra.')];
}

const haceDias = (iso) => {
  const n = diasEntre(isoLocal(new Date(iso)), hoyISO()) - 1;
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`;
};
const mayuscula = (t) => t.replace(/^./, (l) => l.toUpperCase());

/** Buscador del Inicio: encuentra productos, clientes y ventas. Los datos se piden al empezar a escribir. */
function buscadorGeneral() {
  const campo = $('#buscar-todo');
  const caja = $('#resultados-todo');
  let datos = null;
  let espera;
  const cerrar = () => { caja.hidden = true; };
  const buscar = () => intentar(async () => {
    const palabras = normalizar(campo.value).trim().split(/\s+/).filter(Boolean);
    if (palabras.join('').length < 2) return cerrar();
    datos ??= Promise.all([api('/api/productos?soloActivos=true'), api('/api/clientes'), api('/api/ventas?pendientes=false&desde=2000-01-01')])
      .catch((e) => { datos = null; throw e; });
    const [prods, clis, vtas] = await datos;
    const filtrar = (lista, texto) => lista.filter((x) => { const t = normalizar(texto(x)); return palabras.every((p) => t.includes(p)); }).slice(0, 5);
    const grupo = (titulo, tipo, lista, fila) => lista.length ? `<li class="grupo">${titulo}</li>` + lista.map((x) => `<li><button type="button" data-ir="${tipo}" data-id="${x.id}">${fila(x)}</button></li>`).join('') : '';
    caja.innerHTML = grupo('Productos', 'producto', filtrar(prods, (p) => `${p.nombre} ${p.codigo} ${p.codigoRevista || ''} ${p.marca}`),
      (p) => `<span>${esc(p.nombre)}<small>${esc(p.codigo)} · ${esc(p.marca)} · ${p.disponible} disponible(s)</small></span><span>${cop(p.precioActual)}</span>`)
      + grupo('Clientes', 'cliente', filtrar(clis, (c) => `${c.nombre} ${c.telefono || ''} ${c.documento || ''}`),
        (c) => `<span>${esc(c.nombre)}<small>${esc(c.telefono || 'Sin teléfono')}</small></span><span>${c.saldo ? 'Debe ' + cop(c.saldo) : ''}</span>`)
      + grupo('Ventas', 'venta', filtrar(vtas, (v) => `${v.numero} ${v.clienteNombre || 'cliente general'}`),
        (v) => `<span>${v.numero}<small>${esc(v.clienteNombre || 'Cliente general')} · ${fechaHora(v.fechaHora)}</small></span><span>${cop(v.total)}</span>`)
      || '<li class="vacio">No encontré nada con ese texto.</li>';
    caja.hidden = false;
    $$('[data-ir]', caja).forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.dataset.id);
      cerrar();
      if (b.dataset.ir === 'cliente') return intentar(() => verCliente(id, panel));
      if (b.dataset.ir === 'venta') return verVenta(id, panel);
      abrirCon = 'producto:' + prods.find((p) => p.id === id).codigo;
      location.hash = '#inventario';
    }));
  });
  campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(buscar, 200); });
  campo.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  campo.closest('.buscador').addEventListener('focusout', (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTimeout(cerrar, 150); });
}

async function panel() {
  const mesActual = { ...fechasPeriodo('mes'), agrupar: 'MES' };
  const [d, listaClientes, reporte, ventasHoy] = await Promise.all([api('/api/panel'), api('/api/clientes'),
    api('/api/reportes?' + paramsReporte(mesActual)), api('/api/ventas?pendientes=false&desde=' + hoyISO())]);
  const tareas = agruparAlertas(d.alertas);
  const ofertas = d.alertas.find((a) => a.tipo === 'oferta');
  const deudores = listaClientes.filter((c) => c.saldo > 0).sort((x, y) => y.saldo - x.saldo);
  const ultima = ventasHoy.filter((v) => v.estado === 'ACTIVA').sort((x, y) => y.id - x.id)[0];
  const hoy = new Date();
  const nombreMes = (iso, largo = 'long') => fechaLocal(iso).toLocaleDateString('es-CO', { month: largo }).replace('.', '');
  const mes = nombreMes(mesActual.desde);
  const mesAntes = nombreMes(mesActual.compDesde);
  const pasos = [
    [d.whatsappConfigurado, 'Configura el WhatsApp y los datos del negocio', 'configuracion'],
    [d.productosActivos > 0, 'Crea tus productos (con foto)', 'inventario'],
    [d.unidadesInventario > 0, 'Registra una compra para cargar existencias', 'nueva-compra'],
  ];
  const guia = pasos.every(([listo]) => listo) ? '' : `
    <section class="tarjeta">
      <h2>Primeros pasos</h2>
      <ol style="margin:0;padding-left:1.3em;display:flex;flex-direction:column;gap:.5em">
        ${pasos.map(([listo, texto, destino]) => `<li>${listo ? `✓ <s class="suave">${texto}</s>` : `<a href="#${destino}">${texto}</a>`}</li>`).join('')}
        <li>Comparte tu catálogo desde <a href="#configuracion">Configuración</a> (enlace, QR o WhatsApp).</li>
      </ol>
    </section>`;

  const antes = reporte.comparacion;
  const cambio = variacion(d.ventasMes, antes.ventas).pct;
  const avance = (valor, meta) => Math.round(valor * 100 / meta).toLocaleString('es-CO') + ' %';
  const frase = [
    antes.ventas ? `${cambio === 0 ? 'Igual que' : Math.abs(cambio) + ' % ' + (cambio > 0 ? 'más que' : 'menos que')} en los mismos días de ${mesAntes}.` : '',
    d.metaVentasMes ? `Vas en el ${avance(d.ventasMes, d.metaVentasMes)} de la meta de ${cop(d.metaVentasMes)}.` : '',
    d.metaUtilidadMes ? `En utilidad, ${avance(d.utilidadMes, d.metaUtilidadMes)} de ${cop(d.metaUtilidadMes)}.` : '',
  ].filter(Boolean).join(' ');
  const mayor = Math.max(1, d.ventasMes, d.utilidadMes, antes.ventas, antes.utilidad);
  const renglon = (rotulo, valor, clase) => `<div class="renglon ${clase}"><span>${mayuscula(rotulo)}</span><span class="barra-valor" style="width:${Math.max(0, valor) * 100 / mayor}%"></span><span>${cop(valor)}</span></div>`;
  const comparar = (titulo, valor, previo) => `<div><div class="cabeza"><span>${titulo}</span><span>${previo ? variacion(valor, previo).texto : ''}</span></div>
    ${renglon(nombreMes(mesActual.desde, 'short'), valor, '')}${renglon(nombreMes(mesActual.compDesde, 'short'), previo, 'antes')}</div>`;

  vista().innerHTML = `
    <header class="cabecera">
      <div>
        <h1>${hoy.getHours() < 12 ? 'Buenos días' : hoy.getHours() < 19 ? 'Buenas tardes' : 'Buenas noches'}</h1>
        <p class="sub">${mayuscula(hoy.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
      </div>
      <div class="acciones" style="flex:1 1 auto;justify-content:flex-end">
        <div class="buscador">${icono('buscar')}<input type="search" id="buscar-todo" placeholder="Producto, cliente o venta" aria-label="Buscar producto, cliente o venta" autocomplete="off">
          <ul class="resultados" id="resultados-todo" hidden></ul></div>
        <a class="boton" href="#nueva-compra">Registrar compra</a>
        <a class="boton primario" href="#nueva-venta">${icono('mas', 18)}Nueva venta</a>
      </div>
    </header>
    ${guia}
    <div class="filas">
      <section class="destacada grande mes">
        <div><h2 class="rotulo">Ventas de ${mes}</h2><div class="cifra-grande">${cop(d.ventasMes)}</div>
          <p>${frase}</p>
          <a class="boton primario" href="#configuracion">${d.metaVentasMes ? 'Cambiar la meta' : 'Definir una meta'}</a></div>
        <div class="comparar">${comparar('Ventas', d.ventasMes, antes.ventas)}${comparar('Utilidad estimada', d.utilidadMes, antes.utilidad)}</div>
      </section>
      <section class="tarjeta chica hoy">
        <div class="titulo-tarjeta"><h2>Hoy</h2><a href="#ventas">Ver ventas ›</a></div>
        <div class="pares"><span>Vendido<strong>${cop(d.ventasHoy)}</strong></span><span>Utilidad<strong>${cop(d.utilidadHoy)}</strong></span></div>
        ${ultima ? `<button type="button" class="ultima" data-ultima="${ultima.id}"><span>${ultima.numero} · ${esc(ultima.clienteNombre || 'Cliente general')}<small>${new Date(ultima.fechaHora).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })} · ${cop(ultima.total)}</small></span>${estadoVenta(ultima)}</button>`
          : '<p class="suave" style="margin:auto 0 0">Todavía no hay ventas hoy.</p>'}
      </section>
    </div>
    <div class="filas">
      ${deudores.length ? `<section class="tarjeta mitad">
        <div class="titulo-tarjeta"><h2>Por cobrar</h2><a href="#clientes" data-abrir-con="deuda">${deudores.length === 1 ? 'Ver cliente' : `Los ${deudores.length} clientes`} ›</a></div>
        <span class="cifra-media" style="font-size:30px;margin:4px 0 12px">${cop(d.cuentasPorCobrar)}</span>
        <ul class="lista-deudores">${deudores.slice(0, 5).map((c) => `<li>
          <button type="button" class="texto" data-deudor="${c.id}"><span class="arriba" style="color:var(--texto);font-size:16px"><strong>${esc(c.nombre)}</strong><strong>${cop(c.saldo)}</strong></span>
            <span class="abajo"><span class="medida"><span style="width:${c.saldo * 100 / deudores[0].saldo}%"></span></span><small>${c.ultimaCompra ? 'Compró ' + haceDias(c.ultimaCompra) : ''}</small></span></button>
          ${botonCobro(c, 'tenue') || `<button type="button" class="pequeno" data-telefono="${c.id}">Añadir tel.</button>`}</li>`).join('')}</ul>
      </section>` : ''}
      <section class="tarjeta mitad" id="alertas" style="display:flex;flex-direction:column">
        <div class="titulo-tarjeta" style="margin-bottom:12px"><h2>Para resolver</h2>${tareas.length ? `<span class="etiqueta numero">${tareas.length} pendiente${tareas.length === 1 ? '' : 's'}</span>` : ''}</div>
        ${tareas.length ? `<ul class="lista-alertas">${tareas.map((a) => {
          const [ic, tono, boton] = ALERTA_ESTILO[a.tipo] || ALERTA_ESTILO.stock;
          return `<li><a href="#${a.vista}" ${a.filtro || a.tipo === 'perdida' ? `data-abrir-con="${a.filtro || 'perdida'}"` : ''}><span class="tile ${tono}">${icono(ic)}</span>
            <span class="texto"><strong>${esc(a.titulo)}</strong><span>${esc(a.detalle)}</span></span><span class="boton">${boton}</span></a></li>`;
        }).join('')}</ul>` : '<p class="suave">Todo en orden. No hay nada pendiente.</p>'}
        <div class="mini-datos" style="margin-top:auto;padding-top:18px">
          <div>Inventario<strong>${d.unidadesInventario.toLocaleString('es-CO')} unidades</strong>${cop(d.valorInventario)} al costo, en ${d.productosActivos} productos</div>
          ${ofertas ? `<div>Catálogo<strong>${parseInt(ofertas.titulo, 10)} oferta${parseInt(ofertas.titulo, 10) === 1 ? '' : 's'}</strong>${esc(ofertas.detalle)}</div>` : ''}
          ${d.cuentasPorPagar ? `<a href="#compras" data-abrir-con="por-pagar">Por pagar<strong>${cop(d.cuentasPorPagar)}</strong>a proveedores ›</a>` : ''}
        </div>
      </section>
    </div>`;
  buscadorGeneral();
  $('[data-ultima]')?.addEventListener('click', (e) => verVenta(e.currentTarget.dataset.ultima, panel));
  $$('[data-deudor]').forEach((b) => b.addEventListener('click', () => intentar(() => verCliente(b.dataset.deudor, panel))));
  $$('[data-telefono]').forEach((b) => b.addEventListener('click', () => formularioCliente(listaClientes.find((c) => c.id === Number(b.dataset.telefono)), panel)));
}

/** Celular: lo que no cabe en la barra de abajo. */
async function mas() {
  const enlace = (href, ic, texto, extra = '') => `<a href="${href}" ${extra}>${icono(ic)}${texto}${icono('derecha', 16).replace('icono-svg', 'icono-svg fin')}</a>`;
  const boton = (accion, ic, texto) => `<button type="button" data-cuenta="${accion}">${icono(ic)}${texto}</button>`;
  vista().innerHTML = `
    <header class="cabecera"><h1>Más</h1></header>
    <div class="menu-mas">
      <h2>Vender</h2><div class="tarjeta lista-acciones">${enlace('#pedidos', 'chat', 'Pedidos del catálogo')}${enlace('#clientes', 'clientes', 'Clientes')}${enlace('/catalogo/', 'etiqueta', 'Ver el catálogo', 'target="_blank" rel="noopener"')}</div>
      <h2>Mercancía</h2><div class="tarjeta lista-acciones">${enlace('#compras', 'camion', 'Compras')}</div>
      <h2>Dinero</h2><div class="tarjeta lista-acciones">${enlace('#gastos', 'cartera', 'Gastos y retiros')}${enlace('#reportes', 'grafica', 'Reportes')}</div>
      <h2>Cuenta</h2><div class="tarjeta lista-acciones">${enlace('#configuracion', 'ajustes', 'Configuración')}${boton('clave', 'llave', 'Cambiar contraseña')}${boton('tema', 'luna', 'Tema claro / oscuro')}
        <form method="post" action="/logout"><button type="submit">${icono('salir')}Cerrar sesión</button></form></div>
    </div>`;
}

// =====================================================================
// INVENTARIO (productos, existencias, lotes y movimientos)
// =====================================================================

let categoriasCache = [];

/** Precargado de una revista y todavia sin comprar. */
const porActivar = (p) => !p.activo && !!p.codigoRevista && !p.costo;
const POR_PARTE = 50;   // las listas largas se muestran por partes

function estadoProducto(p) {
  if (porActivar(p)) return '<span class="etiqueta numero">De revista</span>';
  if (!p.activo) return '<span class="etiqueta neutra">Desactivado</span>';
  if (p.existencias === 0) return '<span class="etiqueta agotado">Agotado</span>';
  if (p.stockBajo) return '<span class="etiqueta bajo">Stock bajo</span>';
  return '<span class="etiqueta ok">Disponible</span>';
}

/** Lo que se estaba viendo en la lista, para volver al mismo punto despues de editar un producto. */
let listaInventario = null;
const volverAInventario = () => inventario({ conservar: true });
/** Se vende por lo mismo o por menos de lo que costo. */
const bajoCosto = (p) => p.activo && !p.combo && p.costo > 0 && p.precioActual <= p.costo;

async function inventario({ conservar = false } = {}) {
  const pedido = tomarFiltro();
  if (!conservar || !listaInventario) {
    const codigo = pedido?.startsWith('producto:') ? pedido.slice(9) : ''; // viene del buscador del Inicio
    listaInventario = { filtro: codigo ? 'activos' : pedido || 'activos', texto: codigo, categoria: '', cuantos: POR_PARTE, elegido: null, abrirUnico: !!codigo };
  }
  const altura = conservar ? window.scrollY : 0;
  categoriasCache = await api('/api/categorias');
  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Inventario</h1><p class="sub" id="sub-inventario">Existencias por producto y por lote</p></div>
      <div class="acciones">
        <button type="button" id="btn-categorias">Categorías</button>
        <button type="button" id="btn-nuevo-set">Nuevo set</button>
        <button type="button" id="btn-nuevo">${icono('mas', 18)}Nuevo producto</button>
        <a class="boton primario" href="#nueva-compra">Registrar compra</a>
      </div>
    </header>
    <div class="pestanas" role="tablist"><button class="activo" data-pestana="productos">Productos</button><button data-pestana="conteo">Conteo</button><button data-pestana="trazabilidad">Trazabilidad</button><button data-pestana="movimientos">Movimientos</button><button data-pestana="perla">Perla (bisutería)</button></div>
    <div id="contenido-inventario" style="display:flex;flex-direction:column;gap:20px"></div>`;
  $('#btn-nuevo').addEventListener('click', () => formularioProducto(null, inventario));
  $('#btn-nuevo-set').addEventListener('click', () => intentar(() => formularioSet(null, inventario)));
  $('#btn-categorias').addEventListener('click', () => gestionarCategorias(inventario));
  $$('[data-pestana]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-pestana]').forEach((x) => x.classList.toggle('activo', x === b));
    intentar({ productos: listaProductos, conteo: conteoFisico, trazabilidad: () => trazabilidad(), movimientos, perla: productosPerla }[b.dataset.pestana]);
  }));
  await listaProductos();
  if (altura) window.scrollTo(0, altura);
}

/**
 * Catalogo de bisuteria Perla: se escoge producto por producto cual se vende alla.
 * Lo marcado sale del catalogo principal. Cada casilla se guarda al tocarla.
 */
async function productosPerla() {
  const [estado, todos] = await Promise.all([api('/api/perla'), api('/api/productos')]);
  todos.sort((a, b) => b.activo - a.activo);   // los desactivados, al final
  const url = location.origin + '/perla/';
  let filtro = 'perla';
  const contar = () => todos.filter((p) => p.enPerla && p.activo).length;
  $('#contenido-inventario').innerHTML = `
    <section class="tarjeta">
      <div class="fila" style="justify-content:space-between;gap:16px">
        <div style="flex:1 1 260px"><h2 style="margin:0 0 4px">Catálogo Perla</h2>
          <p style="margin:0">Enlace: <a href="${url}" target="_blank" rel="noopener">${url}</a></p></div>
        <div class="fila"><button type="button" id="copiar-perla">Copiar enlace</button>
          <a class="boton" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Mira nuestra bisutería Perla: ' + url)}">Compartir por WhatsApp</a></div>
      </div>
      <label class="check" style="margin-top:14px"><input type="checkbox" id="perla-habilitado" ${estado.habilitado ? 'checked' : ''}> Perla publicado</label>
      <p class="suave" style="margin:6px 0 0">Si lo apagas, la página de Perla se cierra y sus productos vuelven a salir en el catálogo principal.</p>
    </section>
    <div class="barra">
      <label style="flex:1 1 280px;max-width:420px">Buscar por nombre, código, categoría o marca <input id="buscar-perla" type="search" placeholder="Ej. aretes"></label>
      <div class="chips" role="group" aria-label="Qué productos ver">
        <button type="button" class="chip" data-ver-perla="perla" aria-pressed="true" id="cuenta-perla">En Perla (${contar()})</button>
        <button type="button" class="chip" data-ver-perla="todos" aria-pressed="false">Todos los activos</button>
      </div>
    </div>
    <section id="tabla-perla"></section>`;
  const dibujar = () => {
    const texto = normalizar($('#buscar-perla').value);
    const lista = todos.filter((p) => (filtro === 'perla' ? p.enPerla : p.activo)
      && (!texto || normalizar(`${p.nombre} ${p.codigo} ${p.marca} ${p.categoriaNombre || ''}`).includes(texto)));
    $('#tabla-perla').innerHTML = lista.length ? `<div class="tabla-contenedor"><table>
      <thead><tr><th>Producto</th><th>Categoría</th><th class="num">Disponible</th><th class="num">Precio</th><th>Vender en Perla</th></tr></thead>
      <tbody>${lista.map((p) => `<tr class="${p.activo ? '' : 'inactivo'}">
        <td><div class="producto-celda"><img class="miniatura" src="${fotoProducto(p)}" alt="" loading="lazy"><div><strong>${esc(p.nombre)}</strong><span>${esc(p.codigo)} · ${esc(p.marca)}${p.activo ? '' : ' · desactivado'}</span></div></div></td>
        <td>${esc(p.categoriaNombre || '—')}</td><td class="num">${p.disponible}</td><td class="num">${cop(p.precioActual)}</td>
        <td><label class="check"><input type="checkbox" data-perla="${p.id}" ${p.enPerla ? 'checked' : ''} aria-label="Vender ${esc(p.nombre)} en Perla"> ${p.enPerla ? 'Sí' : 'No'}</label></td></tr>`).join('')}</tbody></table>
      <div class="pie-tabla">${lista.length} producto(s)</div></div>`
      : `<div class="tarjeta vacio">${filtro === 'perla' && !texto ? 'Aún no hay productos en Perla. Toca «Todos los activos» y marca los que quieras.' : 'No hay productos con esa búsqueda.'}</div>`;
  };
  $('#copiar-perla').addEventListener('click', () => navigator.clipboard.writeText(url).then(() => avisar('Enlace copiado')));
  $('#perla-habilitado').addEventListener('change', async (e) => {
    const si = e.target.checked;
    e.target.checked = !si;   // solo cambia si el servidor lo guardo
    await intentar(async () => {
      await api('/api/perla', { metodo: 'PUT', datos: { habilitado: si } });
      e.target.checked = si;
      avisar(si ? 'Perla quedó publicado' : 'Perla quedó apagado');
    });
  });
  let espera;
  $('#buscar-perla').addEventListener('input', () => {
    clearTimeout(espera);
    // Al buscar se mira en todos los activos: casi siempre es para agregar algo nuevo.
    espera = setTimeout(() => { if ($('#buscar-perla').value.trim() && filtro === 'perla') elegir('todos'); else dibujar(); }, 200);
  });
  const elegir = (cual) => {
    filtro = cual;
    $$('[data-ver-perla]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.verPerla === cual)));
    dibujar();
  };
  $$('[data-ver-perla]').forEach((b) => b.addEventListener('click', () => elegir(b.dataset.verPerla)));
  $('#tabla-perla').addEventListener('change', async (e) => {
    const casilla = e.target.closest('[data-perla]');
    if (!casilla) return;
    const p = todos.find((x) => x.id === Number(casilla.dataset.perla)), si = casilla.checked;
    casilla.checked = !si;
    await intentar(async () => {
      await api(`/api/productos/${p.id}/perla`, { metodo: 'PUT', datos: { enPerla: si } });
      p.enPerla = si;
      casilla.checked = si;
      casilla.parentElement.lastChild.textContent = si ? ' Sí' : ' No';
      $('#cuenta-perla').textContent = `En Perla (${contar()})`;
      avisar(si ? p.nombre + ' ahora se vende en Perla' : p.nombre + ' volvió al catálogo principal');
    });
  });
  dibujar();
}

async function listaProductos() {
  const [todos, transitos, vencimientos] = await Promise.all([api('/api/productos'), api('/api/compras/transito'), api('/api/inventario/vencimientos')]);
  const camino = unidadesEnCamino(transitos);
  const vence = new Map(); // lo primero que se vence de cada producto
  vencimientos.forEach((l) => { if (!vence.has(l.productoId)) vence.set(l.productoId, l.vence); });
  todos.forEach((p) => { p.vence = vence.get(p.id) || null; });
  todos.forEach((p) => { p.enCamino = camino.get(p.id) || 0; });
  const estado = listaInventario;
  const FILTROS = {
    activos: (p) => p.activo, bajo: (p) => p.activo && p.stockBajo && p.existencias > 0, agotados: (p) => p.activo && !p.combo && p.existencias === 0,
    perdida: bajoCosto, sets: (p) => p.activo && p.combo, inactivos: (p) => !p.activo && !porActivar(p), revista: porActivar,
    vencen: (p) => p.vence && diasPara(p.vence) <= DIAS_POR_VENCER,
  };
  const cuantos = (f) => todos.filter(FILTROS[f]).length;
  if (['perdida', 'vencen'].includes(estado.filtro) && !cuantos(estado.filtro)) estado.filtro = 'activos';
  const ficha = (f, texto) => `<button type="button" class="chip" data-filtro="${f}" aria-pressed="false">${texto} <span>${cuantos(f)}</span></button>`;
  const activos = todos.filter((p) => p.activo);
  $('#sub-inventario').textContent = `${activos.reduce((s, p) => s + (p.combo ? 0 : p.existencias), 0).toLocaleString('es-CO')} unidades en ${activos.length} productos activos`;
  $('#contenido-inventario').innerHTML = `
    <div class="barra">
      <div class="buscador">${icono('buscar')}<input id="buscar-inv" type="search" placeholder="Nombre, código, categoría o marca" aria-label="Buscar por nombre, código, categoría o marca" value="${esc(estado.texto)}"></div>
      <select id="filtro-categoria" aria-label="Categoría" style="flex:0 1 220px"><option value="">Todas las categorías</option>${categoriasCache.map((c) => `<option value="${c.id}" ${String(c.id) === estado.categoria ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>
      <select id="mas-vistas" aria-label="Qué productos ver" style="flex:0 1 200px"><option value="activos">Activos</option><option value="sets">Sets (${cuantos('sets')})</option><option value="inactivos">Desactivados (${cuantos('inactivos')})</option>${cuantos('revista') ? `<option value="revista">De revista (${cuantos('revista')})</option>` : ''}</select>
    </div>
    <div class="chips" role="group" aria-label="Filtrar por estado">${ficha('activos', 'Todos')}${ficha('bajo', 'Stock bajo')}${ficha('agotados', 'Agotados')}${cuantos('vencen') ? ficha('vencen', 'Por vencer') : ''}${cuantos('perdida') ? ficha('perdida', 'Revisar precio') : ''}</div>
    <div class="con-ficha"><section id="tabla-productos"></section><aside class="ficha" id="ficha" aria-label="Ficha del producto"></aside></div>`;

  const ganancia = (p) => !p.costo ? '—' : `<span class="${p.precioActual <= p.costo ? 'texto-perdida' : ''}">${cop(p.precioActual - p.costo)}</span>`;
  const stock = (p) => {
    const fechaVence = p.vence && diasPara(p.vence) <= DIAS_POR_VENCER ? `<br><small>${textoVence(p.vence)}</small>` : '';
    if (!p.activo) return estadoProducto(p) + fechaVence;
    const reservado = p.reservado ? ` <span class="suave" title="Reservadas por pedidos">(${p.reservado} res.)</span>` : '';
    if (p.combo) return `<span title="Sets que se pueden armar con lo que hay">${p.disponible} set(s)</span>${reservado}`;
    const viene = p.enCamino ? `<br><small class="suave">vienen ${p.enCamino}</small>` : '';
    if (p.existencias === 0) return '<span class="etiqueta agotado">Agotado</span>' + viene;
    return (p.stockBajo ? `<span class="etiqueta bajo">Quedan ${p.existencias}</span>` : p.existencias) + reservado + viene + fechaVence;
  };
  const abrir = (id) => {
    estado.elegido = id;
    $$('#tabla-productos tr[data-id]').forEach((f) => f.classList.toggle('elegida', Number(f.dataset.id) === id));
    return intentar(() => detalleProducto(todos.find((p) => p.id === id)));
  };
  const dibujar = () => {
    const texto = normalizar(estado.texto);
    const categoria = Number(estado.categoria) || null;
    const lista = todos.filter((p) => FILTROS[estado.filtro](p)
      && (!categoria || p.categoriaId === categoria)
      && (!texto || normalizar(`${p.nombre} ${p.codigo} ${p.codigoRevista || ''} ${p.marca} ${p.categoriaNombre || ''}`).includes(texto)));
    const visibles = lista.slice(0, estado.cuantos);
    $('#tabla-productos').innerHTML = lista.length ? `
      ${['bajo', 'agotados'].includes(estado.filtro) ? `<div class="aviso-caja pasar-pedir"><span>En Compras puedes escogerlos por marca y armar el pedido.</span><a class="boton" href="#compras" data-abrir-con="por-pedir">Ir a Por pedir</a></div>` : ''}
      ${estado.filtro === 'revista' ? '<div class="aviso-caja" style="margin-bottom:12px"><span>Ya están creados, pero los clientes no los ven. Cuando compres uno, escríbelo en <a href="#nueva-compra">Registrar compra</a> con su código de revista: ahí se activa solo, con su costo y el precio sugerido.</span></div>' : ''}
      <div class="tabla-contenedor compacta"><table>
        <thead><tr><th>Producto</th><th class="num">Stock</th><th class="num">Costo</th><th class="num">Precio</th><th class="num">Ganancia</th></tr></thead>
        <tbody>${visibles.map((p) => `<tr class="seleccionable ${p.activo ? '' : 'inactivo'} ${p.id === estado.elegido ? 'elegida' : ''}" data-id="${p.id}" tabindex="0">
          <td><div class="producto-celda"><img class="miniatura" src="${fotoProducto(p)}" alt="" loading="lazy"><div><strong>${esc(p.nombre)}</strong><span>${esc(p.codigo)} · ${esc(p.marca)}${p.codigoRevista ? ` · revista ${esc(p.codigoRevista)}` : ''}${p.combo ? ' · Set' : ''}</span>
            ${bajoCosto(p) ? `<span class="solo-movil texto-perdida">${p.precioActual < p.costo ? 'Pierdes ' + cop(p.costo - p.precioActual) + ' por unidad' : 'No deja ganancia'}</span>` : ''}</div></div></td>
          <td class="num">${stock(p)}</td><td class="num oculta">${p.costo ? cop(p.costo) : '<span class="texto-aviso">Sin costo</span>'}</td>
          <td class="num"><strong>${p.ofertaActiva ? `<s class="suave" style="font-weight:400">${cop(p.precioVenta)}</s> <span class="precio-oferta">${cop(p.precioOferta)}</span>` : cop(p.precioVenta)}</strong></td>
          <td class="num oculta">${ganancia(p)}</td></tr>`).join('')}</tbody>
      </table><div class="pie-tabla">Mostrando ${visibles.length} de ${lista.length} producto(s)</div></div>${botonVerMas(visibles.length, lista.length)}`
      : `<div class="tarjeta vacio">${todos.length ? 'No hay productos con ese filtro.' : 'Aún no tienes productos. Crea el primero con «Nuevo producto».'}</div>`;
    $$('#tabla-productos tr[data-id]').forEach((fila) => {
      fila.addEventListener('click', () => abrir(Number(fila.dataset.id)));
      fila.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(Number(fila.dataset.id)); });
    });
    $('#tabla-productos [data-ver-mas]')?.addEventListener('click', () => { estado.cuantos += POR_PARTE; dibujar(); });
    // En pantallas anchas la ficha siempre muestra algo: el elegido o el primero de la lista.
    if (hayFicha()) {
      if (visibles.length) abrir(visibles.some((p) => p.id === estado.elegido) ? estado.elegido : visibles[0].id);
      else $('#ficha').innerHTML = '<p class="vacio">Sin producto elegido.</p>';
    }
  };
  const marcarFiltro = () => {
    $$('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filtro === estado.filtro)));
    $('#mas-vistas').value = ['sets', 'inactivos', 'revista'].includes(estado.filtro) ? estado.filtro : 'activos';
  };
  const cambiar = (cambios) => { Object.assign(estado, cambios, { cuantos: POR_PARTE }); marcarFiltro(); dibujar(); };

  let espera;
  $('#buscar-inv').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => $('#buscar-inv') && cambiar({ texto: $('#buscar-inv').value }), 200); });
  $('#filtro-categoria').addEventListener('change', (e) => cambiar({ categoria: e.target.value }));
  $('#mas-vistas').addEventListener('change', (e) => cambiar({ filtro: e.target.value }));
  $$('[data-filtro]').forEach((b) => b.addEventListener('click', () => cambiar({ filtro: b.dataset.filtro })));
  marcarFiltro();
  dibujar();
  if (estado.abrirUnico) {
    estado.abrirUnico = false;
    const p = todos.find((x) => x.codigo === estado.texto);
    if (p && !hayFicha()) abrir(p.id);
  }
}

/** La ficha va al lado de la lista si la pantalla es ancha; en el celular, en una ventana. */
const hayFicha = () => { const f = $('#ficha'); return !!f && getComputedStyle(f).display !== 'none'; };
let turnoFicha = 0;
function mostrarFicha(titulo, foto, cuerpo) {
  if (!hayFicha()) return abrirModal(titulo, `<div class="cuerpo">${foto}${cuerpo}</div>`);
  const f = $('#ficha');
  f.innerHTML = `${foto}<div class="cuerpo"><h2>${titulo}</h2>${cuerpo}</div>`;
  f.scrollTop = 0;
  return f;
}

const fotoFicha = (p) => `<div class="foto"><img src="${fotoProducto(p)}" alt=""></div>`;
const accionFicha = (accion, ic, texto) => `<button type="button" data-accion="${accion}">${icono(ic)}${texto}${icono('derecha', 16).replace('icono-svg', 'icono-svg fin')}</button>`;
const pieFicha = (p, que) => `<div>
  <button type="button" class="enlace-boton ${p.activo ? 'peligro' : ''}" data-accion="activo">${p.activo ? 'Desactivar' : 'Activar'} ${que}</button>
  ${p.activo ? '' : '<button type="button" class="enlace-boton peligro" data-accion="eliminar">Eliminar</button>'}</div>`;

/** Aviso de un producto que no deja ganancia y, si se puede, el boton para subirlo al precio sugerido. */
function avisoPerdida(p) {
  if (!bajoCosto(p)) return '';
  const falta = p.costo - p.precioActual;
  const puede = !p.ofertaActiva && p.precioSugerido > p.precioVenta;
  return `<div class="bloque-perdida"><div>${icono('alerta')}<span>${falta > 0 ? `Pierdes ${cop(falta)} en cada unidad.` : 'Se vende por lo mismo que costó.'} ${puede ? `El precio sugerido es ${cop(p.precioSugerido)}.`
    : p.ofertaActiva ? 'Es por la oferta: cámbiala en «Editar».' : ''}</span></div>
    ${puede ? `<button type="button" class="primario" data-accion="sugerido">Cambiar a ${cop(p.precioSugerido)}</button>` : ''}</div>`;
}

/** Con cuantos dias se avisa que un producto se vence (igual que en el servidor). */
const DIAS_POR_VENCER = 60;
const diasPara = (dia) => diasEntre(hoyISO(), dia) - 1;
const textoVence = (dia) => diasPara(dia) < 0 ? `<span class="texto-perdida">venció el ${fechaTexto(dia)}</span>`
  : `<span class="${diasPara(dia) <= DIAS_POR_VENCER ? 'texto-aviso' : ''}">vence el ${fechaTexto(dia)}</span>`;

/** Poner, cambiar o quitar la fecha de vencimiento de un lote. */
function cambiarVencimiento(p, lote, recargar) {
  const m = abrirModal('Vencimiento · ' + esc(p.nombre), `
    <form id="form-vence" style="display:flex;flex-direction:column;gap:12px">
      <p class="suave" style="margin:0">Lote del ${fechaCorta(lote.fecha)} (${esc(lote.origen)}): quedan ${lote.cantidadDisponible}.</p>
      <label>¿Cuándo se vence? <input type="date" name="vence" value="${lote.vence || ''}"></label>
      <p class="suave" style="margin:0">Te avisamos en Inicio ${DIAS_POR_VENCER} días antes. Déjala vacía si no se vence.</p>
    </form>
    <div class="modal-pie"><button data-cerrar>Volver</button><button class="primario" form="form-vence">Guardar</button></div>`);
  $('#form-vence', m).addEventListener('submit', (e) => {
    e.preventDefault();
    const vence = e.target.vence.value || null;
    intentar(async () => {
      await api(`/api/inventario/lotes/${lote.id}/vencimiento`, { metodo: 'PUT', datos: { vence } });
      cerrarModal();
      avisar(vence ? 'Fecha de vencimiento guardada' : 'El lote quedó sin vencimiento');
      recargar();
    });
  });
}

/** Lotes y acciones del producto elegido. */
async function detalleProducto(p) {
  if (p.combo) { turnoFicha++; return detalleSet(p); }
  const mio = ++turnoFicha;
  const lotes = await api(`/api/inventario/${p.id}/lotes`);
  if (mio !== turnoFicha) return; // ya se eligio otro producto
  const recargar = volverAInventario;
  const m = mostrarFicha(esc(p.nombre), fotoFicha(p), `
      <p class="suave" style="margin:-10px 0 0">${esc(p.codigo)} · ${esc(p.marca)}${p.categoriaNombre ? ' · ' + esc(p.categoriaNombre) : ''}${p.codigoRevista ? ` · revista ${esc(p.codigoRevista)}` : ''} ${estadoProducto(p)}</p>
      <div class="tres"><span>Precio<strong>${cop(p.precioActual)}</strong></span><span>Costo<strong>${cop(p.costo)}</strong></span>
        <span>Ganancia<strong class="${p.costo && p.precioActual <= p.costo ? 'en-perdida' : ''}">${p.costo ? cop(p.precioActual - p.costo) : '—'}</strong></span>
        <span>Stock<strong>${p.existencias}</strong></span><span>Mínimo<strong>${p.stockMinimo}</strong></span>${p.reservado ? `<span>Reservado<strong>${p.reservado}</strong></span>` : ''}${p.enCamino ? `<span>En camino<strong>${p.enCamino}</strong></span>` : ''}</div>
      ${avisoPerdida(p)}
      ${p.precioOferta ? `<p style="margin:0"><span class="etiqueta numero">Oferta</span> ${cop(p.precioOferta)} en lugar de ${cop(p.precioVenta)} (−${Math.round((1 - p.precioOferta / p.precioVenta) * 100)} %) · ${textoVigencia(p)}${p.ofertaActiva ? '' : ' · <strong>no está activa hoy</strong>'}</p>` : ''}
      ${!bajoCosto(p) && p.costo && p.precioVenta !== p.precioSugerido ? `<p class="suave" style="margin:0">Precio sugerido con el costo actual: ${cop(p.precioSugerido)}.</p>` : ''}
      <div class="dos-botones"><button type="button" data-accion="editar">${icono('editar', 18)}Editar</button><button type="button" data-accion="fotos">${icono('foto', 18)}Fotos (${p.imagenes.length})</button></div>
      <div class="lista-acciones">${p.activo ? accionFicha('pedir', 'camion', paraPedir.has(p.id) ? 'Ya está en Por pedir' : 'Agregar a Por pedir') : ''}${accionFicha('ajustar', 'caja', 'Ajustar existencias')}${accionFicha('historial', 'etiqueta', 'Historial de precios')}${accionFicha('trazabilidad', 'repetir', 'Entradas y salidas')}</div>
      <div><h3 style="margin:0 0 4px">Lotes que entraron</h3>
        <div class="renglones">${lotes.map((l) => `<div><span>${fechaCorta(l.fecha)} · ${esc(l.origen)}<br><small>quedan ${l.cantidadDisponible} de ${l.cantidadInicial}${l.vence && l.cantidadDisponible ? ' · ' + textoVence(l.vence) : ''}</small>${l.cantidadDisponible ? `<br><button type="button" class="enlace-boton" data-vence="${l.id}">${l.vence ? 'Cambiar vencimiento' : 'Poner vencimiento'}</button>` : ''}</span><span>${cop(l.costoUnitario)}</span></div>`).join('') || '<p class="suave" style="margin:0">Todavía no ha entrado mercancía. Registra una compra.</p>'}</div>
        ${lotes.length ? '<small class="suave">Se vende primero lo que entró antes.</small>' : ''}</div>
      ${pieFicha(p, 'producto')}`);
  const acciones = {
    editar: () => formularioProducto(p, recargar),
    fotos: () => gestionarImagenes(p.id, recargar),
    pedir: () => {
      if (!paraPedir.has(p.id)) paraPedir.set(p.id, Math.max(1, p.stockMinimo + 1 - p.disponible - p.enCamino));
      avisar(`${p.nombre} está en Por pedir (${plural(paraPedir.size, 'producto escogido', 'productos escogidos')})`);
      $('[data-accion="pedir"]', m).childNodes[1].textContent = 'Ya está en Por pedir';
    },
    ajustar: () => ajustarInventario(p, recargar, lotes),
    historial: () => historialPrecios(p),
    sugerido: () => {
      if (!confirm(`¿Cambiar el precio de «${p.nombre}» de ${cop(p.precioVenta)} a ${cop(p.precioSugerido)}? También cambia en el catálogo.`)) return;
      intentar(async () => {
        await api('/api/productos/' + p.id, { metodo: 'PUT', datos: {
          nombre: p.nombre, marca: p.marca, categoriaId: p.categoriaId, descripcion: p.descripcion, costo: p.costo, precioVenta: p.precioSugerido,
          stockMinimo: p.stockMinimo, precioOferta: p.precioOferta, ofertaDesde: p.ofertaDesde, ofertaHasta: p.ofertaHasta } });
        cerrarModal();
        avisar(`${p.nombre} quedó en ${cop(p.precioSugerido)}`);
        recargar();
      });
    },
    trazabilidad: () => {
      cerrarModal();
      $$('[data-pestana]').forEach((x) => x.classList.toggle('activo', x.dataset.pestana === 'trazabilidad'));
      intentar(() => trazabilidad(p.id));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    activo: () => intentar(async () => {
      await api(`/api/productos/${p.id}/activo`, { metodo: 'PUT', datos: { activo: !p.activo } });
      cerrarModal();
      avisar(p.activo ? 'Producto desactivado (su historial se conserva)' : 'Producto activado');
      recargar();
    }),
    eliminar: () => {
      if (!confirm(`¿Eliminar definitivamente ${p.codigo} «${p.nombre}»? Solo se puede si nunca tuvo compras, ventas ni movimientos.`)) return;
      intentar(async () => {
        await api(`/api/productos/${p.id}`, { metodo: 'DELETE' });
        cerrarModal();
        avisar('Producto eliminado');
        recargar();
      });
    },
  };
  $$('[data-accion]', m).forEach((b) => b.addEventListener('click', acciones[b.dataset.accion]));
  $$('[data-vence]', m).forEach((b) => b.addEventListener('click', () => cambiarVencimiento(p, lotes.find((l) => l.id === Number(b.dataset.vence)), recargar)));
}

/** Un set no tiene lotes: se muestra lo que incluye y para cuantos sets alcanza cada producto. */
function detalleSet(p) {
  const recargar = volverAInventario;
  const ahorro = p.precioSeparado - p.precioActual;
  const m = mostrarFicha(esc(p.nombre), fotoFicha(p), `
      <p class="suave" style="margin:-10px 0 0">${esc(p.codigo)} · ${esc(p.marca)} · Set ${p.activo ? '' : estadoProducto(p)}</p>
      <div class="tres"><span>Precio<strong>${cop(p.precioActual)}</strong></span><span>Costo<strong>${cop(p.costo)}</strong></span><span>Ganancia<strong class="${p.precioActual <= p.costo ? 'en-perdida' : ''}">${cop(p.precioActual - p.costo)}</strong></span></div>
      <p style="margin:0">Alcanza para <strong>${p.disponible}</strong> set(s)${p.reservado ? ` · ${p.reservado} pedido(s) pendiente(s)` : ''}. Por separado costaría ${cop(p.precioSeparado)}${ahorro > 0 ? `: el cliente ahorra ${cop(ahorro)}` : ''}.</p>
      <div class="dos-botones"><button type="button" data-accion="editar">${icono('editar', 18)}Editar</button><button type="button" data-accion="fotos">${icono('foto', 18)}Fotos (${p.imagenes.length})</button></div>
      <div class="lista-acciones">${accionFicha('historial', 'etiqueta', 'Historial de precios')}</div>
      <div><h3 style="margin:0 0 4px">Qué incluye</h3>
        <div class="renglones">${p.componentes.map((c) => `<div><span>${c.cantidad} × ${esc(c.nombre)}<br><small>${c.disponible} disponibles · alcanza para ${Math.floor(c.disponible / c.cantidad)}</small></span><span>${cop(c.precioActual)}</span></div>`).join('')}</div>
        <small class="suave">Al vender el set salen del inventario los productos que incluye.</small></div>
      ${pieFicha(p, 'set')}`);
  const acciones = {
    editar: () => intentar(() => formularioSet(p, recargar)),
    fotos: () => gestionarImagenes(p.id, recargar),
    historial: () => historialPrecios(p),
    activo: () => intentar(async () => {
      await api(`/api/productos/${p.id}/activo`, { metodo: 'PUT', datos: { activo: !p.activo } });
      cerrarModal();
      avisar(p.activo ? 'Set desactivado: ya no aparece en el catálogo' : 'Set activado');
      recargar();
    }),
    eliminar: () => {
      if (!confirm(`¿Eliminar definitivamente el set ${p.codigo} «${p.nombre}»? Solo se puede si nunca se vendió ni se pidió.`)) return;
      intentar(async () => {
        await api(`/api/productos/${p.id}`, { metodo: 'DELETE' });
        cerrarModal();
        avisar('Set eliminado');
        recargar();
      });
    },
  };
  $$('[data-accion]', m).forEach((b) => b.addEventListener('click', acciones[b.dataset.accion]));
}

/** Crear o editar un set: se eligen los productos que incluye y su precio. */
async function formularioSet(p, recargar) {
  const disponibles = (await api('/api/productos?soloActivos=true')).filter((x) => !x.combo);
  if (disponibles.length < 1) { avisar('Primero crea los productos que va a incluir el set', 'error'); return; }
  let filas = p ? p.componentes.map((c) => ({ productoId: c.productoId, cantidad: c.cantidad })) : [{ productoId: '', cantidad: 1 }, { productoId: '', cantidad: 1 }];
  const opciones = (elegido) => '<option value="">Elige un producto</option>' + disponibles.map((x) =>
    `<option value="${x.id}" ${x.id === elegido ? 'selected' : ''}>${esc(x.nombre)} · ${esc(x.marca)} (${x.disponible} disp.)</option>`).join('');
  const m = abrirModal(p ? 'Editar set ' + esc(p.codigo) : 'Nuevo set', `
    <form id="form-set" class="campos">
      <label class="ancho">Nombre del set * <input name="nombre" required value="${esc(p?.nombre)}" placeholder="Ej. Set Kaiak Clásico + Aventura"></label>
      <label>Marca * <input name="marca" required value="${esc(p?.marca)}"></label>
      <label>Categoría <select name="categoriaId" data-numero><option value="">Sin categoría</option>
        ${categoriasCache.map((c) => `<option value="${c.id}" ${c.id === p?.categoriaId ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
      <div class="ancho"><strong>Productos que incluye</strong><div id="filas-set" style="display:flex;flex-direction:column;gap:8px;margin-top:8px"></div>
        <button type="button" class="pequeno" id="agregar-fila" style="margin-top:8px">${icono('mas', 16)}Agregar producto</button></div>
      <label>Precio del set (COP) <input name="precioVenta" type="number" min="0" step="1" data-numero value="${p?.precioVenta ?? ''}" placeholder="Vacío = suma por separado"></label>
      <div id="resumen-set" class="suave" style="align-self:end"></div>
      <label class="ancho">Descripción <textarea name="descripcion">${esc(p?.descripcion)}</textarea></label>
      <label class="ancho">Fotos ${p?.imagenes.length ? `(ya tiene ${p.imagenes.length}; las nuevas se agregan)` : '(una foto del set armado se ve mejor en el catálogo)'}
        <input type="file" id="fotos-set" accept="image/*" multiple></label>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-set">Guardar set</button></div>`);
  const form = $('#form-set', m);
  const elegidos = () => filas.filter((f) => f.productoId).map((f) => ({ ...f, p: disponibles.find((x) => x.id === f.productoId) })).filter((f) => f.p);
  const resumir = () => {
    const lista = elegidos();
    const separado = lista.reduce((s, f) => s + f.p.precioActual * f.cantidad, 0);
    const costo = lista.reduce((s, f) => s + f.p.costo * f.cantidad, 0);
    const alcanza = lista.length ? Math.min(...lista.map((f) => Math.floor(f.p.disponible / f.cantidad))) : 0;
    const precio = Number(form.precioVenta.value) || separado;
    $('#resumen-set', m).innerHTML = lista.length ? `Por separado: <strong>${cop(separado)}</strong>${precio < separado ? ` · ahorro ${Math.round((1 - precio / separado) * 100)} %` : ''}<br>
      Costo: ${cop(costo)} · utilidad: <strong style="color:${precio < costo ? 'var(--peligro)' : 'inherit'}">${cop(precio - costo)}</strong><br>Alcanza para ${alcanza} set(s) hoy` : 'Elige los productos del set';
    return { costo, precio };
  };
  const dibujarFilas = () => {
    $('#filas-set', m).innerHTML = filas.map((f, i) => `<div class="fila" style="gap:8px;flex-wrap:nowrap">
      <select data-fila="${i}" style="flex:1 1 auto;min-width:0">${opciones(f.productoId)}</select>
      <input data-cant="${i}" type="number" min="1" step="1" value="${f.cantidad}" style="width:76px" aria-label="Cantidad por set">
      <button type="button" class="icono" data-quitar="${i}" aria-label="Quitar" ${filas.length <= 1 ? 'disabled' : ''}>✕</button></div>`).join('');
    $$('[data-fila]', m).forEach((s) => s.addEventListener('change', () => {
      filas[s.dataset.fila].productoId = Number(s.value) || '';
      const primero = elegidos()[0];
      if (primero && !form.marca.value) form.marca.value = primero.p.marca;
      resumir();
    }));
    $$('[data-cant]', m).forEach((c) => c.addEventListener('input', () => { filas[c.dataset.cant].cantidad = Math.max(1, Number(c.value) || 1); resumir(); }));
    $$('[data-quitar]', m).forEach((b) => b.addEventListener('click', () => { filas.splice(Number(b.dataset.quitar), 1); dibujarFilas(); }));
    resumir();
  };
  $('#agregar-fila', m).addEventListener('click', () => { filas.push({ productoId: '', cantidad: 1 }); dibujarFilas(); });
  form.precioVenta.addEventListener('input', resumir);
  dibujarFilas();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      const lista = elegidos();
      if (!lista.length) throw new Error('Elige los productos que incluye el set.');
      const { costo, precio } = resumir();
      if (precio < costo && !confirm(`El precio del set (${cop(precio)}) queda por debajo del costo (${cop(costo)}). Perderías dinero en cada venta.\n\n¿Guardar de todas formas?`)) return;
      const datos = leerFormulario(form);
      Object.assign(datos, {
        costo: 0, stockMinimo: 0, precioVenta: datos.precioVenta ?? 0,
        precioOferta: p?.precioOferta ?? null, ofertaDesde: p?.ofertaDesde ?? null, ofertaHasta: p?.ofertaHasta ?? null,
        componentes: lista.map((f) => ({ productoId: f.productoId, cantidad: f.cantidad })),
      });
      if (p && !datos.precioVenta) datos.precioVenta = lista.reduce((s, f) => s + f.p.precioActual * f.cantidad, 0);
      const guardado = await api(p ? '/api/productos/' + p.id : '/api/productos', { metodo: p ? 'PUT' : 'POST', datos });
      const fotos = $('#fotos-set', m).files;
      if (fotos.length) {
        await api(`/api/productos/${guardado.id}/imagenes`, { metodo: 'POST', formulario: await formularioFotos(fotos) });
      }
      cerrarModal();
      avisar(`Set guardado · alcanza para ${guardado.disponible} set(s)`);
      recargar();
    });
  });
}

/** "del 1 al 15 de noviembre", "hasta el 15 de noviembre" o "sin fecha de fin". */
function textoVigencia(p) {
  const f = (d) => new Date(d + 'T00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
  if (p.ofertaDesde && p.ofertaHasta) return `del ${f(p.ofertaDesde)} al ${f(p.ofertaHasta)}`;
  if (p.ofertaHasta) return `hasta el ${f(p.ofertaHasta)}`;
  if (p.ofertaDesde) return `desde el ${f(p.ofertaDesde)}, sin fecha de fin`;
  return 'sin fecha de fin';
}

function formularioProducto(p, recargar) {
  const m = abrirModal(p ? 'Editar ' + esc(p.codigo) : 'Nuevo producto', `
    <form id="form-producto" class="campos">
      <label class="ancho">Nombre * <input name="nombre" required value="${esc(p?.nombre)}"></label>
      <label>Marca * <input name="marca" required value="${esc(p?.marca)}"></label>
      <label>Categoría <select name="categoriaId" data-numero><option value="">Sin categoría</option>
        ${categoriasCache.map((c) => `<option value="${c.id}" ${c.id === p?.categoriaId ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
      <label>Costo (COP) * <input name="costo" type="number" min="0" step="1" required data-numero value="${p?.costo ?? ''}"></label>
      <label>Precio de venta (COP) <input name="precioVenta" type="number" min="0" step="1" data-numero value="${p?.precioVenta ?? ''}" placeholder="Vacío = sugerido"></label>
      <div class="ancho fila"><span class="suave" id="sugerido"></span><button type="button" class="pequeno" id="usar-sugerido">Usar precio sugerido</button></div>
      <label>Código de la revista (opcional) <input name="codigoRevista" maxlength="30" value="${esc(p?.codigoRevista)}" placeholder="Ej. 127109"></label>
      <label>Stock mínimo <input name="stockMinimo" type="number" min="0" step="1" data-numero value="${p?.stockMinimo ?? 0}"></label>
      <label class="ancho">Descripción <textarea name="descripcion">${esc(p?.descripcion)}</textarea></label>
      <label class="check ancho"><input type="checkbox" name="enPerla" ${p?.enPerla ? 'checked' : ''}> Venderlo en el catálogo Perla (bisutería) y no en el principal</label>
      <h3 class="ancho" style="margin:6px 0 -6px">Oferta en el catálogo <span class="suave" style="font-weight:400">(opcional)</span></h3>
      <label>Precio de oferta (COP) <input name="precioOferta" type="number" min="0" step="1" data-numero value="${p?.precioOferta ?? ''}" placeholder="Vacío = sin oferta"></label>
      <label>o descuento (%) <input id="oferta-porcentaje" type="number" min="1" max="90" step="1" placeholder="Ej. 15"></label>
      <label>Desde <input name="ofertaDesde" type="date" value="${p?.ofertaDesde ?? ''}"></label>
      <label>Hasta <input name="ofertaHasta" type="date" value="${p?.ofertaHasta ?? ''}"></label>
      <p class="ancho suave" style="margin:0">Sin fechas, la oferta dura hasta que borres el precio de oferta. En el catálogo se ve el precio normal tachado.</p>
      <label class="ancho">Fotos ${p?.imagenes.length ? `(ya tiene ${p.imagenes.length}; las nuevas se agregan)` : '(desde el celular puedes tomarla con la cámara)'}
        <input type="file" id="fotos-producto" accept="image/*" multiple></label>
      ${p ? '' : '<p class="ancho suave">Las existencias se cargan registrando una <strong>Compra</strong> (o un ajuste de inventario).</p>'}
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-producto">Guardar</button></div>`);
  const form = $('#form-producto', m);
  let sugerido = 0;
  const calcular = async () => {
    const costo = Number(form.costo.value || 0);
    sugerido = (await api('/api/productos/precio-sugerido?costo=' + costo)).precio;
    $('#sugerido', m).textContent = 'Precio sugerido: ' + cop(sugerido);
  };
  form.costo.addEventListener('input', calcular);
  $('#usar-sugerido', m).addEventListener('click', () => { form.precioVenta.value = sugerido; });
  calcular();
  const precioNormal = () => Number(form.precioVenta.value || sugerido || 0);
  // El porcentaje solo ayuda a calcular: lo que se guarda es el precio de oferta (redondeado a la centena).
  $('#oferta-porcentaje', m).addEventListener('input', (e) => {
    const pct = Number(e.target.value);
    form.precioOferta.value = pct > 0 && pct < 100 ? Math.round(precioNormal() * (1 - pct / 100) / 100) * 100 : '';
  });
  form.precioOferta.addEventListener('input', () => {
    const oferta = Number(form.precioOferta.value);
    $('#oferta-porcentaje', m).value = oferta > 0 && precioNormal() ? Math.round((1 - oferta / precioNormal()) * 100) : '';
  });
  form.precioOferta.dispatchEvent(new Event('input'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      const datos = leerFormulario(form);
      datos.codigoRevista = form.codigoRevista.value.trim();
      datos.precioVenta = datos.precioVenta ?? 0;
      if (p && !datos.precioVenta) datos.precioVenta = sugerido;
      if (datos.precioOferta && datos.precioOferta < (datos.costo ?? 0)
          && !confirm(`El precio de oferta (${cop(datos.precioOferta)}) queda por debajo del costo (${cop(datos.costo)}). Perderías dinero en cada venta.\n\n¿Guardar de todas formas?`)) return;
      const guardado = await api(p ? '/api/productos/' + p.id : '/api/productos', { metodo: p ? 'PUT' : 'POST', datos });
      const fotos = $('#fotos-producto', m).files;
      if (fotos.length) {
        await api(`/api/productos/${guardado.id}/imagenes`, { metodo: 'POST', formulario: await formularioFotos(fotos) });
      }
      cerrarModal();
      avisar(fotos.length ? `Producto guardado con ${fotos.length} foto(s)` : 'Producto guardado');
      recargar();
    });
  });
}

function gestionarCategorias(alTerminar) {
  const dibujar = () => {
    const m = abrirModal('Categorías', `
      <form id="form-cat" class="fila"><input name="nombre" placeholder="Nueva categoría" required style="flex:1"><button class="primario">Agregar</button></form>
      <div class="tabla-contenedor" style="margin-top:1em"><table><tbody>
        ${categoriasCache.map((c) => `<tr><td>${esc(c.nombre)}</td><td class="num"><button class="pequeno" data-renombrar="${c.id}">Renombrar</button></td></tr>`).join('') || '<tr><td class="vacio">Sin categorías</td></tr>'}
      </tbody></table></div>
      <div class="modal-pie"><button data-cerrar>Listo</button></div>`);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) alTerminar(); });
    $('#form-cat', m).addEventListener('submit', (e) => {
      e.preventDefault();
      intentar(async () => {
        await api('/api/categorias', { metodo: 'POST', datos: { nombre: e.target.nombre.value } });
        categoriasCache = await api('/api/categorias');
        dibujar();
      });
    });
    $$('[data-renombrar]', m).forEach((b) => b.addEventListener('click', () => {
      const actual = categoriasCache.find((c) => c.id === Number(b.dataset.renombrar));
      const nombre = prompt('Nuevo nombre', actual.nombre);
      if (!nombre) return;
      intentar(async () => {
        await api('/api/categorias/' + actual.id, { metodo: 'PUT', datos: { nombre } });
        categoriasCache = await api('/api/categorias');
        dibujar();
      });
    }));
  };
  dibujar();
}

async function gestionarImagenes(id, recargar) {
  const p = await api('/api/productos/' + id);
  const m = abrirModal('Fotos · ' + esc(p.nombre), `
    <p class="suave">La primera foto (★) es la principal y se muestra en el catálogo. Desde el celular puedes tomar la foto directamente.</p>
    <div class="galeria">${p.imagenes.map((img, i) => `<figure><img src="/api/public/imagenes/${img}" alt="">
      <figcaption>${i === 0 ? '<span class="etiqueta">★ Principal</span>' : `<button class="pequeno" data-principal="${img}">★ Principal</button>`}
      <button class="pequeno peligro" data-borrar="${img}">Eliminar</button></figcaption></figure>`).join('')}</div>
    <form id="form-img" class="fila" style="margin-top:1em"><input type="file" name="archivos" accept="image/*" multiple required style="flex:1"><button class="primario">Subir</button></form>
    <div class="modal-pie"><button data-cerrar>Listo</button></div>`);
  m.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) recargar(); });
  $('#form-img', m).addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      await api(`/api/productos/${id}/imagenes`, { metodo: 'POST', formulario: await formularioFotos(e.target.archivos.files) });
      avisar('Fotos agregadas');
      gestionarImagenes(id, recargar);
    });
  });
  $$('[data-principal]', m).forEach((b) => b.addEventListener('click', () => intentar(async () => {
    await api(`/api/imagenes/${b.dataset.principal}/principal`, { metodo: 'PUT' });
    gestionarImagenes(id, recargar);
  })));
  $$('[data-borrar]', m).forEach((b) => b.addEventListener('click', () => {
    if (!confirm('¿Eliminar esta foto?')) return;
    intentar(async () => {
      await api(`/api/imagenes/${b.dataset.borrar}`, { metodo: 'DELETE' });
      gestionarImagenes(id, recargar);
    });
  }));
}

async function historialPrecios(p) {
  const lista = await api(`/api/productos/${p.id}/historial-precios`);
  abrirModal('Historial de precios · ' + esc(p.nombre), `
    <div class="tabla-contenedor"><table><thead><tr><th>Fecha</th><th class="num">Anterior</th><th class="num">Nuevo</th></tr></thead><tbody>
    ${lista.map((h) => `<tr><td>${fechaHora(h.fecha)}</td><td class="num">${cop(h.precioAnterior)}</td><td class="num">${cop(h.precioNuevo)}</td></tr>`).join('') || '<tr><td colspan="3" class="vacio">Sin cambios de precio</td></tr>'}
    </tbody></table></div><div class="modal-pie"><button data-cerrar>Cerrar</button></div>`);
}

/** Motivos de un ajuste; «Otro» obliga a explicarlo. */
const MOTIVOS_AJUSTE = { '-1': ['Dañado', 'Perdido', 'Regalo o muestra', 'Uso propio', 'Vencido', 'Otro'], 1: ['Lo encontré', 'Regalo del proveedor', 'Devolución', 'Otro'] };

function ajustarInventario(p, recargar, lotes = []) {
  const conUnidades = lotes.filter((l) => l.cantidadDisponible > 0).reverse(); // del mas antiguo al mas nuevo
  const m = abrirModal('Ajustar existencias · ' + esc(p.nombre), `
    <form id="form-ajuste" class="campos">
      <fieldset class="opciones parejo ancho"><legend>¿Qué pasó?</legend>${pastillas('tipo', [['-1', 'Salieron unidades'], ['1', 'Entraron unidades']], '-1')}</fieldset>
      <label>¿Cuántas? <input type="number" name="cantidad" min="1" required></label>
      <p class="suave" id="queda-ajuste" style="align-self:end;margin:0 0 12px"></p>
      <fieldset class="opciones ancho"><legend>Motivo</legend><div id="motivos-ajuste" style="display:contents"></div></fieldset>
      <label class="ancho"><span id="rotulo-detalle">Detalle (opcional)</span><input name="detalle" maxlength="150" placeholder="Ej. se cayó y se rompió la tapa"></label>
      ${conUnidades.length > 1 ? `<label class="ancho" id="campo-lote">¿De qué lote? <select name="lote"><option value="">El más antiguo primero</option>${conUnidades.map((l) => `<option value="${l.id}">${fechaCorta(l.fecha)} · quedan ${l.cantidadDisponible}${l.vence ? ' · vence ' + fechaTexto(l.vence) : ''}</option>`).join('')}</select></label>` : ''}
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-ajuste">Guardar ajuste</button></div>`);
  const form = $('#form-ajuste', m);
  const tipo = () => form.querySelector('[name=tipo]:checked').value;
  const motivo = () => form.querySelector('[name=motivo]:checked')?.value;
  const refrescar = () => {
    const queda = p.existencias + Number(tipo()) * Number(form.cantidad.value || 0);
    $('#queda-ajuste', m).innerHTML = `Hay ${p.existencias} · ${queda < 0 ? '<span class="texto-perdida">no hay tantas</span>' : `quedarían <strong>${queda}</strong>`}`;
    form.detalle.required = motivo() === 'Otro';
    $('#rotulo-detalle', m).textContent = motivo() === 'Otro' ? 'Explica qué pasó' : 'Detalle (opcional)';
    if ($('#campo-lote', m)) $('#campo-lote', m).hidden = tipo() === '1';
  };
  const ponerMotivos = () => { $('#motivos-ajuste', m).innerHTML = pastillas('motivo', MOTIVOS_AJUSTE[tipo()].map((x) => [x, x]), ''); };
  ponerMotivos();
  form.addEventListener('input', refrescar);
  form.addEventListener('change', (e) => { if (e.target.name === 'tipo') ponerMotivos(); refrescar(); });
  refrescar();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!motivo()) return avisar('Escoge el motivo del ajuste', 'error');
    const detalle = form.detalle.value.trim();
    if (motivo() === 'Otro' && !detalle) return avisar('Explica qué pasó', 'error');
    const texto = motivo() === 'Otro' ? detalle : motivo() + (detalle ? ': ' + detalle : '');
    intentar(async () => {
      await api('/api/inventario/ajustes', { metodo: 'POST', datos: { productoId: p.id, cantidad: Number(form.cantidad.value) * Number(tipo()), motivo: texto,
        loteId: tipo() === '-1' && form.lote?.value ? Number(form.lote.value) : null } });
      cerrarModal();
      avisar('Ajuste registrado');
      recargar();
    });
  });
}

/** Conteo fisico a medias: {productoId: {c: contado, s: lo que decia el sistema}}. Se guarda en este equipo. */
const leerConteo = () => { try { return JSON.parse(localStorage.getItem('conteo')) || {}; } catch { return {}; } };
const guardarConteo = (conteo) => { try { localStorage.setItem('conteo', JSON.stringify(conteo)); } catch { /* sin almacenamiento */ } };

/** Conteo fisico: se escribe lo que hay en la tienda y al final se corrigen juntas las diferencias. */
async function conteoFisico() {
  const productos = (await api('/api/productos?soloActivos=true')).filter((p) => !p.combo)
    .sort((a, b) => (a.marca || '').localeCompare(b.marca || '', 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  const conteo = leerConteo();
  // Si las existencias cambiaron despues de contar (por ejemplo, una venta), ese producto se cuenta otra vez.
  const cambiaron = [];
  Object.keys(conteo).forEach((id) => {
    const p = productos.find((x) => x.id === Number(id));
    if (p && conteo[id].s === p.existencias) return;
    if (p) cambiaron.push(p.nombre);
    delete conteo[id];
  });
  guardarConteo(conteo);
  const marcas = [...new Set(productos.map((p) => p.marca).filter(Boolean))];
  const diferencia = (p) => conteo[p.id] ? conteo[p.id].c - p.existencias : null;
  const estado = { ver: 'todos', texto: '', marca: '', cuantos: POR_PARTE };
  const VER = { todos: () => true, hay: (p) => p.existencias > 0, faltan: (p) => !conteo[p.id], diferencias: (p) => !!diferencia(p) };
  $('#contenido-inventario').innerHTML = `
    <div class="aviso-caja"><div>Cuenta lo que hay en la tienda y escríbelo. El inventario <strong>no cambia</strong> hasta que revises las diferencias y las corrijas. Lo que llevas se guarda en este equipo.
      <br>Cuenta también lo apartado para pedidos <strong>por confirmar</strong>. No cuentes lo de pedidos <strong>ya confirmados</strong>: el sistema ya lo descontó.</div></div>
    ${cambiaron.length ? `<div class="aviso-caja"><div><strong>Vuelve a contar:</strong> ${esc(cambiaron.slice(0, 5).join(', '))}${cambiaron.length > 5 ? ` y ${cambiaron.length - 5} más` : ''}. Sus existencias cambiaron después de contarlos.</div></div>` : ''}
    <div class="barra">
      <div class="buscador">${icono('buscar')}<input id="buscar-conteo" type="search" placeholder="Nombre, código o marca" aria-label="Buscar producto"></div>
      <select id="marca-conteo" aria-label="Marca" style="flex:0 1 220px"><option value="">Todas las marcas</option>${marcas.map((x) => `<option>${esc(x)}</option>`).join('')}</select>
    </div>
    <div class="chips" role="group" aria-label="Qué productos ver">${[['todos', 'Todos'], ['hay', 'Con existencias'], ['faltan', 'Sin contar'], ['diferencias', 'Con diferencia']].map(([v, x]) => `<button type="button" class="chip" data-conteo="${v}">${x}</button>`).join('')}</div>
    <section id="lista-conteo"></section>
    <div class="barra-pedido" id="barra-conteo" hidden><div><strong id="conteo-cuantos"></strong><span id="conteo-diferencias"></span></div>
      <button type="button" class="enlace-boton" id="borrar-conteo">Empezar de nuevo</button><button type="button" class="primario" id="revisar-conteo">Revisar</button></div>`;
  const conDiferencia = () => productos.filter(VER.diferencias);
  const textoDiferencia = (p) => {
    const d = diferencia(p);
    return d === null ? '' : d === 0 ? '<span class="etiqueta ok">Coincide</span>' : `<span class="etiqueta ${d < 0 ? 'agotado' : 'bajo'}">${d < 0 ? 'Faltan ' + -d : 'Sobran ' + d}</span>`;
  };
  const resumen = () => {
    const n = Object.keys(conteo).length, d = conDiferencia().length;
    $('#barra-conteo').hidden = !n;
    $('#conteo-cuantos').textContent = `${n} de ${productos.length} contados`;
    $('#conteo-diferencias').textContent = d ? `${d} con diferencia` : 'Todo coincide';
  };
  const dibujar = () => {
    $$('[data-conteo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.conteo === estado.ver)));
    const texto = normalizar(estado.texto);
    const lista = productos.filter((p) => VER[estado.ver](p) && (!estado.marca || p.marca === estado.marca)
      && (!texto || normalizar(`${p.nombre} ${p.codigo} ${p.codigoRevista || ''} ${p.marca}`).includes(texto)));
    const visibles = lista.slice(0, estado.cuantos);
    $('#lista-conteo').innerHTML = lista.length ? `<ul class="conteo tarjeta">${visibles.map((p) => `<li data-id="${p.id}">
        <img class="miniatura" src="${fotoProducto(p)}" alt="" loading="lazy">
        <div><strong>${esc(p.nombre)}</strong><span>${esc(p.codigo)} · ${esc(p.marca)} · sistema: ${p.existencias}</span><span class="resultado">${textoDiferencia(p)}</span></div>
        <input type="number" min="0" inputmode="numeric" value="${conteo[p.id]?.c ?? ''}" placeholder="—" aria-label="Cuántos hay de ${esc(p.nombre)}"></li>`).join('')}</ul>${botonVerMas(visibles.length, lista.length)}`
      : `<div class="tarjeta vacio">${estado.ver === 'diferencias' ? 'No hay diferencias hasta ahora.' : estado.ver === 'faltan' && !texto && !estado.marca ? 'Ya contaste todo.' : 'No hay productos con ese filtro.'}</div>`;
    $('#lista-conteo [data-ver-mas]')?.addEventListener('click', () => { estado.cuantos += POR_PARTE; dibujar(); });
    resumen();
  };
  const cambiar = (cambios) => { Object.assign(estado, cambios, { cuantos: POR_PARTE }); dibujar(); };
  $('#lista-conteo').addEventListener('input', (e) => {
    const fila = e.target.closest('li');
    const p = productos.find((x) => x.id === Number(fila.dataset.id));
    const n = Number(e.target.value);
    if (e.target.value === '' || !Number.isInteger(n) || n < 0) delete conteo[p.id];
    else conteo[p.id] = { c: n, s: p.existencias };
    guardarConteo(conteo);
    fila.querySelector('.resultado').innerHTML = textoDiferencia(p);
    resumen();
  });
  // Enter pasa al siguiente, para contar sin soltar el teclado.
  $('#lista-conteo').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.closest('li').nextElementSibling?.querySelector('input').select(); }
  });
  let espera;
  $('#buscar-conteo').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => $('#buscar-conteo') && cambiar({ texto: $('#buscar-conteo').value }), 200); });
  $('#marca-conteo').addEventListener('change', (e) => cambiar({ marca: e.target.value }));
  $$('[data-conteo]').forEach((b) => b.addEventListener('click', () => cambiar({ ver: b.dataset.conteo })));
  const vaciar = () => { Object.keys(conteo).forEach((id) => delete conteo[id]); guardarConteo(conteo); };
  $('#borrar-conteo').addEventListener('click', () => {
    if (!confirm('¿Borrar lo que llevas contado? El inventario no cambia.')) return;
    vaciar();
    dibujar();
  });
  $('#revisar-conteo').addEventListener('click', () => {
    const lista = conDiferencia();
    const suma = (signo) => lista.filter((p) => diferencia(p) * signo > 0).reduce((s, p) => ({ u: s.u + diferencia(p) * signo, v: s.v + diferencia(p) * signo * p.costo }), { u: 0, v: 0 });
    const faltan = suma(-1), sobran = suma(1);
    const sinContar = productos.filter(VER.faltan).length;
    const m = abrirModal('Revisar el conteo', lista.length ? `
      <p>${[faltan.u && `Faltan <strong>${plural(faltan.u, 'unidad', 'unidades')}</strong> (${cop(faltan.v)} al costo)`, sobran.u && `sobran <strong>${plural(sobran.u, 'unidad', 'unidades')}</strong> (${cop(sobran.v)})`].filter(Boolean).join(' y ').replace(/^s/, 'S')}.</p>
      <div class="tabla-contenedor"><table><thead><tr><th>Producto</th><th class="num">Sistema</th><th class="num">Contaste</th><th class="num">Diferencia</th></tr></thead>
        <tbody>${lista.map((p) => `<tr><td>${esc(p.nombre)} <span class="suave">· ${esc(p.codigo)}</span></td><td class="num">${p.existencias}</td><td class="num">${conteo[p.id].c}</td><td class="num"><strong class="${diferencia(p) < 0 ? 'texto-perdida' : ''}">${diferencia(p) > 0 ? '+' : '−'}${Math.abs(diferencia(p))}</strong></td></tr>`).join('')}</tbody></table></div>
      <label style="margin-top:12px">Nota (opcional) <input id="nota-conteo" maxlength="150" placeholder="Ej. conteo de fin de mes"></label>
      ${sinContar ? `<p class="suave">${plural(sinContar, 'producto sin contar queda', 'productos sin contar quedan')} como están.</p>` : ''}
      <div class="modal-pie"><button data-cerrar>Seguir contando</button><button class="primario" id="corregir-conteo">Corregir inventario</button></div>`
      : `<p>Lo que contaste <strong>coincide</strong> con el sistema. No hay nada que corregir.</p>${sinContar ? `<p class="suave">Te faltan ${plural(sinContar, 'producto', 'productos')} por contar.</p>` : ''}
      <div class="modal-pie"><button data-cerrar>Seguir contando</button><button class="primario" id="terminar-conteo">Terminar conteo</button></div>`, { grande: lista.length > 0 });
    $('#terminar-conteo', m)?.addEventListener('click', () => { vaciar(); cerrarModal(); dibujar(); avisar('Conteo terminado: todo coincide'); });
    $('#corregir-conteo', m)?.addEventListener('click', () => intentar(async () => {
      try {
        const r = await api('/api/inventario/conteo', { metodo: 'POST', datos: { nota: $('#nota-conteo', m).value.trim() || null,
          items: lista.map((p) => ({ productoId: p.id, contado: conteo[p.id].c, sistema: conteo[p.id].s })) } });
        vaciar();
        avisar(`Conteo ${r.numero}: ${plural(r.corregidos, 'producto corregido', 'productos corregidos')}`);
      } finally {
        cerrarModal();
        await conteoFisico(); // con las existencias nuevas; si algo cambio, pide contarlo otra vez
      }
    }));
  });
  dibujar();
}

const TIPOS_MOV = { COMPRA: 'Compra', VENTA: 'Venta', AJUSTE_ENTRADA: 'Ajuste +', AJUSTE_SALIDA: 'Ajuste −', ANULACION_VENTA: 'Anulación venta', ANULACION_COMPRA: 'Anulación compra' };

/** Producto elegido la ultima vez en Trazabilidad (para volver a la pestana sin elegirlo de nuevo). */
let trazaProductoId = null;

/** Trazabilidad (kardex) de un producto: cada entrada y salida con su documento y el saldo que quedo. */
async function trazabilidad(productoId = trazaProductoId) {
  const todos = (await api('/api/productos')).filter((p) => !p.combo && !porActivar(p));
  const etiqueta = (p) => `${p.codigo} · ${p.nombre}${p.activo ? '' : ' (desactivado)'}`;
  const filtro = { desde: '', hasta: '' };
  $('#contenido-inventario').innerHTML = `
    <div class="barra">
      <label style="flex:1 1 320px;max-width:480px">Producto (escribe nombre o código)
        <input id="traza-producto" list="traza-lista" placeholder="Ej. P-0001 o labial" autocomplete="off">
        <datalist id="traza-lista">${todos.map((p) => `<option value="${esc(etiqueta(p))}"></option>`).join('')}</datalist></label>
      <label>Desde <input type="date" id="traza-desde"></label>
      <label>Hasta <input type="date" id="traza-hasta"></label>
      <div class="chips" role="group" aria-label="Periodo">
        <button type="button" class="chip" data-periodo="todo" aria-pressed="true">Toda la historia</button>
        <button type="button" class="chip" data-periodo="mes" aria-pressed="false">Este mes</button>
        <button type="button" class="chip" data-periodo="90" aria-pressed="false">Últimos 90 días</button>
      </div>
      <button type="button" id="traza-excel" disabled>Excel</button>
    </div>
    <section id="traza-resultado"><p class="suave">Elige un producto para ver todas sus entradas y salidas.</p></section>`;

  const entrada = $('#traza-producto');
  let actual = todos.find((p) => p.id === productoId) || null;
  if (actual) entrada.value = etiqueta(actual);
  const params = () => new URLSearchParams(Object.entries(filtro).filter(([, v]) => v)).toString();

  const cargar = () => intentar(async () => {
    $('#traza-excel').disabled = !actual;
    if (!actual) return;
    trazaProductoId = actual.id;
    const k = await api(`/api/inventario/${actual.id}/kardex?${params()}`);
    const descuadre = !filtro.hasta && k.saldoFinal !== k.existenciasActuales;
    $('#traza-resultado').innerHTML = `
      <div class="indicadores">
        <div class="indicador"><span class="titulo">Saldo inicial</span><span class="valor">${k.saldoInicial}</span><span class="detalle">${filtro.desde ? 'unidades al ' + fecha(filtro.desde + 'T00:00') : 'desde el inicio'}</span></div>
        <div class="indicador rosa"><span class="titulo">Entradas</span><span class="valor">+${k.entradas}</span><span class="detalle">compras, ajustes y devoluciones</span></div>
        <div class="indicador amarillo"><span class="titulo">Salidas</span><span class="valor">−${k.salidas}</span><span class="detalle">ventas, ajustes y anulaciones</span></div>
        <div class="indicador"><span class="titulo">Saldo final</span><span class="valor">${k.saldoFinal}</span><span class="detalle">${filtro.hasta ? 'unidades al ' + fecha(filtro.hasta + 'T00:00') : 'existencias hoy: ' + k.existenciasActuales}</span></div>
      </div>
      ${descuadre ? `<div class="aviso-caja" style="margin-top:12px">Ojo: la suma de movimientos (${k.saldoFinal}) no coincide con las existencias de los lotes (${k.existenciasActuales}). Puede venir de datos cargados antes de que existiera el historial.</div>` : ''}
      <div class="tabla-contenedor" style="margin-top:16px"><table>
        <thead><tr><th>Fecha</th><th>Movimiento</th><th>Documento</th><th>Proveedor / cliente</th><th class="num">Valor unit.</th><th class="num">Entrada</th><th class="num">Salida</th><th class="num">Saldo</th><th>Motivo</th></tr></thead>
        <tbody>
          ${filtro.desde ? `<tr class="inactivo"><td colspan="7">Saldo al empezar el periodo</td><td class="num"><strong>${k.saldoInicial}</strong></td><td></td></tr>` : ''}
          ${k.filas.map((f) => `<tr>
            <td>${fechaCorta(f.fecha)} ${new Date(f.fecha).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}</td>
            <td>${TIPOS_MOV[f.tipo] || f.tipo}</td>
            <td>${f.documentoId ? `<button type="button" class="pequeno" data-doc="${f.documento}" data-id="${f.documentoId}">${esc(f.referencia)}</button>` : esc(f.referencia || '—')}</td>
            <td>${esc(f.tercero || '')}</td>
            <td class="num">${f.valorUnitario != null ? cop(f.valorUnitario) : ''}</td>
            <td class="num">${f.entrada ? `<span class="etiqueta ok">+${f.entrada}</span>` : ''}</td>
            <td class="num">${f.salida ? `<span class="etiqueta neutra">−${f.salida}</span>` : ''}</td>
            <td class="num"><strong>${f.saldo}</strong></td>
            <td>${esc(f.motivo || '')}</td></tr>`).join('') || '<tr><td colspan="9" class="vacio">Sin movimientos en este periodo</td></tr>'}
        </tbody></table></div>
      <p class="suave" style="font-size:13px">Del más antiguo al más reciente. Pulsa el número de la compra o venta para verla.</p>`;
    $$('#traza-resultado [data-doc]').forEach((b) => b.addEventListener('click', () =>
      b.dataset.doc === 'COMPRA' ? intentar(() => verCompra(b.dataset.id, cargar)) : intentar(() => verVenta(b.dataset.id, cargar))));
  });

  entrada.addEventListener('change', () => {
    const texto = entrada.value.trim().toLowerCase();
    actual = todos.find((p) => etiqueta(p).toLowerCase() === texto)
      || todos.find((p) => p.codigo.toLowerCase() === texto)
      || (texto ? todos.filter((p) => etiqueta(p).toLowerCase().includes(texto)).at(0) : null) || null;
    if (actual) entrada.value = etiqueta(actual);
    else if (texto) $('#traza-resultado').innerHTML = '<p class="suave">No encontré ese producto. Escribe parte del nombre o el código y elígelo de la lista.</p>';
    cargar();
  });
  const marcarPeriodo = (cual) => $$('[data-periodo]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.periodo === cual)));
  $$('[data-periodo]').forEach((c) => c.addEventListener('click', () => {
    const hoy = hoyISO();
    if (c.dataset.periodo === 'todo') { filtro.desde = ''; filtro.hasta = ''; }
    if (c.dataset.periodo === 'mes') { filtro.desde = hoy.slice(0, 8) + '01'; filtro.hasta = hoy; }
    if (c.dataset.periodo === '90') { filtro.desde = new Date(Date.now() - 89 * 86400000).toLocaleDateString('en-CA'); filtro.hasta = hoy; }
    $('#traza-desde').value = filtro.desde;
    $('#traza-hasta').value = filtro.hasta;
    marcarPeriodo(c.dataset.periodo);
    cargar();
  }));
  ['desde', 'hasta'].forEach((campo) => $('#traza-' + campo).addEventListener('change', (e) => {
    filtro[campo] = e.target.value;
    marcarPeriodo('');
    cargar();
  }));
  $('#traza-excel').addEventListener('click', () => actual && descargarArchivo(`/api/inventario/${actual.id}/kardex/excel?${params()}`,
    `trazabilidad-${actual.codigo}.xlsx`));
  if (actual) cargar(); else entrada.focus();
}

async function movimientos() {
  const lista = await api('/api/inventario/movimientos');
  $('#contenido-inventario').innerHTML = `<p class="suave" style="margin:0">Últimos 200 movimientos.</p><div class="tabla-contenedor"><table>
    <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th class="num">Cantidad</th><th>Documento</th><th>Motivo</th></tr></thead>
    <tbody>${lista.map((m) => `<tr><td>${fechaHora(m.fecha)}</td><td>${esc(m.productoNombre)}</td><td>${TIPOS_MOV[m.tipo]}</td>
      <td class="num"><span class="etiqueta ${m.cantidad > 0 ? 'ok' : 'neutra'}">${m.cantidad > 0 ? '+' : ''}${m.cantidad}</span></td>
      <td>${esc(m.referencia || '')}</td><td>${esc(m.motivo || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="vacio">Sin movimientos</td></tr>'}</tbody></table></div>`;
}

// =====================================================================
// ENTRADA DE MERCANCIA (compras)
// =====================================================================

function etiquetaVencimiento(fechaIso, saldo) {
  const hoy = hoyISO();
  const tres = new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-CA');
  const texto = fecha(fechaIso + 'T00:00');
  if (!saldo) return texto;
  if (fechaIso < hoy) return `<span class="etiqueta peligro">Vencida ${texto}</span>`;
  if (fechaIso <= tres) return `<span class="etiqueta bajo">${texto}</span>`;
  return texto;
}

function estadoCompra(c) {
  if (c.anulada) return '<span class="etiqueta neutra">Anulada</span>';
  if (!c.saldo) return '<span class="etiqueta ok">Pagada</span>';
  if (c.fechaVencimiento && c.fechaVencimiento < hoyISO()) return '<span class="etiqueta peligro">Vencido</span>';
  return '<span class="etiqueta bajo">Saldo pendiente</span>';
}

/** Compra anulada con "Corregir": su contenido llena el formulario al abrir la vista. */
let compraParaCorregir = null;
/** Pedido en camino que se abrio con "Recibir": se anota cuanto llego de cada producto. */
let transitoParaRecibir = null;
/** Pedido en camino que se abrio con "Cambiar pedido". */
let transitoParaCambiar = null;

/** Etiqueta del pedido en transito segun su fecha estimada de llegada. */
function estadoTransito(t) {
  if (t.fechaEstimada && t.fechaEstimada < hoyISO()) return '<span class="etiqueta peligro">Retrasado</span>';
  if (t.fechaEstimada === hoyISO()) return '<span class="etiqueta ok">Llega hoy</span>';
  return '<span class="etiqueta bajo">En camino</span>';
}

/** Pestana de Compras que se ve; se recuerda mientras la pagina este abierta. */
let pestanaCompras = 'por-pedir';
/** Lo marcado en «Por pedir»: id del producto -> cantidad. Se conserva al cambiar de pantalla. */
const paraPedir = new Map();
/** Productos escogidos en «Por pedir» que llenan el formulario de compra. */
let pedidoPorArmar = null;
const plural = (n, uno, varios) => `${n.toLocaleString('es-CO')} ${n === 1 ? uno : varios}`;
/** Unidades que vienen en los pedidos en camino, por producto. */
const unidadesEnCamino = (transitos) => transitos.reduce((m, t) => {
  t.items.forEach((i) => m.set(i.productoId, (m.get(i.productoId) || 0) + i.cantidad));
  return m;
}, new Map());

/** Compras: lo que hay que pedir, lo que viene en camino y lo que ya se recibio. */
async function compras() {
  const pedida = tomarFiltro();
  const soloPorPagar = pedida === 'por-pagar';
  if (pedida) pestanaCompras = soloPorPagar ? 'recibidas' : pedida;
  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Compras</h1><p class="sub">Lo que hay que pedir, lo que viene en camino y lo que ya llegó</p></div>
      <div class="acciones"><a class="boton primario" href="#nueva-compra">${icono('mas', 18)}Registrar compra</a></div>
    </header>
    <div class="pestanas" role="tablist">${[['por-pedir', 'Por pedir'], ['en-camino', 'En camino'], ['recibidas', 'Recibidas']]
      .map(([v, t]) => `<button type="button" role="tab" data-compras="${v}">${t} <span class="cuenta"></span></button>`).join('')}</div>
    <div id="contenido-compras" class="pila"></div>`;
  const generacion = generacionVista;
  const mostrar = (porPagar = false) => intentar(async () => {
    const actual = pestanaCompras;
    $$('[data-compras]').forEach((b) => { b.classList.toggle('activo', b.dataset.compras === actual); b.setAttribute('aria-selected', String(b.dataset.compras === actual)); });
    $('#contenido-compras').innerHTML = '<p class="suave">Cargando…</p>';
    const transitos = await api('/api/compras/transito');
    const vigente = () => generacion === generacionVista && actual === pestanaCompras;
    if (!vigente()) return;
    $('[data-compras="en-camino"] .cuenta').textContent = transitos.length || '';
    if (actual === 'por-pedir') await comprasPorPedir(transitos, vigente);
    else if (actual === 'en-camino') comprasEnCamino(transitos, mostrar);
    else await comprasRecibidas(porPagar, vigente);
  });
  $$('[data-compras]').forEach((b) => b.addEventListener('click', () => { pestanaCompras = b.dataset.compras; mostrar(); }));
  await mostrar(soloPorPagar);
}

const DIAS_DE_VENTAS = 60;
const VENDE_BIEN = 2; // unidades vendidas en esos dias para entrar en «Más vendidos»

/** Agotados y con stock bajo, por marca, descontando lo que ya viene. */
async function comprasPorPedir(transitos, vigente) {
  const desde = new Date();
  desde.setDate(desde.getDate() - DIAS_DE_VENTAS + 1);
  const [todos, reporte] = await Promise.all([api('/api/productos?soloActivos=true'),
    api('/api/reportes?' + paramsReporte({ desde: isoLocal(desde), hasta: hoyISO(), agrupar: 'MES' }))]);
  if (!vigente()) return;
  const vendidas = new Map();
  const sumar = (id, n) => vendidas.set(id, (vendidas.get(id) || 0) + n);
  for (const v of reporte.productos) {
    const p = todos.find((x) => x.id === v.id);
    if (p?.combo) p.componentes.forEach((c) => sumar(c.productoId, c.cantidad * v.unidades)); // un set gasta sus productos
    else sumar(v.id, v.unidades);
  }
  const camino = unidadesEnCamino(transitos);
  // Alcanza para lo que se vende en un mes, o al menos hasta pasar el stock minimo.
  const filas = todos.filter((p) => !p.combo).map((p) => {
    const vende = vendidas.get(p.id) || 0;
    const viene = camino.get(p.id) || 0;
    const meta = Math.max(Math.ceil(vende / 2), p.stockMinimo + 1);
    return { p, vende, viene, falta: meta - p.disponible - viene, corto: p.disponible <= 0 || p.stockBajo };
  });
  const porPedir = filas.filter((f) => (f.corto && f.falta > 0) || paraPedir.has(f.p.id));
  const yaVienen = filas.filter((f) => f.corto && f.falta <= 0 && f.viene && !paraPedir.has(f.p.id)).length;
  const seVenden = porPedir.filter((f) => f.vende >= VENDE_BIEN || paraPedir.has(f.p.id)).length;
  for (const id of [...paraPedir.keys()]) if (!filas.some((f) => f.p.id === id)) paraPedir.delete(id); // desactivado o convertido en set
  let filtro = seVenden ? 'venden' : 'todos';
  let texto = '';
  $('[data-compras="por-pedir"] .cuenta').textContent = '';

  const chip = (v, t, n) => `<button type="button" class="chip" data-pedir-ver="${v}">${t} <span>${n}</span></button>`;
  $('#contenido-compras').innerHTML = `
    <div class="barra" style="align-items:center">
      <div class="buscador">${icono('buscar')}<input type="search" id="buscar-pedir" placeholder="Nombre, código o marca" aria-label="Buscar por nombre, código o marca"></div>
      <div class="chips" role="group" aria-label="Qué productos ver">${chip('venden', 'Más vendidos', seVenden)}${chip('todos', 'Todos', porPedir.length)}${chip('marcados', 'Escogidos', paraPedir.size)}</div>
    </div>
    <p class="suave" style="margin:0" id="nota-pedir"></p>
    <div id="lista-pedir" class="pila"></div>
    <div class="barra-pedido" id="barra-pedido" hidden><div><strong id="pedido-cuantos"></strong><span id="pedido-valor"></span></div>
      <button type="button" class="enlace-boton" id="vaciar-pedido">Quitar todo</button><button type="button" class="primario" id="armar-pedido">Armar pedido</button></div>`;

  const resumen = () => {
    const elegidas = filas.filter((f) => paraPedir.has(f.p.id));
    const unidades = elegidas.reduce((s, f) => s + paraPedir.get(f.p.id), 0);
    const sinCosto = elegidas.filter((f) => !f.p.costo).length;
    $('#barra-pedido').hidden = !elegidas.length;
    $('#pedido-cuantos').textContent = `${plural(elegidas.length, 'producto', 'productos')} · ${plural(unidades, 'unidad', 'unidades')}`;
    $('#pedido-valor').textContent = `Aprox. ${cop(elegidas.reduce((s, f) => s + paraPedir.get(f.p.id) * f.p.costo, 0))}${sinCosto ? ` · ${sinCosto} sin costo` : ''}`;
    $('[data-pedir-ver="marcados"] span').textContent = elegidas.length;
    $$('[data-todos-marca]').forEach((b) => {
      const casillas = $$('[data-pedir]', b.closest('section'));
      b.textContent = casillas.every((c) => c.checked) ? 'Quitar todos' : 'Escoger todos';
    });
  };
  const fila = ({ p, vende, viene, falta }) => `<li><label class="elegir"><input type="checkbox" data-pedir="${p.id}" ${paraPedir.has(p.id) ? 'checked' : ''}>
      <img class="miniatura" src="${fotoProducto(p)}" alt="" loading="lazy"><span class="texto"><strong>${esc(p.nombre)}</strong>
      <small>${esc(p.codigo)}${p.codigoRevista ? ` · revista ${esc(p.codigoRevista)}` : ''} · ${p.costo ? cop(p.costo) : '<span class="texto-aviso">sin costo</span>'}</small>
      <small>${vende ? `Vendiste ${vende} en ${DIAS_DE_VENTAS} días` : `Sin ventas en ${DIAS_DE_VENTAS} días`}${viene ? ` · <strong>vienen ${viene}</strong>` : ''}</small></span></label>
      <span class="estado">${p.existencias === 0 ? '<span class="etiqueta agotado">Agotado</span>' : p.disponible <= 0 ? '<span class="etiqueta bajo">Reservado</span>' : `<span class="etiqueta ${p.stockBajo ? 'bajo' : 'neutra'}">Quedan ${p.disponible}</span>`}</span>
      <input type="number" min="1" step="1" inputmode="numeric" data-cantidad="${p.id}" value="${paraPedir.get(p.id) ?? Math.max(1, falta)}" aria-label="Cantidad a pedir de ${esc(p.nombre)}"></li>`;
  const dibujar = () => {
    $$('[data-pedir-ver]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pedirVer === filtro)));
    const palabras = normalizar(texto).trim().split(/\s+/);
    const lista = porPedir.filter((f) => (filtro === 'todos' || paraPedir.has(f.p.id) || (filtro === 'venden' && f.vende >= VENDE_BIEN))
      && palabras.every((x) => normalizar(`${f.p.nombre} ${f.p.codigo} ${f.p.codigoRevista || ''} ${f.p.marca}`).includes(x)))
      .sort((a, b) => b.vende - a.vende || a.p.nombre.localeCompare(b.p.nombre, 'es'));
    const marcas = new Map();
    for (const f of lista) {
      const clave = normalizar(f.p.marca).trim();
      if (!marcas.has(clave)) marcas.set(clave, { nombre: f.p.marca || 'Sin marca', filas: [] });
      marcas.get(clave).filas.push(f);
    }
    $('#nota-pedir').textContent = `Agotados y con stock bajo. La cantidad sugerida alcanza para un mes de ventas o para pasar el stock mínimo; puedes cambiarla.${yaVienen ? ` ${plural(yaVienen, 'producto más ya viene', 'productos más ya vienen')} en camino.` : ''}`;
    $('#lista-pedir').innerHTML = [...marcas.values()].sort((a, b) => b.filas.length - a.filas.length).map((m) => `<section class="tarjeta">
        <div class="titulo-tarjeta"><h2>${esc(m.nombre)} <span class="suave" style="font:500 15px var(--fuente)">${m.filas.length}</span></h2><button type="button" class="enlace-boton" data-todos-marca>Escoger todos</button></div>
        <ul class="por-pedir">${m.filas.map(fila).join('')}</ul></section>`).join('')
      || `<div class="tarjeta vacio">${porPedir.length ? 'No hay productos con ese filtro.' : 'No hay nada por pedir: ningún producto está agotado ni con stock bajo.'}</div>`;
    resumen();
  };
  const cantidadDe = (id) => Math.max(1, Math.floor(Number($(`[data-cantidad="${id}"]`).value) || 1));
  const marcar = (casilla) => {
    const id = Number(casilla.dataset.pedir);
    if (casilla.checked) paraPedir.set(id, cantidadDe(id)); else paraPedir.delete(id);
  };
  const caja = $('#lista-pedir');
  caja.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.pedir) marcar(t);
    if (t.dataset.cantidad) { // cambiar la cantidad tambien lo escoge
      t.value = cantidadDe(t.dataset.cantidad);
      const casilla = $(`[data-pedir="${t.dataset.cantidad}"]`);
      casilla.checked = true;
      marcar(casilla);
    }
    resumen();
  });
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-todos-marca]');
    if (!b) return;
    const casillas = $$('[data-pedir]', b.closest('section'));
    const poner = !casillas.every((c) => c.checked);
    casillas.forEach((c) => { c.checked = poner; marcar(c); });
    resumen();
  });
  $$('[data-pedir-ver]').forEach((b) => b.addEventListener('click', () => { filtro = b.dataset.pedirVer; dibujar(); }));
  let espera;
  $('#buscar-pedir').addEventListener('input', (e) => { clearTimeout(espera); espera = setTimeout(() => { texto = e.target.value; if (vigente()) dibujar(); }, 200); });
  $('#vaciar-pedido').addEventListener('click', () => { paraPedir.clear(); dibujar(); });
  $('#armar-pedido').addEventListener('click', () => {
    const elegidas = filas.filter((f) => paraPedir.has(f.p.id));
    const marcas = new Set(elegidas.map((f) => normalizar(f.p.marca).trim()));
    pedidoPorArmar = { proveedor: marcas.size === 1 ? elegidas[0].p.marca : '',
      items: elegidas.map((f) => ({ productoId: f.p.id, cantidad: paraPedir.get(f.p.id), costoUnitario: f.p.costo || '' })) };
    location.hash = '#nueva-compra';
  });
  dibujar();
}

/** Pedidos que todavia no llegan: ver, recibir o eliminar. */
function comprasEnCamino(lista, recargar) {
  const diasTarde = (t) => t.fechaEstimada && t.fechaEstimada < hoyISO() ? diasEntre(t.fechaEstimada, hoyISO()) - 1 : 0;
  $('#contenido-compras').innerHTML = lista.length ? `
    <section class="indicadores" aria-label="Resumen de lo que viene">
      <div class="indicador rosa"><span class="titulo">En camino</span><span class="valor">${cop(lista.reduce((s, t) => s + t.total, 0))}</span><span class="detalle">${plural(lista.length, 'pedido', 'pedidos')}</span></div>
      <div class="indicador"><span class="titulo">Unidades</span><span class="valor">${lista.reduce((s, t) => s + t.unidades, 0).toLocaleString('es-CO')}</span></div>
      <div class="indicador"><span class="titulo">Retrasados</span><span class="valor">${lista.filter(diasTarde).length}</span></div>
    </section>
    <div class="tabla-contenedor compacta"><table>
      <thead><tr><th>Pedido</th><th>Llegada estimada</th><th class="num">Unidades</th><th class="num">Valor</th><th class="num">Estado</th></tr></thead>
      <tbody>${lista.map((t) => `<tr class="seleccionable" data-id="${t.id}" tabindex="0">
        <td><strong>${t.numero}${t.proveedor ? ' · ' + esc(t.proveedor) : ''}</strong><br><span class="suave">${plural(t.items.length, 'producto', 'productos')}${t.nota ? ' · ' + esc(t.nota) : ''}</span>
          <span class="solo-movil suave">${t.fechaEstimada ? 'Llega el ' + fecha(t.fechaEstimada + 'T00:00') : 'Sin fecha de llegada'}</span></td>
        <td class="oculta">${t.fechaEstimada ? fecha(t.fechaEstimada + 'T00:00') : '<span class="suave">Sin fecha</span>'}${diasTarde(t) ? `<br><span class="texto-perdida">hace ${plural(diasTarde(t), 'día', 'días')}</span>` : ''}</td>
        <td class="num oculta">${t.unidades}</td><td class="num"><strong>${cop(t.total)}</strong></td><td class="num">${estadoTransito(t)}</td></tr>`).join('')}</tbody></table></div>
    <p class="suave" style="margin:0">Lo que viene en camino no cuenta en el inventario ni como deuda. Al recibirlo se registra como compra.</p>`
    : `<section class="tarjeta"><div class="sin-datos"><span class="redondo">${icono('camion')}</span><h3>No hay pedidos en camino</h3>
      <p class="suave">Cuando le pidas algo a un proveedor, guárdalo aquí para saber qué viene y cuándo llega.</p><a class="boton tenue" href="#nueva-compra">Guardar un pedido</a></div></section>`;
  $$('#contenido-compras tr[data-id]').forEach((f) => {
    const abrir = () => verTransito(lista.find((t) => t.id === Number(f.dataset.id)), recargar);
    f.addEventListener('click', abrir);
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(); });
  });
}

function verTransito(t, recargar) {
  const m = abrirModal('Pedido en camino ' + t.numero, `
    <p>${t.proveedor ? esc(t.proveedor) + ' · ' : ''}pedido el ${fecha(t.fechaPedido + 'T00:00')}${t.fechaEstimada ? ' · llegada estimada ' + fecha(t.fechaEstimada + 'T00:00') : ''} ${estadoTransito(t)}</p>
    ${t.nota ? `<p class="suave">${esc(t.nota)}</p>` : ''}
    <div class="tabla-contenedor"><table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Costo</th><th class="num">Subtotal</th></tr></thead>
    <tbody>${t.items.map((i) => `<tr><td>${esc(i.productoNombre)} <span class="suave">· ${esc(i.productoCodigo)}</span>${i.productoActivo ? '' : ' <span class="etiqueta neutra">Inactivo</span>'}${i.descripcion ? `<br><span class="suave">${esc(i.descripcion)}</span>` : ''}</td>
      <td class="num">${i.cantidad}</td><td class="num">${cop(i.costoUnitario)}</td><td class="num">${cop(i.subtotal)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th>Total</th><th class="num">${t.unidades}</th><th></th><th class="num">${cop(t.total)}</th></tr></tfoot></table></div>
    <p class="suave">Todavía no está en el inventario ni cuenta como deuda con el proveedor.</p>
    <div class="modal-pie"><button class="peligro" id="eliminar-transito">Eliminar pedido</button>
      <button id="cambiar-transito">Cambiar pedido</button>
      <button class="primario" id="recibir-transito">Recibir mercancía</button></div>`, { grande: true });
  $('#cambiar-transito', m).addEventListener('click', () => {
    transitoParaCambiar = t;
    location.hash = '#nueva-compra';
  });
  $('#recibir-transito', m).addEventListener('click', () => {
    transitoParaRecibir = t;
    location.hash = '#nueva-compra';
  });
  $('#eliminar-transito', m).addEventListener('click', () => {
    if (!confirm(`¿Eliminar el pedido ${t.numero}? Úsalo si se canceló. No afecta el inventario.`)) return;
    intentar(async () => {
      await api('/api/compras/transito/' + t.id, { metodo: 'DELETE' });
      cerrarModal();
      avisar(`Pedido ${t.numero} eliminado`);
      recargar();
    });
  });
}

/** Historial de compras y lo que se debe a los proveedores. */
async function comprasRecibidas(porPagar, vigente) {
  let soloDeuda = porPagar;
  let texto = '';
  let cuantas = POR_PARTE;
  let todas = [];
  const vencida = (c) => c.saldo > 0 && c.fechaVencimiento && c.fechaVencimiento < hoyISO();
  const suma = (lista) => lista.reduce((s, c) => s + c.saldo, 0);
  const cargar = () => intentar(async () => {
    todas = await api('/api/compras?pendientes=false');
    if (vigente()) dibujar();
  });
  $('#contenido-compras').innerHTML = `
    <section class="indicadores" id="resumen-compras" aria-label="Resumen de compras"></section>
    <div class="barra" style="align-items:center">
      <div class="buscador">${icono('buscar')}<input type="search" id="buscar-recibidas" placeholder="Número, proveedor o producto" aria-label="Buscar por número, proveedor o producto"></div>
      <div class="chips" role="group" aria-label="Qué compras ver"><button type="button" class="chip" data-por-pagar="">Todas <span></span></button><button type="button" class="chip" data-por-pagar="1">Por pagar <span></span></button></div>
    </div>
    <div id="lista-recibidas"></div>`;
  const dibujar = () => {
    const activas = todas.filter((c) => !c.anulada);
    const conDeuda = activas.filter((c) => c.saldo > 0);
    const delMes = activas.filter((c) => c.fecha.startsWith(hoyISO().slice(0, 7)));
    $('#resumen-compras').innerHTML = `
      <div class="indicador rosa"><span class="titulo">Debes a proveedores</span><span class="valor">${cop(suma(conDeuda))}</span><span class="detalle">${conDeuda.length ? plural(conDeuda.length, 'compra', 'compras') : 'Estás al día'}</span></div>
      <div class="indicador"><span class="titulo">Vencido</span><span class="valor ${conDeuda.some(vencida) ? 'texto-perdida' : ''}">${cop(suma(conDeuda.filter(vencida)))}</span></div>
      <div class="indicador"><span class="titulo">Comprado este mes</span><span class="valor">${cop(delMes.reduce((s, c) => s + c.total, 0))}</span><span class="detalle">${plural(delMes.length, 'compra', 'compras')}</span></div>`;
    $$('[data-por-pagar]').forEach((b) => { b.setAttribute('aria-pressed', String(!!b.dataset.porPagar === soloDeuda)); b.lastElementChild.textContent = b.dataset.porPagar ? conDeuda.length : todas.length; });
    const palabras = normalizar(texto).trim().split(/\s+/);
    const lista = (soloDeuda ? conDeuda : todas).filter((c) => { const t = normalizar(`${c.numero} ${c.proveedor || ''} ${c.items.map((i) => i.productoNombre).join(' ')}`); return palabras.every((x) => t.includes(x)); });
    // Por pagar: primero lo que vence antes. Todas: lo mas reciente.
    if (soloDeuda) lista.sort((a, b) => (a.fechaVencimiento || '9').localeCompare(b.fechaVencimiento || '9'));
    const visibles = lista.slice(0, cuantas);
    $('#lista-recibidas').innerHTML = lista.length ? `<div class="tabla-contenedor compacta"><table>
      <thead><tr><th>Compra</th><th>Fecha</th><th class="num">Total</th><th class="num">Debes</th><th>Vence</th><th class="num">Estado</th></tr></thead>
      <tbody>${visibles.map((c) => `<tr class="seleccionable ${c.anulada ? 'inactivo' : ''}" data-id="${c.id}" tabindex="0">
        <td><strong>${c.numero}${c.proveedor ? ' · ' + esc(c.proveedor) : ''}</strong><br><span class="suave">${plural(c.items.reduce((s, i) => s + i.cantidad, 0), 'unidad', 'unidades')}</span>
          <span class="solo-movil suave">${fecha(c.fecha + 'T00:00')}${c.saldo ? ` · debes ${cop(c.saldo)}` : ''}</span></td>
        <td class="oculta">${fecha(c.fecha + 'T00:00')}</td><td class="num"><strong>${cop(c.total)}</strong></td><td class="num oculta">${c.saldo ? cop(c.saldo) : '—'}</td>
        <td class="oculta">${c.saldo && c.fechaVencimiento ? fecha(c.fechaVencimiento + 'T00:00') : '—'}</td><td class="num">${estadoCompra(c)}</td></tr>`).join('')}</tbody></table></div>${botonVerMas(visibles.length, lista.length)}`
      : `<div class="tarjeta vacio">${soloDeuda && !texto ? 'No le debes nada a los proveedores.' : 'No hay compras para mostrar.'}</div>`;
    $('#lista-recibidas [data-ver-mas]')?.addEventListener('click', () => { cuantas += POR_PARTE; dibujar(); });
    $$('#lista-recibidas tr[data-id]').forEach((f) => {
      const abrir = () => intentar(() => verCompra(f.dataset.id, cargar));
      f.addEventListener('click', abrir);
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(); });
    });
  };
  let espera;
  $('#buscar-recibidas').addEventListener('input', (e) => { clearTimeout(espera); espera = setTimeout(() => { texto = e.target.value; cuantas = POR_PARTE; if (vigente()) dibujar(); }, 200); });
  $$('[data-por-pagar]').forEach((b) => b.addEventListener('click', () => { soloDeuda = !!b.dataset.porPagar; cuantas = POR_PARTE; dibujar(); }));
  await cargar();
}

/** Vuelve a Compras en la pestana indicada. */
function irACompras(pestana) {
  abrirCon = pestana;
  location.hash = '#compras';
}

/** Formulario de compra: registrar lo que llego o guardar un pedido que viene en camino. */
async function nuevaCompra() {
  const [todosLosProductos, numero, deRevista] = await Promise.all([
    api('/api/productos?soloActivos=true'), api('/api/consecutivos/C'), api('/api/productos/revista')]);
  // Los sets no se compran: se compran los productos que incluyen.
  const productosLista = todosLosProductos.filter((p) => !p.combo);
  // Los de revista no van en las listas (son muchos): se agregan buscandolos por codigo o nombre.
  const comprables = [...productosLista, ...deRevista.map((p) => ({ ...p, porActivar: true }))];
  const sePuede = (i) => comprables.some((p) => p.id === i.productoId);
  const base = compraParaCorregir;
  compraParaCorregir = null;
  const transito = base ? null : transitoParaRecibir;
  transitoParaRecibir = null;
  const cambiar = base || transito ? null : transitoParaCambiar;
  transitoParaCambiar = null;
  const porArmar = base || transito ? null : cambiar || pedidoPorArmar; // lo escogido en «Por pedir»
  pedidoPorArmar = null;
  const inactivos = (transito || cambiar)?.items.filter((i) => !sePuede(i)) || [];
  // Al recibir: cuanto se pidio de cada producto, para saber que falto.
  const pedidas = new Map();
  (transito?.items || []).forEach((i) => pedidas.set(i.productoId, (pedidas.get(i.productoId) || 0) + i.cantidad));
  vista().innerHTML = `
    <header class="cabecera">
      <div><div class="titulo-numero"><h1>${cambiar ? 'Cambiar pedido ' + cambiar.numero : porArmar ? 'Armar pedido' : transito ? 'Recibir pedido' : 'Registrar compra'}</h1>${porArmar ? '' : `<span class="etiqueta numero">${numero.numero}</span>`}</div><p class="sub"><a href="#compras">Compras</a> · ${cambiar ? 'Ajusta lo que pediste; sigue en camino' : porArmar ? 'Revisa las cantidades y guárdalo: quedará en camino' : transito ? 'Anota cuánto llegó de cada producto' : 'La mercancía entra al inventario al registrarla'}</p></div>
      <div class="acciones">
        <button type="button" id="bajar-productos">Lista de productos</button>
        <button type="button" id="bajar-plantilla">${icono('archivo', 18)}Descargar plantilla</button>
        <label class="boton" style="cursor:pointer;flex-direction:row;font-size:15px" title="Llena la plantilla con código y cantidad y súbela: el formulario se llena solo">${icono('subir', 18)}Subir archivo
          <input type="file" id="subir-compra" accept=".xlsx,.csv" hidden ${comprables.length ? '' : 'disabled'}></label>
      </div>
    </header>
    <div class="pagina-doble">
      <div class="principal" style="flex:999 1 460px">
        ${comprables.length ? '' : '<div class="aviso-caja">Primero crea tus productos en <a href="#inventario">Inventario</a>; luego registra aquí lo que llega.</div>'}
        ${base ? `<div class="aviso-caja">La compra ${base.numero} quedó anulada. Corrige lo que estaba mal y registra: quedará como compra nueva.
          ${base.pagado ? ` Ya le habías pagado ${cop(base.pagado)} al proveedor; ese valor aparece como pagado.` : ''}</div>` : ''}
        ${transito ? `<div class="aviso-caja"><div>Estás recibiendo el pedido <strong>${transito.numero}</strong>${transito.proveedor ? ' de ' + esc(transito.proveedor) : ''}.
          En «Llegó» escribe lo que <strong>realmente llegó</strong>; si un producto no llegó, pon 0. Solo eso entra al inventario y se cobra.
          <div class="fila" style="margin-top:8px"><button type="button" class="pequeno" id="todo-cero">Poner todo en 0</button><button type="button" class="pequeno" id="todo-llego">Llegó todo</button><button type="button" class="pequeno" id="cancelar-recibir">No recibir ahora</button></div></div></div>` : ''}
        ${inactivos.length ? `<div class="aviso-caja"><div><strong>Ojo:</strong> ${inactivos.map((i) => esc(i.productoNombre)).join(', ')}: desactivado(s) en Inventario. ${transito ? 'Si llegaron, actívalos antes de recibir; si no, cuentan como que faltaron.' : 'Siguen en el pedido.'}</div></div>` : ''}
        <form id="form-compra" class="pila">
          <section class="tarjeta"><h2>Proveedor</h2><div class="campos">
            <label>Fecha <input type="date" name="fecha" value="${base ? base.fecha : cambiar ? cambiar.fechaPedido : hoyISO()}"></label>
            <label>Proveedor (opcional, texto libre) <input name="proveedor" value="${esc(base?.proveedor ?? transito?.proveedor ?? porArmar?.proveedor)}" placeholder="Ej. Distribuidora Andina"></label>
          </div></section>
          <section class="tarjeta">
            <h2>${porArmar ? 'Productos del pedido' : 'Productos recibidos'}</h2>
            <p class="suave" style="margin:-6px 0 12px">Escribe el código de revista o el nombre para agregarlos.</p>
            <div class="buscador">${icono('buscar')}<input id="buscar-compra" type="search" placeholder="Ej. 127109 o labial" aria-label="Buscar y agregar por código de revista o nombre" autocomplete="off"></div>
            <ul class="recientes" id="resultados-compra" hidden></ul>
            <div class="lineas-compra" id="lineas"></div>
            <button type="button" class="contorno" id="agregar-linea" style="margin-top:8px">${icono('mas', 18)}Agregar producto</button>
          </section>
          <section class="tarjeta" style="display:${porArmar ? 'none' : 'flex'};flex-direction:column;gap:16px">
            <div><h2>Costos y pago</h2><p class="suave" style="margin:-6px 0 0">El transporte se guarda aparte: no se reparte entre los productos.</p></div>
            <div class="campos">
              <label>Costo adicional <input name="notaCostosAdicionales" value="${esc(base?.notaCostosAdicionales)}" placeholder="Transporte"></label>
              <label>Valor <input type="number" min="0" name="costosAdicionales" value="${base?.costosAdicionales ?? 0}" data-numero></label>
            </div>
          <div class="campos">
            <fieldset class="opciones"><legend>Método de pago</legend>${pastillas('metodoPago', [['EFECTIVO', 'Efectivo'], ['TRANSFERENCIA', 'Transferencia'], ['NEQUI', 'Nequi']], base?.pagos[0]?.metodo || 'EFECTIVO')}</fieldset>
            <fieldset class="opciones"><legend>Estado del pago</legend>${pastillas('estadoPago', [['PAGADA', 'Pagada'], ['PARCIAL', 'Pago parcial'], ['CREDITO', 'A crédito']], base ? (base.pagado >= base.total ? 'PAGADA' : base.pagado ? 'PARCIAL' : 'CREDITO') : 'PAGADA')}</fieldset>
          </div>
          <div class="campos" id="campos-saldo">
            <label id="campo-abono">Valor pagado ahora <input type="number" min="0" name="montoPagado" data-numero value="${base?.pagado ?? ''}"></label>
            <label>Vencimiento del saldo <input type="date" name="fechaVencimiento" value="${base?.fechaVencimiento || ''}"></label>
          </div>
          <label class="check"><input type="checkbox" name="actualizarPrecios"> Actualizar el precio de venta al sugerido con el nuevo costo</label>
          </section>
        </form>
      </div>
      <aside class="lateral-derecho" style="position:static">
        <section class="destacada total-compra">
          <h2 class="rotulo">${porArmar ? 'Total del pedido' : 'Total de la compra'}</h2><div class="cifra-grande" id="r-total">$0</div>
          <div class="renglones"><div><span id="r-unidades"></span></div><div ${porArmar ? 'hidden' : ''}><span>Pagado ahora</span><span id="r-pagado">$0</span></div><div ${porArmar ? 'hidden' : ''}><span>Queda debiendo</span><span id="r-saldo">$0</span></div></div>
          ${transito ? `<div class="faltaron" id="faltaron" hidden><strong id="faltaron-texto"></strong>
            <fieldset class="opciones"><legend>¿Qué pasa con lo que faltó?</legend>${pastillas('faltantes', [['SIGUEN', 'Sigue en camino'], ['NO', 'Ya no llega']], 'SIGUEN')}</fieldset>
            <label id="campo-llegan">¿Cuándo llega? (opcional) <input type="date" id="faltantes-llegan" min="${hoyISO()}"></label></div>` : ''}
          ${porArmar ? '' : `<button class="primario ancho-total" id="registrar-compra" form="form-compra" style="min-height:52px" ${comprables.length ? '' : 'disabled'}>${transito ? 'Recibir y registrar compra' : 'Registrar compra'}</button>`}
          <button type="button" class="ancho-total ${porArmar ? 'primario' : ''}" id="guardar-transito" ${transito ? 'hidden' : ''} style="white-space:normal;${porArmar ? 'min-height:52px' : ''}" ${comprables.length ? '' : 'disabled'}>${cambiar ? 'Guardar cambios' : porArmar ? 'Guardar pedido (en camino)' : 'Guardar en camino (aún no llega)'}</button>
          <p style="font-size:14px;margin:0" ${transito ? 'hidden' : ''}>«En camino» guarda el pedido sin tocar el inventario ni las cuentas. Cuando llegue, lo abres en Compras y lo registras.</p>
        </section>
      </aside>
    </div>`;

  const form = $('#form-compra');
  const lineas = $('#lineas');
  const opciones = productosLista.map((p) => `<option value="${p.id}" data-costo="${p.costo}">${esc(p.nombre)} · ${esc(p.codigo)}</option>`).join('');
  const total = () => $$('.linea', lineas).reduce((s, l) => s + Number(l.querySelector('[name=cantidad]').value || 0) * Number(l.querySelector('[name=costo]').value || 0), 0);
  const estado = () => form.querySelector('[name=estadoPago]:checked').value;
  /** Al recibir: lo que se pidio y no llego, sumando por producto. */
  const loQueFalto = () => [...pedidas].map(([id, pedido]) => ({ id, falta: pedido - $$('.linea', lineas)
    .filter((l) => Number(l.querySelector('select').value) === id).reduce((s, l) => s + Number(l.querySelector('[name=cantidad]').value || 0), 0) })).filter((x) => x.falta > 0);
  const refrescar = () => {
    if (transito) {
      const falto = loQueFalto();
      $$('.linea[data-pedida]', lineas).forEach((l) => {
        const diferencia = Number(l.dataset.pedida) - Number(l.querySelector('[name=cantidad]').value || 0);
        l.querySelector('.llego').innerHTML = `Pediste ${l.dataset.pedida}${diferencia > 0 ? ` · <span class="texto-perdida">${diferencia === 1 ? 'faltó' : 'faltaron'} ${diferencia}</span>` : diferencia < 0 ? ` · <span class="texto-aviso">${diferencia === -1 ? 'llegó 1' : 'llegaron ' + -diferencia} de más</span>` : ''}`;
      });
      const unidadesFalto = falto.reduce((s, x) => s + x.falta, 0);
      $('#faltaron').hidden = !falto.length;
      $('#faltaron-texto').textContent = `${unidadesFalto === 1 ? 'Faltó' : 'Faltaron'} ${plural(unidadesFalto, 'unidad', 'unidades')} de ${plural(falto.length, 'producto', 'productos')}`;
      $('#campo-llegan').hidden = $('[name=faltantes]:checked').value === 'NO';
    }
    $$('.linea', lineas).forEach((l) => {
      const costo = Number(l.querySelector('[name=costo]').value || 0);
      l.querySelector('.subtotal').textContent = cop(Number(l.querySelector('[name=cantidad]').value || 0) * costo);
      // Aviso si con este costo el producto se venderia sin ganancia.
      const p = comprables.find((x) => x.id === Number(l.querySelector('select').value));
      const aviso = l.querySelector('.bajo-precio');
      aviso.hidden = !(costo > 0 && p?.precioActual > 0 && costo >= p.precioActual) || form.actualizarPrecios.checked;
      if (!aviso.hidden) aviso.innerHTML = `${icono('alerta')}<span>Hoy se vende a ${cop(p.precioActual)}, ${costo > p.precioActual ? 'menos que' : 'lo mismo que'} este costo. ${porArmar ? 'Cuando lo recibas podrás subirlo al precio sugerido.' : 'Para subirlo al precio sugerido, marca abajo «Actualizar el precio de venta».'}</span>`;
    });
    const unidades = $$('[name=cantidad]', lineas).reduce((s, c) => s + Number(c.value || 0), 0);
    const cuantos = $$('.linea', lineas).filter((l) => !transito || Number(l.querySelector('[name=cantidad]').value)).length;
    $('#r-unidades').textContent = `${cuantos} producto${cuantos === 1 ? '' : 's'} · ${unidades} unidad${unidades === 1 ? '' : 'es'}${Number(form.costosAdicionales.value) ? ` · aparte, ${cop(Number(form.costosAdicionales.value))} de costos adicionales` : ''}`;
    const t = total();
    const e = estado();
    $('#campos-saldo').hidden = e === 'PAGADA';
    $('#campo-abono').hidden = e !== 'PARCIAL';
    const pagado = e === 'PAGADA' ? t : e === 'CREDITO' ? 0 : Math.min(t, Number(form.montoPagado.value || 0));
    $('#r-total').textContent = cop(t);
    $('#r-pagado').textContent = cop(pagado);
    $('#r-saldo').textContent = cop(t - pagado);
    return { t, pagado };
  };
  const lineaDe = (id) => $$('.linea', lineas).find((l) => Number(l.querySelector('select').value) === id);
  const agregar = (previo = null) => {
    if (!productosLista.length && !previo) return;
    const linea = document.createElement('div');
    linea.className = 'linea';
    const extra = previo && comprables.find((p) => p.id === previo.productoId && p.porActivar);
    linea.innerHTML = `<label>Producto <select name="producto">${extra ? `<option value="${extra.id}" data-costo="${extra.costo}">${esc(extra.nombre)} · ${esc(extra.codigoRevista)} (nuevo, de revista)</option>` : ''}${opciones}</select></label>
      <label>Cantidad <input type="number" name="cantidad" min="1" value="${previo?.cantidad ?? 1}"></label>
      <label>Costo unitario <input type="number" name="costo" min="0"></label>
      <div class="subtotal" aria-label="Subtotal">$0</div>
      <button type="button" class="icono peligro" aria-label="Quitar línea">✕</button><div class="aviso-caja bajo-precio" hidden></div>
      ${porArmar ? '' : `<div class="vence"><button type="button" class="enlace-boton" ${previo?.vence ? 'hidden' : ''}>Poner fecha de vencimiento</button><label ${previo?.vence ? '' : 'hidden'}>Vence el (opcional) <input type="date" name="vence" value="${previo?.vence || ''}"></label></div>`}`;
    linea.querySelector('.vence button')?.addEventListener('click', (e) => { e.target.hidden = true; linea.querySelector('.vence label').hidden = false; linea.querySelector('[name=vence]').focus(); });
    const sel = linea.querySelector('select');
    const costo = linea.querySelector('[name=costo]');
    const ponerCosto = () => { costo.value = sel.selectedOptions[0].dataset.costo; refrescar(); };
    sel.addEventListener('change', ponerCosto);
    linea.querySelector('button').addEventListener('click', () => { linea.remove(); refrescar(); });
    linea.dataset.descripcion = previo?.descripcion || '';
    // Producto del pedido que se recibe: no se quita ni se cambia, se escribe cuanto llego (puede ser 0).
    if (previo && pedidas.has(previo.productoId) && !lineaDe(previo.productoId)) {
      const cantidad = linea.querySelector('[name=cantidad]');
      linea.dataset.pedida = pedidas.get(previo.productoId);
      sel.disabled = true;
      cantidad.min = 0;
      cantidad.required = true;
      cantidad.parentElement.firstChild.textContent = 'Llegó ';
      linea.querySelector('button').remove();
      const nota = document.createElement('div');
      nota.className = 'llego';
      linea.append(nota);
    }
    lineas.append(linea);
    if (previo) {
      sel.value = previo.productoId;
      costo.value = previo.costoUnitario;
      refrescar();
    } else {
      ponerCosto();
    }
  };
  $('#agregar-linea').addEventListener('click', () => agregar());
  const buscador = $('#buscar-compra'), resultados = $('#resultados-compra');
  const buscarCompra = () => {
    const texto = normalizar(buscador.value).trim();
    const palabras = texto.split(/\s+/);
    const lista = texto.length < 2 ? [] : comprables
      .filter((p) => { const t = normalizar(`${p.codigoRevista || ''} ${p.codigo} ${p.nombre} ${p.marca}`); return palabras.every((x) => t.includes(x)); })
      .sort((a, b) => (b.codigoRevista === texto) - (a.codigoRevista === texto)).slice(0, 8);
    resultados.hidden = texto.length < 2;
    resultados.innerHTML = lista.map((p) => `<li data-id="${p.id}" tabindex="0"><div class="arriba"><span>${esc(p.nombre)}</span></div>
      <div class="abajo"><span>${esc(p.marca)} · ${esc(p.codigoRevista || p.codigo)}</span>${p.porActivar ? '<span class="etiqueta numero">De revista</span>' : ''}</div></li>`).join('')
      || '<li class="vacio" style="cursor:default">No hay productos con ese código o nombre.</li>';
    return lista;
  };
  const escoger = (id) => {
    const p = comprables.find((x) => x.id === id);
    if (transito && lineaDe(id)) { // ya esta en el pedido: se lleva a su renglon
      buscador.value = '';
      resultados.hidden = true;
      lineaDe(id).querySelector('[name=cantidad]').select();
      lineaDe(id).scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    // Si solo esta la linea vacia del comienzo (sin tocar), se reemplaza.
    const primera = $$('.linea', lineas);
    if (primera.length === 1 && primera[0].dataset.vacia) primera[0].remove();
    agregar({ productoId: p.id, cantidad: 1, costoUnitario: p.costo || '' });
    buscador.value = '';
    resultados.hidden = true;
    lineas.lastElementChild.querySelector('[name=cantidad]').select();
  };
  buscador.addEventListener('input', (e) => { e.stopPropagation(); buscarCompra(); });
  buscador.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();   // Enter agrega el primero; no registra la compra
    const lista = buscarCompra();
    if (lista.length) escoger(lista[0].id);
  });
  const tocarResultado = (e) => { const li = e.target.closest('li[data-id]'); if (li) escoger(Number(li.dataset.id)); };
  resultados.addEventListener('click', tocarResultado);
  resultados.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tocarResultado(e); } });
  form.addEventListener('input', refrescar);
  form.addEventListener('change', refrescar);
  if (base) base.items.filter(sePuede).forEach((i) => agregar(i));
  if (transito) {
    // Si un producto venia en dos renglones del pedido, se recibe en uno solo.
    transito.items.filter((i) => sePuede(i) && !lineaDe(i.productoId)).forEach((i) => agregar({ ...i, cantidad: pedidas.get(i.productoId) }));
    const ponerTodo = (valor) => { $$('.linea[data-pedida]', lineas).forEach((l) => { l.querySelector('[name=cantidad]').value = valor(l); }); refrescar(); };
    $('#todo-cero').addEventListener('click', () => ponerTodo(() => 0));
    $('#todo-llego').addEventListener('click', () => ponerTodo((l) => l.dataset.pedida));
    $$('[name=faltantes]').forEach((r) => r.addEventListener('change', refrescar));
  }
  if (porArmar) porArmar.items.filter(sePuede).forEach((i) => agregar(i));
  if (!$$('.linea', lineas).length) {
    agregar();
    const vacia = lineas.firstElementChild;
    if (vacia) {
      vacia.dataset.vacia = '1';
      vacia.addEventListener('input', () => { delete vacia.dataset.vacia; }, { once: true });
    }
  }
  refrescar();
  $('#cancelar-recibir')?.addEventListener('click', () => irACompras('en-camino'));

  // Guardar (o actualizar) el pedido en transito: pide llegada estimada y nota; no toca inventario.
  $('#guardar-transito').addEventListener('click', () => {
    const items = $$('.linea', lineas).map((l) => ({
      productoId: Number(l.querySelector('select').value),
      cantidad: Number(l.querySelector('[name=cantidad]').value),
      costoUnitario: Number(l.querySelector('[name=costo]').value || 0),
      descripcion: l.dataset.descripcion || null,
    }));
    if (!items.length) return avisar('Agrega al menos un producto', 'error');
    if (items.some((i) => !(i.cantidad >= 1))) return avisar('Revisa las cantidades: deben ser 1 o más', 'error');
    const fuera = cambiar ? inactivos.map(({ productoId, cantidad, costoUnitario, descripcion }) => ({ productoId, cantidad, costoUnitario, descripcion })) : []; // los desactivados no se ven, pero siguen en el pedido
    const m = abrirModal(cambiar ? 'Cambiar pedido ' + cambiar.numero : 'Guardar pedido en camino', `
      <form id="form-transito" style="display:flex;flex-direction:column;gap:12px">
        <p>${items.length} producto(s) · ${items.reduce((s, i) => s + i.cantidad, 0)} unidades · ${cop(total())}. No entra al inventario ni se registra pago hasta que lo recibas.</p>
        <label>Llegada estimada (opcional) <input type="date" name="fechaEstimada" value="${cambiar?.fechaEstimada || ''}"></label>
        <label>Nota (opcional) <input name="nota" maxlength="500" value="${esc(cambiar?.nota)}" placeholder="Ej. guía 12345, pagado por adelantado"></label>
      </form>
      <div class="modal-pie"><button data-cerrar>Volver</button><button class="primario" form="form-transito">Guardar</button></div>`);
    $('#form-transito', m).addEventListener('submit', (e) => {
      e.preventDefault();
      const extra = leerFormulario(e.target);
      intentar(async () => {
        const datos = { fechaPedido: form.fecha.value || null, fechaEstimada: extra.fechaEstimada || null,
          proveedor: form.proveedor.value, nota: extra.nota, items: [...items, ...fuera] };
        const t = cambiar
          ? await api('/api/compras/transito/' + cambiar.id, { metodo: 'PUT', datos })
          : await api('/api/compras/transito', { metodo: 'POST', datos });
        cerrarModal();
        items.forEach((i) => paraPedir.delete(i.productoId));
        avisar(`Pedido ${t.numero} guardado en camino. El inventario no cambió.`);
        irACompras('en-camino');
      });
    });
  });

  $('#bajar-plantilla').addEventListener('click', () => descargarArchivo('/api/compras/plantilla', 'plantilla-compra.xlsx'));
  $('#bajar-productos').addEventListener('click', () => descargarArchivo('/api/compras/productos-excel', 'lista-de-productos.xlsx'));
  $('#subir-compra').addEventListener('change', (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    const llenas = $$('.linea', lineas).length;
    if (llenas > 1 && !confirm(`El formulario ya tiene ${llenas} productos. ¿Reemplazarlos por los del archivo?`)) return;
    intentar(async () => {
      const envio = new FormData();
      envio.append('archivo', archivo);
      const r = await api('/api/compras/leer-archivo', { metodo: 'POST', formulario: envio });
      const validas = r.lineas.filter(sePuede);
      if (validas.length) {
        lineas.innerHTML = '';
        validas.forEach((l) => agregar(l));
        if (transito) transito.items.filter((i) => sePuede(i) && !lineaDe(i.productoId)).forEach((i) => agregar({ ...i, cantidad: 0 }));
        refrescar();
      }
      const unidades = validas.reduce((s, l) => s + l.cantidad, 0);
      const valor = validas.reduce((s, l) => s + l.cantidad * l.costoUnitario, 0);
      const sinCosto = validas.filter((l) => !l.costoDelArchivo).length;
      abrirModal('Archivo de compra', `
        ${validas.length ? `<p><strong>${validas.length} producto(s)</strong> · ${unidades} unidades · ${cop(valor)} cargados en el formulario.</p>
          <p class="suave">Todavía no se ha registrado nada: revisa el formulario, completa proveedor y pago, y pulsa «${transito ? 'Recibir y registrar compra' : 'Registrar compra'}».</p>
          ${sinCosto ? `<p class="suave">${sinCosto} producto(s) sin costo en el archivo: se puso su costo actual.</p>` : ''}
          <div class="tabla-contenedor"><table><thead><tr><th>Fila</th><th>Producto</th><th class="num">Cant.</th><th class="num">Costo</th><th>Descripción</th></tr></thead>
          <tbody>${validas.map((l) => `<tr><td>${l.fila}</td><td>${esc(l.productoNombre)} <span class="suave">· ${esc(l.codigo)}</span></td>
            <td class="num">${l.cantidad}</td><td class="num">${cop(l.costoUnitario)}${l.costoDelArchivo ? '' : ' <span class="suave">(actual)</span>'}</td><td>${esc(l.descripcion)}</td></tr>`).join('')}</tbody></table></div>`
          : '<p><strong>No se cargó ningún producto.</strong> El formulario quedó como estaba.</p>'}
        ${r.errores.length ? `<div class="aviso-caja" style="margin-top:12px"><strong>${r.errores.length} fila(s) para corregir</strong> (no se cargaron):
          <ul style="margin:6px 0 0;padding-left:18px">${r.errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}`, { grande: true });
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = $$('.linea', lineas).map((l) => ({
      productoId: Number(l.querySelector('select').value),
      cantidad: Number(l.querySelector('[name=cantidad]').value),
      costoUnitario: Number(l.querySelector('[name=costo]').value),
      vence: l.querySelector('[name=vence]')?.value || null,
    })).filter((i) => !transito || i.cantidad > 0);
    if (!items.length) return avisar(transito ? 'No hay nada para recibir: todo está en 0' : 'Agrega al menos un producto', 'error');
    const falto = transito ? loQueFalto().reduce((s, x) => s + x.falta, 0) : 0;
    const siguen = falto > 0 && $('[name=faltantes]:checked').value === 'SIGUEN';
    if (falto && !siguen && !confirm(`${plural(falto, 'unidad que faltó ya no llegará', 'unidades que faltaron ya no llegarán')} y el pedido se cerrará. ¿Continuar?`)) return;
    const { pagado } = refrescar();
    intentar(async () => {
      const c = await api('/api/compras', { metodo: 'POST', datos: {
        fecha: form.fecha.value || null, proveedor: form.proveedor.value, items,
        costosAdicionales: Number(form.costosAdicionales.value || 0), notaCostosAdicionales: form.notaCostosAdicionales.value,
        montoPagado: pagado, metodoPago: form.querySelector('[name=metodoPago]:checked').value,
        fechaVencimiento: estado() === 'PAGADA' ? null : form.fechaVencimiento.value || null,
        actualizarPrecios: form.actualizarPrecios.checked,
        transitoId: transito ? transito.id : null, transitoVersion: transito?.version || null,
        faltantesSiguen: siguen, faltantesLlegan: siguen ? $('#faltantes-llegan').value || null : null,
      } });
      avisar(base ? `Compra corregida: ahora es la ${c.numero} (la ${base.numero} quedó anulada).`
        : siguen ? `Compra ${c.numero} registrada. ${plural(falto, 'unidad sigue', 'unidades siguen')} en camino en el ${transito.numero}.`
        : transito ? `Pedido ${transito.numero} recibido: compra ${c.numero} registrada. Inventario actualizado.`
        : `Compra ${c.numero} registrada. Inventario actualizado.`);
      items.forEach((i) => paraPedir.delete(i.productoId));
      irACompras(siguen ? 'en-camino' : 'recibidas');
    });
  });

}

async function verCompra(id, recargar) {
  const c = await api('/api/compras/' + id);
  const m = abrirModal('Compra ' + c.numero, `
    <p>${fecha(c.fecha + 'T00:00')} · ${esc(c.proveedor || 'Sin proveedor')} ${estadoCompra(c)}</p>
    ${c.anulada ? `<div class="aviso-caja peligro" style="margin-bottom:1em">Anulada el ${fechaHora(c.fechaAnulacion)}. Motivo: ${esc(c.motivoAnulacion)}.
      Sus unidades salieron del inventario y ya no cuenta como deuda.${c.pagado ? ` Habías pagado ${cop(c.pagado)}: si corresponde, pide la devolución al proveedor o usa ese valor en la compra corregida.` : ''}</div>` : ''}
    <div class="tabla-contenedor"><table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Costo</th><th class="num">Subtotal</th></tr></thead><tbody>
      ${c.items.map((i) => `<tr><td>${esc(i.productoNombre)}</td><td class="num">${i.cantidad}</td><td class="num">${cop(i.costoUnitario)}</td><td class="num">${cop(i.subtotal)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="totales" style="margin-top:1em">
      <span>Total</span><strong>${cop(c.total)}</strong>
      ${c.costosAdicionales ? `<span>Costos adicionales${c.notaCostosAdicionales ? ' (' + esc(c.notaCostosAdicionales) + ')' : ''}</span><span>${cop(c.costosAdicionales)}</span>` : ''}
      <span>Pagado</span><span>${cop(c.pagado)}</span><span>Saldo</span><strong>${cop(c.saldo)}</strong>
    </div>
    <h3>Pagos (comprobantes PP)</h3>
    ${tablaPagos(c.pagos)}
    ${c.saldo ? formularioAbono() : ''}
    <div class="modal-pie">
      ${c.anulada ? '' : `<button class="peligro" id="anular-compra">Anular compra</button>
        <button id="corregir-compra" title="Anula esta compra y abre el formulario lleno para corregirla">Corregir (anular y registrar de nuevo)</button>`}
      <button class="primario" data-cerrar>Cerrar</button></div>`);
  $('#form-abono', m)?.addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      await api(`/api/compras/${id}/pagos`, { metodo: 'POST', datos: leerFormulario(e.target) });
      avisar('Pago registrado');
      recargar();
      verCompra(id, recargar);
    });
  });
  $('#anular-compra', m)?.addEventListener('click', () => anularCompra(c, recargar, false));
  $('#corregir-compra', m)?.addEventListener('click', () => anularCompra(c, recargar, true));
}

/** Pide el motivo, anula la compra y, si se pidio corregir, abre el formulario lleno. */
async function anularCompra(c, recargar, corregir) {
  const unidades = c.items.reduce((s, i) => s + i.cantidad, 0);
  const motivo = await pedirMotivo((corregir ? 'Corregir compra ' : 'Anular compra ') + c.numero,
    `Las <strong>${unidades} unidades</strong> de esta compra saldrán del inventario y dejará de contar como deuda con el proveedor.
     Solo se puede si ninguna de esas unidades se ha vendido.${corregir ? ' Después se abrirá el formulario con los mismos datos para que corrijas lo que estaba mal.' : ''}`,
    corregir ? 'Anular y corregir' : 'Anular compra', corregir ? 'Ej.: cantidad mal digitada' : 'Ej.: compra duplicada');
  if (!motivo) return;
  intentar(async () => {
    const anulada = await api(`/api/compras/${c.id}/anular`, { metodo: 'POST', datos: { motivo } });
    if (corregir) {
      compraParaCorregir = anulada;
      if (location.hash === '#nueva-compra') nuevaCompra(); else location.hash = '#nueva-compra';
    } else {
      avisar(`Compra ${c.numero} anulada`);
      recargar();
      verCompra(c.id, recargar);
    }
  });
}

function tablaPagos(pagos) {
  return `<div class="tabla-contenedor"><table><thead><tr><th>Comprobante</th><th>Fecha</th><th>Método</th><th>Documento</th><th class="num">Valor</th></tr></thead><tbody>
    ${pagos.map((p) => `<tr><td>${p.numero}</td><td>${fechaHora(p.fecha)}</td><td>${METODOS[p.metodo]}</td><td>${p.documento}</td><td class="num">${cop(p.valor)}</td></tr>`).join('') || '<tr><td colspan="5" class="vacio">Sin pagos</td></tr>'}
  </tbody></table></div>`;
}

function formularioAbono() {
  return `<form id="form-abono" class="fila" style="margin-top:1em">
    <input type="number" name="valor" min="1" required placeholder="Valor del abono" data-numero style="flex:1;min-width:140px">
    <select name="metodo" style="width:auto">${opcionesMetodo('EFECTIVO')}</select>
    <button class="primario">Registrar abono</button></form>`;
}

// =====================================================================
// VENTAS (historial)
// =====================================================================

const estadoVenta = (v) => v.estado === 'ANULADA' ? '<span class="etiqueta neutra">Anulada</span>'
  : v.saldo ? `<span class="etiqueta bajo">Debe ${cop(v.saldo)}</span>` : '<span class="etiqueta ok">Pagada</span>';

async function ventas() {
  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Ventas</h1><p class="sub">Historial, saldos y anulaciones</p></div>
      <div class="acciones"><a class="boton primario" href="#nueva-venta">${icono('mas', 18)}Nueva venta</a></div>
    </header>
    <section class="indicadores" id="resumen-ventas" aria-label="Resumen de las ventas"></section>
    <div class="barra" style="align-items:center">
      <div class="buscador">${icono('buscar')}<input type="search" id="buscar-venta" placeholder="Número de venta o cliente" aria-label="Buscar por número de venta o cliente"></div>
      <div class="chips" role="group" aria-label="Periodo">${[['hoy', 'Hoy'], ['semana', 'Esta semana'], ['30', '30 días'], ['mes-pasado', 'Mes pasado'], ['todas', 'Todas'], ['saldo', 'Por cobrar'], ['fechas', 'Elegir fechas']]
        .map(([v, t]) => `<button type="button" class="chip" data-periodo="${v}" aria-pressed="false">${t}</button>`).join('')}</div>
    </div>
    <div class="barra" id="rango-ventas" hidden><label>Desde <input type="date" id="desde"></label><label>Hasta <input type="date" id="hasta"></label></div>
    <div id="lista"></div>`;
  const NOMBRES = { hoy: 'hoy', semana: 'esta semana', 30: 'en 30 días', 'mes-pasado': 'el mes pasado', todas: 'en total', saldo: 'con saldo', fechas: 'en esas fechas' };
  let periodo = '30';
  let cuantas = POR_PARTE;
  let turno = 0;
  const cargar = () => intentar(async () => {
    const mio = ++turno;
    const texto = normalizar($('#buscar-venta').value.trim());
    const params = new URLSearchParams({ pendientes: periodo === 'saldo' });
    const rango = periodo === 'fechas' ? { desde: $('#desde').value, hasta: $('#hasta').value } : fechasPeriodo(periodo) || {};
    // Al buscar se mira todo el historial, no solo el periodo elegido.
    if (periodo !== 'saldo') params.set('desde', (periodo === 'fechas' || !texto) && rango.desde || '2000-01-01');
    if (rango.hasta && (periodo === 'fechas' || !texto)) params.set('hasta', rango.hasta);
    const lista = (await api('/api/ventas?' + params)).filter((v) => !texto
      || normalizar(v.numero + ' ' + (v.pedidoNumero || '') + ' ' + (v.clienteNombre || 'cliente general')).includes(texto));
    if (mio !== turno) return; // ya se pidio otra lista mas reciente
    lista.sort((x, y) => y.fechaHora.localeCompare(x.fechaHora));
    const mostrado = texto && periodo !== 'saldo' && periodo !== 'fechas' ? 'todas' : periodo;
    $$('[data-periodo]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.periodo === mostrado)));
    const visibles = lista.slice(0, cuantas);
    const activas = lista.filter((v) => v.estado === 'ACTIVA');
    const suma = (campo, l = activas) => l.reduce((s, v) => s + v[campo], 0);
    const total = suma('total');
    $('#resumen-ventas').innerHTML = `
      <div class="indicador rosa"><span class="titulo">Vendido ${texto ? 'en lo que buscaste' : NOMBRES[mostrado]}</span><span class="valor">${cop(total)}</span><span class="detalle">${activas.length} venta${activas.length === 1 ? '' : 's'}</span></div>
      <div class="indicador"><span class="titulo">Utilidad</span><span class="valor">${cop(suma('utilidad'))}</span><span class="detalle">${total ? Math.round(suma('utilidad') * 100 / total) + ' % de lo vendido' : ''}</span></div>
      <div class="indicador"><span class="titulo">Por cobrar de estas ventas</span><span class="valor">${cop(suma('saldo'))}</span></div>`;
    const dias = new Map();
    for (const v of visibles) {
      const dia = v.fechaHora.slice(0, 10);
      if (!dias.has(dia)) dias.set(dia, []);
      dias.get(dia).push(v);
    }
    const nombreDia = (dia) => (dia === hoyISO() ? 'Hoy, ' : '') + mayusculaSi(dia !== hoyISO(), fechaLocal(dia).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', ...(dia.slice(0, 4) === hoyISO().slice(0, 4) ? {} : { year: 'numeric' }) }));
    const hora = (v) => new Date(v.fechaHora).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
    $('#lista').innerHTML = lista.length ? `
      <div class="tabla-contenedor compacta"><table>
      <thead><tr><th>Venta</th><th>Hora</th><th>Cliente</th><th class="num">Total</th><th class="num">Utilidad</th><th class="num">Estado</th></tr></thead>
      <tbody>${[...dias].map(([dia, ventasDia]) => {
        const delDia = activas.filter((v) => v.fechaHora.startsWith(dia)); // el total del dia cuenta tambien las que aun no se muestran
        return `<tr class="dia"><th colspan="6">${nombreDia(dia)}<span>${delDia.length} venta${delDia.length === 1 ? '' : 's'} · ${cop(suma('total', delDia))}</span></th></tr>`
          + ventasDia.map((v) => `<tr class="seleccionable ${v.estado === 'ANULADA' ? 'inactivo' : ''}" data-id="${v.id}" tabindex="0">
        <td><strong>${v.numero}</strong>${v.pedidoNumero ? ` <span class="suave">${v.pedidoNumero}</span>` : ''}<span class="solo-movil suave">${esc(v.clienteNombre || 'Cliente general')} · ${hora(v)}</span></td>
        <td class="oculta suave">${hora(v)}</td><td class="oculta">${esc(v.clienteNombre || 'Cliente general')}</td>
        <td class="num"><strong>${cop(v.total)}</strong></td><td class="num oculta ${v.utilidad <= 0 && v.estado === 'ACTIVA' ? 'texto-perdida' : ''}">${cop(v.utilidad)}</td>
        <td class="num">${v.saldo && v.fechaVencimiento ? etiquetaVencimiento(v.fechaVencimiento, v.saldo) + ' ' : ''}${estadoVenta(v)}</td></tr>`).join('');
      }).join('')}</tbody></table></div>${botonVerMas(visibles.length, lista.length)}`
      : '<div class="tarjeta vacio">No hay ventas para mostrar.</div>';
    $('#lista [data-ver-mas]')?.addEventListener('click', () => { cuantas += POR_PARTE; cargar(); });
    $$('#lista tr[data-id]').forEach((fila) => {
      fila.addEventListener('click', () => verVenta(fila.dataset.id, cargar));
      fila.addEventListener('keydown', (e) => { if (e.key === 'Enter') verVenta(fila.dataset.id, cargar); });
    });
  });
  $$('[data-periodo]').forEach((b) => b.addEventListener('click', () => {
    const previo = fechasPeriodo(periodo);
    periodo = b.dataset.periodo;
    $('#rango-ventas').hidden = periodo !== 'fechas';
    if (periodo === 'fechas' && !$('#desde').value) { $('#desde').value = previo?.desde || ''; $('#hasta').value = previo?.hasta || hoyISO(); }
    cuantas = POR_PARTE;
    cargar();
  }));
  ['desde', 'hasta'].forEach((id) => $('#' + id).addEventListener('change', () => { cuantas = POR_PARTE; cargar(); }));
  let espera;
  $('#buscar-venta').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(cargar, 250); });
  await cargar();
}
const mayusculaSi = (si, t) => si ? mayuscula(t) : t;

// =====================================================================
// NUEVA VENTA (pagina de dos columnas, como el diseno)
// =====================================================================

async function nuevaVenta() {
  const [productosLista, clientesLista, numero] = await Promise.all([
    api('/api/productos?soloActivos=true'), api('/api/clientes'), api('/api/consecutivos/V')]);
  const carrito = [];
  hayCambiosSinGuardar = () => carrito.length > 0;
  const ahora = new Date();
  const etiquetaCliente = (c) => c.nombre + (c.telefono ? ' · ' + c.telefono : '');

  // Marcas con existencias, de la que mas tiene a la que menos.
  const marcas = [...productosLista.filter((p) => p.disponible > 0).reduce((m, p) => {
    const clave = normalizar(p.marca).trim();
    const x = m.get(clave) || { clave, nombre: p.marca, n: 0 };
    x.n++;
    return m.set(clave, x);
  }, new Map()).values()].sort((x, y) => y.n - x.n);
  let marca = '';

  vista().innerHTML = `
    <header class="cabecera">
      <div><div class="titulo-numero"><h1>Nueva venta</h1><span class="etiqueta numero">${numero.numero}</span></div>
        <p class="sub">${fechaCorta(ahora)} · ${ahora.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}</p></div>
      <div class="acciones solo-ancho"><a class="boton" href="#ventas">${icono('reloj', 18)}Ver historial</a></div>
    </header>
    <div class="pagina-doble">
      <section class="venta-productos" aria-label="Productos">
        <div class="buscador">${icono('buscar')}<input id="buscar-prod" type="search" placeholder="Nombre, código P-0003 o código de revista" aria-label="Buscar producto por nombre, código, categoría o marca" autocomplete="off"></div>
        ${marcas.length > 1 ? `<div class="chips" role="group" aria-label="Marca">${[{ clave: '', nombre: 'Todas' }, ...marcas].map((m) => `<button type="button" class="chip" data-marca="${esc(m.clave)}" aria-pressed="${m.clave === ''}">${esc(m.nombre)}</button>`).join('')}</div>` : ''}
        <ul class="lista-productos" id="lista-productos"></ul>
        <p class="suave" id="cuantos-productos" style="margin:0"></p>
      </section>
      <aside class="lateral-derecho">
        <section class="tarjeta venta-derecha" id="venta-actual" style="display:flex;flex-direction:column;gap:16px;scroll-margin-top:16px">
          <div class="titulo-tarjeta"><h2>Venta actual</h2><span class="suave" id="cuantas-unidades"></span></div>
          <div>
            <label>Cliente
              <input id="cliente" list="clientes-lista" placeholder="Cliente general" autocomplete="off"></label>
            <datalist id="clientes-lista">${clientesLista.map((c) => `<option value="${esc(etiquetaCliente(c))}"></option>`).join('')}</datalist>
            <div id="cliente-info" class="suave" style="font-size:14px;margin-top:6px"></div>
          </div>
          <ul class="lineas-venta" id="lineas"></ul>
          <div id="advertencias"></div>
          <div class="resumen">
            <div class="suave-fila" data-con-descuento hidden><span>Subtotal</span><span id="t-subtotal">$0</span></div>
            <div class="suave-fila" data-con-descuento hidden><span>Descuento</span><span id="t-descuento">$0</span></div>
            <div class="total"><span>Total</span><span id="t-total">$0</span></div>
          </div>
          <fieldset class="opciones"><legend>Método de pago</legend>${pastillas('metodo', [['EFECTIVO', 'Efectivo'], ['NEQUI', 'Nequi'], ['TRANSFERENCIA', 'Transferencia']], 'EFECTIVO')}</fieldset>
          <fieldset class="opciones"><legend>Condición de pago</legend>${pastillas('condicion', [['COMPLETO', 'Completo'], ['PARCIAL', 'Parcial'], ['CREDITO', 'A crédito']], 'COMPLETO')}</fieldset>
          <div class="campos" id="campos-credito" hidden>
            <label id="campo-pagado">¿Cuánto paga hoy? <input type="number" id="pagado" min="0" inputmode="numeric"></label>
            <label>Vence <input type="date" id="vence"></label>
            <div class="aviso-caja ancho" id="queda-debiendo"></div>
          </div>
          <div class="fila" id="descuento-global" hidden>
            <label style="flex:1">Descuento a toda la venta <span class="fila" style="flex-wrap:nowrap"><select id="desc-tipo" style="width:80px" aria-label="Tipo de descuento"><option value="PORCENTAJE">%</option><option value="VALOR">$</option></select>
              <input type="number" id="desc-valor" min="0" value="0" inputmode="numeric"></span></label>
          </div>
          <label id="campo-notas" hidden>Notas <input id="notas"></label>
          <div class="fila" style="justify-content:center"><button type="button" class="enlace-boton" id="mostrar-descuento">Descuento</button><button type="button" class="enlace-boton" id="mostrar-notas">Añadir nota</button></div>
          <div class="cobrar"><button type="button" class="primario ancho-total" id="confirmar-venta">Cobrar</button></div>
        </section>
      </aside>
    </div>
    <div class="barra-cobro" id="barra-cobro" hidden><span id="cobro-texto"></span><button type="button" class="primario" id="ir-cobrar">Ir a cobrar</button></div>`;
  $('#ir-cobrar').addEventListener('click', () => $('#venta-actual').scrollIntoView({ behavior: 'smooth' }));
  // En el celular la venta queda debajo de la lista: esta barra muestra el total mientras se agregan productos.
  let viendoVenta = false;
  const barraCobro = () => { if ($('#barra-cobro')) $('#barra-cobro').hidden = !carrito.length || viendoVenta; };
  new IntersectionObserver(([x]) => { viendoVenta = x.isIntersecting; barraCobro(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('#venta-actual'));

  const descuentoDe = (tipo, valor, base) => !tipo || !valor ? 0 : Math.min(base, tipo === 'PORCENTAJE' ? Math.round(base * valor / 100) : valor);
  const condicion = () => $('[name=condicion]:checked').value;
  const clienteElegido = () => {
    const texto = $('#cliente').value.trim();
    return clientesLista.find((c) => etiquetaCliente(c) === texto || c.nombre.toLowerCase() === texto.toLowerCase()) || null;
  };

  const calcular = () => {
    let subtotal = 0;
    for (const l of carrito) {
      l.total = l.cantidad * l.precio - descuentoDe(l.descTipo, l.descValor, l.cantidad * l.precio);
      subtotal += l.total;
    }
    const desc = $('#descuento-global').hidden ? 0 : descuentoDe($('#desc-tipo').value, Number($('#desc-valor').value), subtotal);
    const total = subtotal - desc;
    $('#t-subtotal').textContent = cop(subtotal);
    $('#t-descuento').textContent = desc ? '−' + cop(desc) : '$0';
    $$('[data-con-descuento]').forEach((x) => { x.hidden = !desc; });
    $('#t-total').textContent = cop(total);
    const unidades = carrito.reduce((s, l) => s + l.cantidad, 0);
    $('#cobro-texto').innerHTML = `${unidades} producto${unidades === 1 ? '' : 's'}<strong>${cop(total)}</strong>`;
    $('#cuantas-unidades').textContent = unidades ? `${unidades} producto${unidades === 1 ? '' : 's'}` : '';
    barraCobro();

    const cond = condicion();
    $('#campos-credito').hidden = cond === 'COMPLETO';
    $('#campo-pagado').hidden = cond !== 'PARCIAL';
    const pagado = cond === 'COMPLETO' ? total : cond === 'CREDITO' ? 0 : Math.min(total, Number($('#pagado').value || 0));
    $('#queda-debiendo').textContent = `Queda debiendo ${cop(total - pagado)}`;
    $('#confirmar-venta').textContent = cond === 'CREDITO' ? 'Registrar a crédito' : pagado ? 'Cobrar ' + cop(pagado) : 'Cobrar';
    $('#confirmar-venta').disabled = !carrito.length;

    const cliente = clienteElegido();
    const texto = $('#cliente').value.trim();
    let info = '';
    if (texto && !cliente) info = `«${esc(texto)}» no está registrado. <button type="button" class="pequeno" id="crear-cliente">Crear cliente</button>`;
    else if (cliente) info = [cliente.saldo ? `Debe ${cop(cliente.saldo)}` : 'Sin saldo pendiente', cliente.limiteCredito ? `límite ${cop(cliente.limiteCredito)}` : ''].filter(Boolean).join(' · ');
    if (cond !== 'COMPLETO' && !cliente) info = (info ? info + '<br>' : '') + 'Para vender con saldo pendiente elige o crea un cliente.';
    $('#cliente-info').innerHTML = info;
    $('#crear-cliente')?.addEventListener('click', crearCliente);

    const bajoCosto = carrito.filter((l) => l.cantidad && l.total / l.cantidad < l.costo);
    $('#advertencias').innerHTML = bajoCosto.map((l) => `<div class="aviso-caja">${icono('alerta')}<span>${esc(l.nombre)} se vende a ${cop(l.total / l.cantidad)}, por debajo del costo (${cop(l.costo)}). Confirma antes de continuar.</span></div>`).join('');
    return { total, pagado, cliente };
  };

  const dibujarProductos = () => {
    const texto = normalizar($('#buscar-prod').value).trim();
    // Sin buscar solo se ofrece lo que hay; al buscar tambien salen los agotados, al final.
    const todos = productosLista.filter((p) => (!marca || normalizar(p.marca).trim() === marca)
      && (texto ? normalizar(`${p.nombre} ${p.codigo} ${p.codigoRevista || ''} ${p.marca} ${p.categoriaNombre || ''}`).includes(texto) : p.disponible > 0))
      .sort((x, y) => (y.disponible > 0) - (x.disponible > 0));
    const lista = todos.slice(0, 80);
    $('#cuantos-productos').textContent = todos.length > lista.length ? `Se muestran ${lista.length} de ${todos.length}. Busca por nombre o código para ver los demás.` : '';
    $('#lista-productos').innerHTML = lista.map((p) => {
      const enCarrito = carrito.find((l) => l.productoId === p.id)?.cantidad || 0;
      const quedan = p.disponible - enCarrito;
      return `<li class="${enCarrito ? 'en-venta' : ''}">
        <img class="miniatura" src="${fotoProducto(p)}" alt="" loading="lazy">
        <div class="texto"><strong>${esc(p.nombre)}</strong><span>${esc(p.codigo)} · ${esc(p.marca)}${p.combo ? ' · Set' : ''}<br>${p.disponible ? p.disponible + (p.disponible === 1 ? ' disponible' : ' disponibles') : 'Sin existencias'}</span></div>
        ${p.disponible ? `<span class="precio">${cop(p.precioActual)}${p.ofertaActiva ? ' <span class="etiqueta numero">Oferta</span>' : ''}</span>` : '<span class="etiqueta agotado">Agotado</span>'}
        <button type="button" data-agregar="${p.id}" aria-label="Agregar ${esc(p.nombre)}" ${quedan > 0 ? '' : 'disabled'}>${!enCarrito ? 'Agregar' : quedan > 0 ? 'Agregar otro' : 'Agregado'}</button>
      </li>`;
    }).join('') || '<li class="vacio">Ningún producto coincide. Prueba con otra marca o con el código.</li>';
  };

  const dibujarCarrito = () => {
    calcular();
    $('#lineas').innerHTML = carrito.map((l, i) => {
      const ajustado = l.precio !== l.precioLista || l.descValor;
      return `<li data-i="${i}">
        <div class="arriba"><span>${esc(l.nombre)}</span><span>${cop(l.total)}</span></div>
        <div class="abajo">
          <span class="stepper"><button type="button" data-menos aria-label="Quitar una unidad">−</button><output>${l.cantidad}</output><button type="button" class="mas" data-mas aria-label="Agregar una unidad">+</button></span>
          <button type="button" class="enlace-boton" data-ajustar>${ajustado ? 'Precio ajustado' : 'Ajustar precio'}</button>
          <span class="detalle">${ajustado ? `${cop(l.precio)} c/u · lista ${cop(l.precioLista)}` : cop(l.precio) + ' c/u'}</span>
        </div>
        <div class="ajuste-precio">
          <label>Precio c/u <input type="number" min="0" value="${l.precio}" data-campo="precio"></label>
          <label>Descuento <span class="fila" style="flex-wrap:nowrap"><select data-campo="descTipo" style="width:80px"><option value="">—</option><option value="PORCENTAJE" ${l.descTipo === 'PORCENTAJE' ? 'selected' : ''}>%</option><option value="VALOR" ${l.descTipo === 'VALOR' ? 'selected' : ''}>$</option></select>
            <input type="number" min="0" value="${l.descValor}" data-campo="descValor"></span></label>
          <button type="button" class="pequeno peligro" data-quitar style="align-self:flex-end">Quitar</button>
        </div>
      </li>`;
    }).join('') || '<li class="vacio" style="border:0">Agrega productos de la lista para empezar.</li>';
    dibujarProductos();
  };

  async function crearCliente() {
    const nombre = $('#cliente').value.trim();
    const telefono = prompt(`Teléfono de ${nombre} (opcional)`) ?? '';
    intentar(async () => {
      const c = await api('/api/clientes', { metodo: 'POST', datos: { nombre, telefono } });
      clientesLista.push(c);
      $('#clientes-lista').insertAdjacentHTML('beforeend', `<option value="${esc(etiquetaCliente(c))}"></option>`);
      $('#cliente').value = etiquetaCliente(c);
      avisar(`Cliente ${c.nombre} creado`);
      calcular();
    });
  }

  $('#lista-productos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-agregar]');
    if (!b) return;
    const p = productosLista.find((x) => x.id === Number(b.dataset.agregar));
    const existente = carrito.find((l) => l.productoId === p.id);
    if (existente) existente.cantidad++;
    else carrito.push({ productoId: p.id, nombre: p.nombre, disponible: p.disponible, precioLista: p.precioVenta, costo: p.costo, cantidad: 1, precio: p.precioActual, descTipo: '', descValor: 0, total: 0 });
    dibujarCarrito();
  });
  $('#lineas').addEventListener('click', (e) => {
    const fila = e.target.closest('[data-i]');
    if (!fila) return;
    const l = carrito[fila.dataset.i];
    if (e.target.closest('[data-mas]')) {
      if (l.cantidad < l.disponible) l.cantidad++; else avisar(`Solo hay ${l.disponible} de ${l.nombre}`, 'error');
    } else if (e.target.closest('[data-menos]')) {
      l.cantidad--;
      if (l.cantidad === 0) carrito.splice(fila.dataset.i, 1);
    } else if (e.target.closest('[data-quitar]')) {
      carrito.splice(fila.dataset.i, 1);
    } else if (e.target.closest('[data-ajustar]')) {
      fila.querySelector('.ajuste-precio').classList.toggle('abierto');
      return;
    } else {
      return;
    }
    dibujarCarrito();
  });
  $('#lineas').addEventListener('change', (e) => {
    const fila = e.target.closest('[data-i]');
    if (!fila || !e.target.dataset.campo) return;
    const l = carrito[fila.dataset.i];
    l[e.target.dataset.campo] = e.target.dataset.campo === 'descTipo' ? e.target.value : Number(e.target.value || 0);
    dibujarCarrito();
    $(`[data-i="${fila.dataset.i}"] .ajuste-precio`)?.classList.add('abierto');
  });
  let espera;
  $('#buscar-prod').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(dibujarProductos, 120); });
  $$('[data-marca]').forEach((b) => b.addEventListener('click', () => {
    marca = b.dataset.marca;
    $$('[data-marca]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    dibujarProductos();
  }));
  $('#mostrar-notas').addEventListener('click', () => { $('#campo-notas').hidden = !$('#campo-notas').hidden; $('#notas').focus(); });
  $('#mostrar-descuento').addEventListener('click', () => { $('#descuento-global').hidden = !$('#descuento-global').hidden; calcular(); });
  ['#desc-tipo', '#desc-valor', '#cliente', '#pagado'].forEach((s) => $(s).addEventListener('input', calcular));
  $$('[name=condicion]').forEach((r) => r.addEventListener('change', calcular));

  const enviar = async (confirmarAdvertencias) => {
    if (!carrito.length) return avisar('Agrega al menos un producto', 'error');
    const { total, pagado, cliente } = calcular();
    if ($('#cliente').value.trim() && !cliente) return avisar('Ese cliente no está registrado: créalo o deja el campo vacío', 'error');
    if (pagado < total && !cliente) return avisar('Para vender con saldo pendiente elige un cliente', 'error');
    const datos = {
      clienteId: cliente?.id ?? null,
      items: carrito.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad, precioUnitario: l.precio, descuentoTipo: l.descTipo || null, descuentoValor: l.descValor || 0 })),
      descuentoTipo: $('#descuento-global').hidden ? null : $('#desc-tipo').value,
      descuentoValor: $('#descuento-global').hidden ? 0 : Number($('#desc-valor').value || 0),
      montoPagado: pagado,
      metodoPago: $('[name=metodo]:checked').value,
      fechaVencimiento: condicion() === 'COMPLETO' ? null : $('#vence').value || null,
      notas: $('#notas').value,
      confirmarAdvertencias,
    };
    const boton = $('#confirmar-venta');
    boton.disabled = true;
    try {
      const v = await api('/api/ventas', { metodo: 'POST', datos });
      carrito.length = 0;
      avisar(`Venta ${v.numero} registrada`);
      await nuevaVenta();
      verVenta(v.id);
    } catch (e) {
      boton.disabled = false;
      if (e.estado === 409 && e.advertencias) {
        if (confirm('Atención:\n\n• ' + e.advertencias.join('\n• ') + '\n\n¿Deseas confirmar la venta de todas formas?')) return enviar(true);
      } else {
        avisar(e.message, 'error');
      }
    }
  };
  $('#confirmar-venta').addEventListener('click', () => enviar(false));
  dibujarCarrito();
  if (matchMedia('(min-width: 901px)').matches) $('#buscar-prod').focus(); // en el celular taparia la lista con el teclado
}

async function verVenta(id, recargar) {
  const v = await api('/api/ventas/' + id);
  const anulada = v.estado === 'ANULADA';
  const m = abrirModal('Venta ' + v.numero, `
    <p>${fechaHora(v.fechaHora)} · ${esc(v.clienteNombre || 'Cliente general')} ${anulada ? '<span class="etiqueta neutra">Anulada</span>' : ''}</p>
    ${anulada ? `<div class="aviso-caja peligro" style="margin-bottom:1em">Anulada el ${fechaHora(v.fechaAnulacion)}. Motivo: ${esc(v.motivoAnulacion)}</div>` : ''}
    <div class="tabla-contenedor"><table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Desc.</th><th class="num">Total</th><th class="num">Costo PEPS</th></tr></thead><tbody>
      ${v.items.map((i) => `<tr><td>${esc(i.productoNombre)}${i.precioUnitario !== i.precioLista ? `<br><span class="suave">Lista ${cop(i.precioLista)}</span>` : ''}</td><td class="num">${i.cantidad}</td><td class="num">${cop(i.precioUnitario)}</td><td class="num">${i.descuento ? '−' + cop(i.descuento) : ''}</td><td class="num">${cop(i.total)}</td><td class="num">${cop(i.costo)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="totales" style="margin-top:1em">
      <span>Subtotal</span><span>${cop(v.subtotal)}</span>
      ${v.descuentoGlobal ? `<span>Descuento</span><span>−${cop(v.descuentoGlobal)}</span>` : ''}
      ${v.cargoDomicilio ? `<span>Domicilio</span><span>${cop(v.cargoDomicilio)}</span>` : ''}
      <span class="grande">Total</span><span class="grande">${cop(v.total)}</span>
      <span>Costo</span><span>${cop(v.costoTotal)}</span>
      <span>Utilidad estimada</span><strong>${cop(v.utilidad)}</strong>
      <span>Pagado</span><span>${cop(v.pagado)}</span>
      <span>Saldo</span><strong>${cop(v.saldo)}</strong>
    </div>
    ${v.notas ? `<p><strong>Notas:</strong> ${esc(v.notas)}</p>` : ''}
    <h3>Pagos y abonos (comprobantes AC)</h3>
    ${tablaPagos(v.pagos)}
    ${!anulada && v.saldo ? formularioAbono() : ''}
    <div class="modal-pie">
      ${anulada ? '' : '<button class="peligro" id="anular">Anular venta</button>'}
      ${v.clienteTelefono ? `<a class="boton" target="_blank" rel="noopener" href="https://wa.me/${telWa(v.clienteTelefono)}?text=${encodeURIComponent(`Hola ${v.clienteNombre}, gracias por tu compra ${v.numero} en ${negocio.nombreNegocio} por ${cop(v.total)}.${v.saldo ? ' Saldo pendiente: ' + cop(v.saldo) + '.' : ''}`)}">WhatsApp</a>` : ''}
      <a class="boton" href="/admin/recibo.html?id=${v.id}" target="_blank">Recibo PDF</a>
      <button class="primario" data-cerrar>Cerrar</button>
    </div>`, { grande: true });
  $('#form-abono', m)?.addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      await api(`/api/ventas/${id}/pagos`, { metodo: 'POST', datos: leerFormulario(e.target) });
      avisar('Abono registrado');
      recargar?.();
      verVenta(id, recargar);
    });
  });
  $('#anular', m)?.addEventListener('click', async () => {
    const motivo = await pedirMotivo('Anular venta ' + v.numero,
      'Las unidades regresarán a sus lotes originales y la venta quedará marcada como anulada.', 'Anular venta', 'Ej.: el cliente devolvió el producto');
    if (!motivo) return;
    intentar(async () => {
      await api(`/api/ventas/${id}/anular`, { metodo: 'POST', datos: { motivo } });
      avisar('Venta anulada');
      recargar?.();
      verVenta(id, recargar);
    });
  });
}

// =====================================================================
// CLIENTES
// =====================================================================

const iniciales = (nombre) => nombre.trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
let clienteElegido = null;

async function clientes() {
  let soloDeuda = tomarFiltro() === 'deuda';
  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Clientes</h1><p class="sub" id="sub-clientes">Historial de compras, saldos y abonos</p></div>
      <div class="acciones"><button class="primario" id="btn-cliente">${icono('mas', 18)}Nuevo cliente</button></div>
    </header>
    <div class="barra" style="align-items:center">
      <div class="buscador">${icono('buscar')}<input type="search" id="buscar" placeholder="Nombre, teléfono o documento" aria-label="Buscar por nombre, teléfono o documento"></div>
      <div class="chips" role="group" aria-label="Qué clientes ver"><button type="button" class="chip" data-deuda="">Todos <span></span></button><button type="button" class="chip" data-deuda="1">Con deuda <span></span></button></div>
    </div>
    <div class="con-ficha"><div id="lista"></div><aside class="ficha" id="ficha" aria-label="Detalle del cliente"></aside></div>`;

  /** Saldo, abono y mensaje de cobro, al lado de la lista (pantallas anchas). */
  const ficha = (c) => {
    const f = $('#ficha');
    f.innerHTML = `<div class="cuerpo">
      <div class="producto-celda"><span class="inicial-cliente" aria-hidden="true">${esc(iniciales(c.nombre))}</span><div style="flex:1;min-width:0"><h2>${esc(c.nombre)}</h2><span>${esc([c.telefono, c.documento].filter(Boolean).join(' · ') || 'Sin teléfono')}</span></div>
        <button type="button" class="icono" data-editar aria-label="Editar a ${esc(c.nombre)}">${icono('editar', 18)}</button></div>
      <div class="destacada" style="padding:18px"><span class="rotulo" style="font-size:14px">Saldo pendiente</span><div class="cifra-grande" style="font-size:36px">${cop(c.saldo)}</div>
        <span class="rotulo" style="font-size:14px;font-weight:400">${c.ultimaCompra ? 'Última compra el ' + fecha(c.ultimaCompra) : 'Aún no ha comprado'}</span></div>
      ${c.saldo ? `<button type="button" data-cobro>${icono('archivo', 18)}Cuenta de cobro en PDF</button>` : ''}
      ${c.saldo ? `<div><h3 style="margin:0">Registrar abono</h3>${formularioAbono()}<small class="suave">Se aplica a las deudas más antiguas primero.</small></div>` : ''}
      ${c.saldo && c.telefono ? `<div style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">Mensaje de cobro</h3><p class="mensaje-cobro">${esc(textoCobro(c))}</p>
        <a class="boton tenue" target="_blank" rel="noopener" href="${enlaceCobro(c)}">${icono('whatsapp', 18)}Enviar por WhatsApp</a></div>` : ''}
      <button type="button" data-historial>Ver historial de compras</button></div>`;
    f.scrollTop = 0;
    $('[data-editar]', f).addEventListener('click', () => formularioCliente(c, cargar));
    $('[data-cobro]', f)?.addEventListener('click', () => intentar(() => abrirCuentaCobro(c.id, cargar)));
    $('[data-historial]', f).addEventListener('click', () => intentar(() => verCliente(c.id, cargar)));
    $('#form-abono', f)?.addEventListener('submit', (e) => {
      e.preventDefault();
      const datos = leerFormulario(e.target);
      intentar(async () => {
        const r = await api(`/api/clientes/${c.id}/abonos`, { metodo: 'POST', datos });
        avisar(`Abono ${r.numero} de ${cop(datos.valor)} registrado a ${c.nombre}`);
        await cargar();
      });
    });
  };
  let turno = 0;
  const cargar = () => intentar(async () => {
    const mio = ++turno;
    const todos = (await api('/api/clientes?q=' + encodeURIComponent($('#buscar').value))).sort((x, y) => y.saldo - x.saldo || x.nombre.localeCompare(y.nombre, 'es'));
    if (mio !== turno || !$('#sub-clientes')) return;
    const deben = todos.filter((c) => c.saldo > 0);
    const lista = soloDeuda ? deben : todos;
    $('#sub-clientes').innerHTML = `${deben.length} de ${todos.length} con saldo pendiente · por cobrar <strong>${cop(deben.reduce((s, c) => s + c.saldo, 0))}</strong>`;
    $$('[data-deuda]').forEach((b) => { b.setAttribute('aria-pressed', String(!!b.dataset.deuda === soloDeuda)); b.lastElementChild.textContent = b.dataset.deuda ? deben.length : todos.length; });
    $('#lista').innerHTML = lista.length ? `<div class="tabla-contenedor compacta"><table>
      <thead><tr><th>Cliente</th><th class="num">Debe</th><th>Última compra</th><th class="num">Acción</th></tr></thead>
      <tbody>${lista.map((c) => `<tr class="seleccionable" data-id="${c.id}" tabindex="0"><td><div class="producto-celda"><span class="inicial-cliente" aria-hidden="true">${esc(iniciales(c.nombre))}</span><div><strong>${esc(c.nombre)}</strong><span>${esc(c.telefono || 'Sin teléfono')}</span></div></div></td>
        <td class="num"><strong>${c.saldo ? cop(c.saldo) : '—'}</strong></td><td class="oculta suave">${fecha(c.ultimaCompra) || '—'}</td>
        <td class="num">${botonCobro(c) || (c.telefono ? '' : `<button type="button" class="pequeno" data-telefono="${c.id}">Añadir tel.</button>`)}</td></tr>`).join('')}</tbody></table></div>`
      : '<div class="tarjeta vacio">No hay clientes.</div>';
    const buscarCliente = (id) => lista.find((c) => c.id === Number(id));
    const abrir = (id) => {
      clienteElegido = Number(id);
      $$('#lista tr[data-id]').forEach((f) => f.classList.toggle('elegida', Number(f.dataset.id) === clienteElegido));
      if (hayFicha()) ficha(buscarCliente(id)); else intentar(() => verCliente(id, cargar));
    };
    $$('#lista tr[data-id]').forEach((fila) => {
      fila.addEventListener('click', (e) => { if (!e.target.closest('a, button')) abrir(fila.dataset.id); });
      fila.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === fila) abrir(fila.dataset.id); });
    });
    $$('[data-telefono]').forEach((b) => b.addEventListener('click', () => formularioCliente(buscarCliente(b.dataset.telefono), cargar)));
    if (hayFicha()) {
      if (lista.length) abrir(buscarCliente(clienteElegido) ? clienteElegido : lista[0].id);
      else $('#ficha').innerHTML = '<p class="vacio">Sin cliente elegido.</p>';
    }
  });
  let espera;
  $('#buscar').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(cargar, 250); });
  $$('[data-deuda]').forEach((b) => b.addEventListener('click', () => { soloDeuda = !!b.dataset.deuda; cargar(); }));
  $('#btn-cliente').addEventListener('click', () => formularioCliente(null, cargar));
  await cargar();
}

function formularioCliente(c, recargar) {
  const m = abrirModal(c ? 'Editar cliente' : 'Nuevo cliente', `
    <form id="form-cliente" class="campos">
      <label class="ancho">Nombre * <input name="nombre" required value="${esc(c?.nombre)}"></label>
      <label>Teléfono <input name="telefono" type="tel" value="${esc(c?.telefono)}"></label>
      <label>Documento <input name="documento" value="${esc(c?.documento)}"></label>
      <label class="ancho">Dirección <input name="direccion" value="${esc(c?.direccion)}"></label>
      <label>Límite de crédito (opcional) <input name="limiteCredito" type="number" min="0" data-numero value="${c?.limiteCredito ?? ''}"></label>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-cliente">Guardar</button></div>`);
  $('#form-cliente', m).addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      await api(c ? '/api/clientes/' + c.id : '/api/clientes', { metodo: c ? 'PUT' : 'POST', datos: leerFormulario(e.target) });
      cerrarModal();
      avisar('Cliente guardado');
      recargar();
    });
  });
}

async function verCliente(id, recargar) {
  const d = await api('/api/clientes/' + id);
  const c = d.cliente;
  const m = abrirModal(esc(c.nombre), `
    <p class="suave">${[c.telefono, c.documento, c.direccion].filter(Boolean).map(esc).join(' · ') || 'Sin datos de contacto'}${c.limiteCredito ? ' · Límite ' + cop(c.limiteCredito) : ''}</p>
    <div class="indicadores">
      <div class="indicador rosa"><span class="titulo">Saldo pendiente</span><span class="valor">${cop(c.saldo)}</span></div>
      <div class="indicador"><span class="titulo">Compras</span><span class="valor">${d.ventas.filter((v) => v.estado === 'ACTIVA').length}</span><span class="detalle">Última: ${fecha(c.ultimaCompra) || '—'}</span></div>
    </div>
    ${c.saldo ? `<h3 style="margin-top:1em">Registrar abono</h3><p class="suave">Se aplica a las deudas más antiguas primero.</p>${formularioAbono()}` : ''}
    <h3 style="margin-top:1em">Historial de compras</h3>
    <div class="tabla-contenedor"><table><thead><tr><th>Venta</th><th>Fecha</th><th class="num">Total</th><th class="num">Descuentos</th><th class="num">Saldo</th><th></th></tr></thead><tbody>
      ${d.ventas.map((v) => `<tr class="${v.estado === 'ANULADA' ? 'inactivo' : ''}"><td>${v.numero}${v.estado === 'ANULADA' ? ' (anulada)' : ''}</td><td>${fechaHora(v.fechaHora)}</td><td class="num">${cop(v.total)}</td>
        <td class="num">${cop(v.descuentoGlobal + v.items.reduce((s, i) => s + i.descuento, 0))}</td><td class="num">${v.saldo ? cop(v.saldo) : '—'}</td><td class="fila"><button class="pequeno" data-venta="${v.id}">Ver</button></td></tr>`).join('') || '<tr><td colspan="6" class="vacio">Sin compras</td></tr>'}
    </tbody></table></div>
    <h3 style="margin-top:1em">Pagos y abonos</h3>
    ${tablaPagos(d.pagos)}
    <div class="modal-pie">${c.saldo ? '<button type="button" data-cobro>Cuenta de cobro</button>' : ''}${c.telefono ? `<a class="boton" target="_blank" rel="noopener" href="${c.saldo ? enlaceCobro(c) : 'https://wa.me/' + telWa(c.telefono)}">${c.saldo ? 'Cobrar por WhatsApp' : 'WhatsApp'}</a>` : ''}<button class="primario" data-cerrar>Cerrar</button></div>`, { grande: true });
  $('[data-cobro]', m)?.addEventListener('click', () => intentar(() => abrirCuentaCobro(id, recargar)));
  $('#form-abono', m)?.addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      const r = await api(`/api/clientes/${id}/abonos`, { metodo: 'POST', datos: leerFormulario(e.target) });
      avisar(`Abono ${r.numero} registrado`);
      recargar();
      verCliente(id, recargar);
    });
  });
  $$('[data-venta]', m).forEach((b) => b.addEventListener('click', () => intentar(() => verVenta(b.dataset.venta, () => verCliente(id, recargar)))));
}

// =====================================================================
// PEDIDOS DEL CATALOGO
// =====================================================================

const ESTADOS = {
  PENDIENTE: ['Pendiente', 'bajo'], CONFIRMADO: ['Confirmado', 'ok'], EN_PREPARACION: ['En preparación', 'ok'],
  LISTO: ['Listo para entrega', 'ok'], ENTREGADO: ['Entregado', 'neutra'], CANCELADO: ['Cancelado', 'neutra'],
};
const SIGUIENTE = { PENDIENTE: 'CONFIRMADO', CONFIRMADO: 'EN_PREPARACION', EN_PREPARACION: 'LISTO', LISTO: 'ENTREGADO' };
const FORMAS_PAGO = { ANTICIPADO: 'Pago anticipado por transferencia o Nequi', CONTRA_ENTREGA: 'Paga al recibir o recoger' };

async function pedidos() {
  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Pedidos del catálogo</h1><p class="sub">Los pedidos pendientes reservan existencias. Al confirmar se crea la venta; al cancelar se liberan las unidades.</p></div>
    </header>
    <div class="chips" role="group" aria-label="Filtrar pedidos">
      <button type="button" class="chip" data-filtro="activos" aria-pressed="true">En curso</button>
      <button type="button" class="chip" data-filtro="PENDIENTE" aria-pressed="false">Pendientes</button>
      <button type="button" class="chip" data-filtro="por-cobrar" aria-pressed="false">Por cobrar</button>
      <button type="button" class="chip" data-filtro="todos" aria-pressed="false">Todos</button>
    </div>
    <div id="lista" class="lista-pedidos"></div>`;
  let filtro = 'activos';
  const cargar = () => intentar(async () => {
    const lista = (await api('/api/pedidos')).filter((p) => filtro === 'todos' || (filtro === 'por-cobrar' ? p.saldo > 0 : filtro === 'activos' ? !['ENTREGADO', 'CANCELADO'].includes(p.estado) : p.estado === filtro)).sort((a, b) => b.demorado - a.demorado); // los demorados primero
    $('#lista').innerHTML = lista.map((p) => `<article class="tarjeta pedido-tarjeta">
      <div class="fila"><strong style="font-size:1.05rem">${p.numero}</strong><span class="espacio"></span><span class="etiqueta ${ESTADOS[p.estado][1]}">${ESTADOS[p.estado][0]}</span></div>
      <div class="suave">${fechaHora(p.fechaHora)}</div>
      ${p.demorado ? '<div class="texto-aviso"><strong>Más de 24 horas sin confirmar</strong></div>' : ''}
      <div><strong>${esc(p.nombreCliente)}</strong> · ${esc(p.telefono)}</div>
      <div>${p.tipoEntrega === 'DOMICILIO' ? 'Domicilio: ' + esc(p.direccion) : 'Recoge en tienda'}</div>
      ${p.formaPago ? `<div class="suave">${FORMAS_PAGO[p.formaPago]}</div>` : ''}
      <ul>${p.items.map((i) => `<li>${i.cantidad} × ${esc(i.productoNombre)} — ${cop(i.total)}</li>`).join('')}</ul>
      ${p.costoDomicilio ? `<div class="suave">Domicilio ${cop(p.costoDomicilio)}</div>` : ''}
      ${p.observaciones ? `<div class="suave">“${esc(p.observaciones)}”</div>` : ''}
      <div class="fila"><span class="cifra" style="font-size:1.6rem">${cop(p.total)}</span><span class="espacio"></span>${p.ventaNumero ? `<button class="pequeno" data-venta="${p.ventaId}">${p.ventaNumero}</button>` : ''}</div>
      ${pagoPedido(p)}
      <div class="fila">
        ${SIGUIENTE[p.estado] ? `<button class="primario pequeno" data-estado="${SIGUIENTE[p.estado]}" data-id="${p.id}">${p.estado === 'PENDIENTE' ? 'Confirmar' : 'Marcar: ' + ESTADOS[SIGUIENTE[p.estado]][0]}</button>` : ''}
        ${p.saldo > 0 ? `<button class="pequeno" data-cobrar="${p.id}">Registrar pago</button>` : ''}
        ${!['ENTREGADO', 'CANCELADO'].includes(p.estado) ? `<button class="pequeno peligro" data-estado="CANCELADO" data-id="${p.id}">Cancelar</button>` : ''}
        <a class="boton pequeno" target="_blank" rel="noopener" href="https://wa.me/${telWa(p.telefono)}?text=${encodeURIComponent(`Hola ${p.nombreCliente}, te escribimos de ${negocio.nombreNegocio} sobre tu pedido ${p.numero}.`)}">WhatsApp</a>
      </div></article>`).join('') || '<div class="tarjeta vacio">No hay pedidos.</div>';
    $$('[data-estado]').forEach((b) => b.addEventListener('click', () => cambiarEstadoPedido(lista.find((p) => p.id === Number(b.dataset.id)), b.dataset.estado, cargar)));
    $$('[data-cobrar]').forEach((b) => b.addEventListener('click', () => pedirPago(lista.find((p) => p.id === Number(b.dataset.cobrar)), null, cargar)));
    $$('[data-venta]').forEach((b) => b.addEventListener('click', () => intentar(() => verVenta(b.dataset.venta, cargar))));
  });
  $$('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
    filtro = b.dataset.filtro;
    $$('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    cargar();
  }));
  await cargar();
}

/** Linea de la tarjeta: cuanto ha pagado el cliente y cuanto falta. */
function pagoPedido(p) {
  if (!p.ventaNumero) return '';
  if (p.estado === 'CANCELADO') return p.pagado ? `<div class="suave">Había pagado ${cop(p.pagado)}</div>` : '';
  if (!p.saldo) return p.pagado >= p.total ? '<div><span class="etiqueta ok">Pagado</span></div>' : '<div class="suave">Venta anulada</div>';
  return `<div><span class="etiqueta bajo">Por cobrar ${cop(p.saldo)}</span>${p.pagado ? ` <span class="suave">ya pagó ${cop(p.pagado)}</span>` : ''}</div>`;
}

function cambiarEstadoPedido(p, estado, recargar) {
  if (estado === 'CANCELADO') {
    if (!confirm(`¿Cancelar el pedido ${p.numero}?${p.ventaNumero ? ' La venta ' + p.ventaNumero + ' se anulará y las unidades volverán al inventario.' : ''}${p.pagado ? ` El cliente ya pagó ${cop(p.pagado)}: acuerda con él la devolución.` : ''}`)) return;
  } else if (estado === 'CONFIRMADO' || (estado === 'ENTREGADO' && p.saldo > 0)) {
    pedirPago(p, estado, recargar);
    return;
  }
  guardarEstadoPedido(p, estado, null, recargar);
}

/** Pregunta cuanto pago el cliente: al confirmar, al entregar o con «Registrar pago» (estado null). */
function pedirPago(p, estado, recargar) {
  const falta = p.ventaNumero ? p.saldo : p.total;
  const confirmar = estado === 'CONFIRMADO';
  const anticipado = confirmar && p.formaPago === 'ANTICIPADO';
  const opciones = [...(estado ? [['NO', confirmar ? 'Aún no' : 'No, queda debiendo']] : []), ['TODO', confirmar ? 'Sí, todo' : 'Todo lo que falta'], ['PARTE', 'Una parte']];
  const m = abrirModal(confirmar ? 'Confirmar pedido ' + p.numero : estado ? 'Entregar pedido ' + p.numero : 'Registrar pago de ' + p.numero, `
    <form id="form-pago-pedido" style="display:flex;flex-direction:column;gap:16px">
      <div><span class="suave">${esc(p.nombreCliente)} · ${p.pagado ? `ya pagó ${cop(p.pagado)}, falta` : 'total'}</span><div class="cifra-media" style="font-size:30px">${cop(falta)}</div></div>
      ${anticipado ? '<div class="aviso-caja"><span>El cliente eligió <strong>pago anticipado</strong>. Revisa que el dinero haya llegado antes de marcarlo como pagado.</span></div>' : ''}
      <fieldset class="opciones"><legend>${confirmar ? '¿El cliente ya pagó?' : '¿Cuánto pagó?'}</legend>${pastillas('cuanto', opciones, confirmar ? 'NO' : 'TODO')}</fieldset>
      <label id="campo-valor">Valor que pagó <input type="number" name="valor" min="1" max="${falta}" data-numero></label>
      <fieldset class="opciones" id="campo-metodo"><legend>¿Cómo pagó?</legend>${pastillas('metodo', Object.entries(METODOS), anticipado ? '' : 'EFECTIVO')}</fieldset>
      <p class="suave" id="resumen-pago" style="margin:0" aria-live="polite"></p>
    </form>
    <div class="modal-pie"><button data-cerrar>Volver</button><button class="primario" form="form-pago-pedido" id="guardar-pago"></button></div>`);
  const form = $('#form-pago-pedido', m);
  const elegido = (nombre) => form.querySelector(`[name=${nombre}]:checked`)?.value;
  const valor = () => ({ NO: 0, TODO: falta, PARTE: Number(form.valor.value || 0) })[elegido('cuanto')];
  const refrescar = () => {
    const v = valor();
    const parte = elegido('cuanto') === 'PARTE';
    $('#campo-valor', m).hidden = !parte;
    form.valor.disabled = !parte;
    form.valor.required = parte;
    $('#campo-metodo', m).hidden = elegido('cuanto') === 'NO';
    $('#resumen-pago', m).textContent = v >= falta ? 'El pedido queda pagado.' : `Queda debiendo ${cop(falta - v)}. Aparecerá en Por cobrar.`;
    $('#guardar-pago', m).textContent = (confirmar ? 'Confirmar' : estado ? 'Entregar' : 'Registrar') + (v ? `${estado ? ' y registrar' : ''} ${cop(Math.min(v, falta))}` : estado ? ' sin pago' : ' pago');
  };
  form.addEventListener('input', refrescar);
  form.addEventListener('change', refrescar);
  refrescar();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = valor();
    if (v && !elegido('metodo')) return avisar('Escoge cómo pagó el cliente', 'error');
    const pago = v ? { valor: v, metodo: elegido('metodo') } : null;
    if (estado) return guardarEstadoPedido(p, estado, pago, recargar);
    intentar(async () => {
      await api(`/api/ventas/${p.ventaId}/pagos`, { metodo: 'POST', datos: pago });
      cerrarModal();
      avisar(`Pago de ${cop(v)} registrado en el pedido ${p.numero}`);
      recargar();
    });
  });
}

function guardarEstadoPedido(p, estado, pago, recargar) {
  intentar(async () => {
    const actualizado = await api(`/api/pedidos/${p.id}/estado`, { metodo: 'POST', datos: { estado, pago } });
    cerrarModal();
    avisar(`Pedido ${p.numero}: ${ESTADOS[estado][0]}${pago ? ` · pago de ${cop(pago.valor)} registrado` : ''}`);
    recargar();
    actualizarContadorPedidos();
    if (estado === 'CONFIRMADO') {
      const cuenta = !pago ? '' : actualizado.saldo ? ` Recibimos ${cop(pago.valor)}; quedan por pagar ${cop(actualizado.saldo)}.` : ' Ya recibimos tu pago, ¡gracias!';
      const texto = `Hola ${p.nombreCliente}, ¡tu pedido ${p.numero} de ${negocio.nombreNegocio} fue confirmado! Total: ${cop(p.total)}.${cuenta} Coordinemos la fecha y hora de ${p.tipoEntrega === 'DOMICILIO' ? 'entrega' : 'recogida'}.`;
      abrirModal('Pedido confirmado', `<p>Se creó la venta <strong>${actualizado.ventaNumero}</strong>${pago ? ` con un pago de <strong>${cop(pago.valor)}</strong>` : ''}. Avísale al cliente por WhatsApp:</p>
        <div class="modal-pie"><button data-cerrar>Ahora no</button><a class="boton primario" target="_blank" rel="noopener" href="https://wa.me/${telWa(p.telefono)}?text=${encodeURIComponent(texto)}">Enviar confirmación por WhatsApp</a></div>`);
    }
  });
}

// =====================================================================
// GASTOS Y RETIROS (gastos generales, retiros del negocio y gastos que se repiten)
// =====================================================================

const FRECUENCIAS = { SEMANAL: 'Semanal', QUINCENAL: 'Quincenal (cada 15 días)', MENSUAL: 'Mensual', TRIMESTRAL: 'Trimestral', ANUAL: 'Anual' };
const metodoTexto = (m) => METODOS[m] || '—';

async function gastos() {
  let mes = hoyISO().slice(0, 7);
  try { mes = sessionStorage.getItem('gastos-mes') || mes; } catch { /* sin almacenamiento */ }
  let filtro = 'todos';

  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Gastos y retiros</h1><p class="sub">Lo que sale del negocio cada mes</p></div>
      <div class="acciones">
        <button type="button" id="btn-retiro">${icono('salir', 18)}Registrar retiro</button>
        <button type="button" class="primario" id="btn-gasto">${icono('mas', 18)}Registrar gasto</button>
      </div>
    </header>
    <div class="mes-gastos"><button type="button" class="icono" data-mes="-1" aria-label="Mes anterior">${icono('izquierda')}</button><input type="month" id="gastos-mes" value="${mes}" aria-label="Mes"><button type="button" class="icono" data-mes="1" aria-label="Mes siguiente">${icono('derecha')}</button></div>
    <div id="gastos-contenido" class="pila"><p class="suave">Cargando…</p></div>`;

  const cargar = () => intentar(async () => {
    mes = $('#gastos-mes').value || hoyISO().slice(0, 7);
    try { sessionStorage.setItem('gastos-mes', mes); } catch { /* sin almacenamiento */ }
    const [a, m] = mes.split('-').map(Number);
    const desde = `${mes}-01`;
    const hasta = isoLocal(new Date(a, m, 0)); // ultimo dia del mes
    const generacion = generacionVista;
    const pedido = mes;
    const [d, reporte] = await Promise.all([api(`/api/gastos?desde=${desde}&hasta=${hasta}`), api('/api/reportes?' + paramsReporte({ desde, hasta, agrupar: 'MES' }))]);
    if (generacion !== generacionVista || pedido !== mes) return;
    const nombreMes = fechaLocal(desde).toLocaleDateString('es-CO', { month: 'long' });
    const acciones = (tipo, id) => `<button class="pequeno" data-editar-${tipo}="${id}">Editar</button> <button class="pequeno peligro" data-borrar-${tipo}="${id}">Eliminar</button>`;
    const dia = (iso) => fecha(iso + 'T00:00');
    const filas = [
      ...d.pendientes.map((g) => ({ tipo: 'pendiente', orden: '9' + g.fecha, titulo: g.concepto, detalle: 'Por pagar' + (g.recurrenteId ? ' · se repite' : ''), estado: etiquetaVencimiento(g.fecha, g.valor), valor: g.valor,
        acciones: `<button class="pequeno primario" data-pagar="${g.id}">Pagar</button> ${acciones('gasto', g.id)}` })),
      ...d.gastos.map((g) => ({ tipo: 'gasto', orden: g.fechaPago, titulo: g.concepto, detalle: 'Gasto · ' + metodoTexto(g.metodo), estado: dia(g.fechaPago), valor: g.valor, acciones: acciones('gasto', g.id) })),
      ...d.retiros.map((r) => ({ tipo: 'retiro', orden: r.fecha, titulo: r.motivo, detalle: 'Retiro · ' + metodoTexto(r.metodo), estado: dia(r.fecha), valor: r.valor, acciones: acciones('retiro', r.id) })),
    ].sort((x, y) => y.orden.localeCompare(x.orden));
    const ideas = [['Arriendo', 'tienda'], ['Internet', 'repetir'], ['Plan del celular', 'telefono']].filter(([x]) => !d.recurrentes.some((r) => normalizar(r.concepto).includes(normalizar(x))));

    $('#gastos-contenido').innerHTML = `
      <section class="destacada resumen-gastos" aria-label="Resumen del mes">
        <div><h2 class="rotulo">Utilidad después de gastos</h2><div class="cifra-grande" style="font-size:44px">${cop(reporte.resumen.utilidadNeta)}</div></div>
        <span class="rotulo-cifra">Gastos pagados<strong class="cifra-media">${cop(d.totalGastos)}</strong></span>
        <span class="rotulo-cifra">Retiros<strong class="cifra-media">${cop(d.totalRetiros)}</strong></span>
        <span class="rotulo-cifra">Por pagar<strong class="cifra-media">${cop(d.totalPendiente)}</strong></span>
      </section>
      <div class="filas">
        <section class="tarjeta grande">
          <h2>Movimientos de ${nombreMes}</h2>
          <div class="chips" role="group" aria-label="Qué movimientos ver" style="margin-bottom:12px">${[['todos', 'Todos'], ['gasto', 'Gastos'], ['retiro', 'Retiros'], ['pendiente', 'Por pagar']].map(([v, t]) => `<button type="button" class="chip" data-movimiento="${v}">${t}</button>`).join('')}</div>
          <div id="movimientos-mes"></div>
        </section>
        <section class="tarjeta chica">
          <h2>Gastos que se repiten</h2>
          <p class="suave" style="margin:-4px 0 12px">Te avisamos tres días antes de cada fecha.${d.recurrentes.length ? '' : ' Empieza con uno de estos:'}</p>
          ${d.recurrentes.map((r) => `<div class="renglones" style="border-top:1px solid var(--linea);padding:10px 0"><div><span style="color:var(--texto);font-weight:600">${esc(r.concepto)}</span><span>${cop(r.valor)}</span></div>
            <small class="suave">${FRECUENCIAS[r.frecuencia]} · ${r.activo ? 'próximo ' + dia(r.proximaFecha) : 'pausado'}</small><div style="justify-content:flex-start">${acciones('recurrente', r.id)}</div></div>`).join('')}
          <div class="lista-acciones">${ideas.map(([x, ic]) => `<button type="button" data-idea="${x}">${icono(ic)}${x}${icono('mas', 18).replace('icono-svg', 'icono-svg fin')}</button>`).join('')}
            <button type="button" data-idea="">${icono('mas')}Otro gasto fijo</button></div>
        </section>
      </div>`;

    const todosGastos = [...d.pendientes, ...d.gastos];
    const dibujarFilas = () => {
      $$('[data-movimiento]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.movimiento === filtro)));
      const lista = filas.filter((f) => filtro === 'todos' || f.tipo === filtro);
      $('#movimientos-mes').innerHTML = lista.length ? `<div class="tabla-contenedor"><table><thead><tr><th>Concepto</th><th>Fecha</th><th class="num">Valor</th><th></th></tr></thead>
        <tbody>${lista.map((f) => `<tr><td><strong>${esc(f.titulo)}</strong><br><span class="suave">${f.detalle}</span></td><td>${f.estado}</td><td class="num"><strong>${cop(f.valor)}</strong></td><td class="fila fin">${f.acciones}</td></tr>`).join('')}</tbody></table></div>`
        : filas.length ? '<p class="vacio">No hay movimientos de este tipo.</p>'
          : `<div class="sin-datos"><span class="redondo">${icono('cartera')}</span><h3>Aún no hay movimientos en ${nombreMes}</h3><p class="suave">Si pagaste arriendo, transporte o publicidad, regístralo para que la utilidad sea la real.</p><button type="button" class="tenue" id="primer-gasto">Registrar el primer gasto</button></div>`;
      $('#primer-gasto')?.addEventListener('click', () => formularioGasto(null, cargar));
      $$('[data-pagar]').forEach((b) => b.addEventListener('click', () => pagarGasto(todosGastos.find((g) => g.id === Number(b.dataset.pagar)), cargar)));
      $$('[data-editar-gasto]').forEach((b) => b.addEventListener('click', () => formularioGasto(todosGastos.find((g) => g.id === Number(b.dataset.editarGasto)), cargar)));
      $$('[data-borrar-gasto]').forEach((b) => b.addEventListener('click', () => {
        const g = todosGastos.find((x) => x.id === Number(b.dataset.borrarGasto));
        if (confirm(`¿Eliminar el gasto «${g.concepto}» por ${cop(g.valor)}?`)) borrar('/api/gastos/' + g.id, 'Gasto eliminado', cargar);
      }));
      $$('[data-editar-retiro]').forEach((b) => b.addEventListener('click', () => formularioRetiro(d.retiros.find((r) => r.id === Number(b.dataset.editarRetiro)), cargar)));
      $$('[data-borrar-retiro]').forEach((b) => b.addEventListener('click', () => {
        const r = d.retiros.find((x) => x.id === Number(b.dataset.borrarRetiro));
        if (confirm(`¿Eliminar el retiro «${r.motivo}» por ${cop(r.valor)}?`)) borrar('/api/retiros/' + r.id, 'Retiro eliminado', cargar);
      }));
    };
    $$('[data-movimiento]').forEach((b) => b.addEventListener('click', () => { filtro = b.dataset.movimiento; dibujarFilas(); }));
    dibujarFilas();
    $$('[data-editar-recurrente]').forEach((b) => b.addEventListener('click', () => formularioRecurrente(d.recurrentes.find((r) => r.id === Number(b.dataset.editarRecurrente)), cargar)));
    $$('[data-borrar-recurrente]').forEach((b) => b.addEventListener('click', () => {
      const r = d.recurrentes.find((x) => x.id === Number(b.dataset.borrarRecurrente));
      if (confirm(`¿Dejar de repetir «${r.concepto}»? Los gastos que ya se crearon (pagados o pendientes) se conservan.`)) borrar('/api/gastos-recurrentes/' + r.id, 'Ya no se repite', cargar);
    }));
    $$('[data-idea]').forEach((b) => b.addEventListener('click', () => formularioRecurrente(null, cargar, b.dataset.idea)));
  });

  $('#gastos-mes').addEventListener('change', cargar);
  $$('[data-mes]').forEach((b) => b.addEventListener('click', () => {
    const [a, m] = mes.split('-').map(Number);
    $('#gastos-mes').value = isoLocal(new Date(a, m - 1 + Number(b.dataset.mes), 1)).slice(0, 7);
    cargar();
  }));
  $('#btn-gasto').addEventListener('click', () => formularioGasto(null, cargar));
  $('#btn-retiro').addEventListener('click', () => formularioRetiro(null, cargar));
  await cargar();
}

function borrar(url, mensaje, recargar) {
  intentar(async () => {
    await api(url, { metodo: 'DELETE' });
    avisar(mensaje);
    recargar();
  });
}

/** Guarda un formulario de la ventana con POST (nuevo) o PUT (editar). */
function guardarFormulario(m, idForm, url, editando, mensaje, recargar, preparar = (d) => d) {
  $('#' + idForm, m).addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      await api(url, { metodo: editando ? 'PUT' : 'POST', datos: preparar(leerFormulario(e.target)) });
      cerrarModal();
      avisar(mensaje);
      recargar();
    });
  });
}

function formularioGasto(g, recargar) {
  const pagado = g ? g.pagado : true;
  const m = abrirModal(g ? 'Editar gasto' : 'Nuevo gasto', `
    <form id="form-gasto" class="campos">
      <label class="ancho">Concepto * <input name="concepto" required maxlength="200" value="${esc(g?.concepto)}" placeholder="Ej.: Bolsas de empaque, transporte, publicidad"></label>
      <label>Valor (COP) * <input name="valor" type="number" min="1" step="1" required data-numero value="${g?.valor ?? ''}"></label>
      <fieldset class="opciones parejo ancho"><legend>Estado</legend>${pastillas('estado', [['PAGADO', 'Ya lo pagué'], ['PENDIENTE', 'Pendiente de pago']], pagado ? 'PAGADO' : 'PENDIENTE')}</fieldset>
      <label><span id="texto-fecha">${pagado ? 'Fecha *' : 'Vence el *'}</span><input name="fecha" type="date" required value="${g?.fecha || hoyISO()}"></label>
      <fieldset class="opciones ancho" id="metodo-gasto" ${pagado ? '' : 'hidden'}><legend>Método de pago</legend>${pastillas('metodo', Object.entries(METODOS), g?.metodo || 'EFECTIVO')}</fieldset>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-gasto">Guardar</button></div>`);
  $$('input[name="estado"]', m).forEach((r) => r.addEventListener('change', () => {
    const esPagado = $('input[name="estado"]:checked', m).value === 'PAGADO';
    $('#texto-fecha', m).textContent = esPagado ? 'Fecha *' : 'Vence el *';
    $('#metodo-gasto', m).hidden = !esPagado;
  }));
  guardarFormulario(m, 'form-gasto', g ? '/api/gastos/' + g.id : '/api/gastos', !!g, 'Gasto guardado', recargar, (d) => ({
    fecha: d.fecha, concepto: d.concepto, valor: d.valor, pagado: d.estado === 'PAGADO', metodo: d.estado === 'PAGADO' ? d.metodo : null,
  }));
}

function pagarGasto(g, recargar) {
  const m = abrirModal('Pagar gasto', `
    <form id="form-pagar" class="campos">
      <p class="ancho" style="margin:0"><strong>${esc(g.concepto)}</strong> · ${cop(g.valor)}</p>
      <label>Fecha de pago * <input name="fechaPago" type="date" required value="${hoyISO()}"></label>
      <fieldset class="opciones ancho"><legend>Método de pago</legend>${pastillas('metodo', Object.entries(METODOS), 'EFECTIVO')}</fieldset>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-pagar">Marcar como pagado</button></div>`);
  $('#form-pagar', m).addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      await api(`/api/gastos/${g.id}/pagar`, { metodo: 'POST', datos: leerFormulario(e.target) });
      cerrarModal();
      avisar('Gasto pagado');
      recargar();
    });
  });
}

function formularioRetiro(r, recargar) {
  const m = abrirModal(r ? 'Editar retiro' : 'Nuevo retiro', `
    <form id="form-retiro" class="campos">
      <p class="ancho suave" style="margin:0;font-size:14px">Plata que sacas del negocio para uso personal. No se resta como gasto: se muestra aparte.</p>
      <label class="ancho">Motivo * <input name="motivo" required maxlength="200" value="${esc(r?.motivo)}" placeholder="Ej.: Pago personal, mercado"></label>
      <label>Valor (COP) * <input name="valor" type="number" min="1" step="1" required data-numero value="${r?.valor ?? ''}"></label>
      <label>Fecha * <input name="fecha" type="date" required value="${r?.fecha || hoyISO()}"></label>
      <fieldset class="opciones ancho"><legend>Método</legend>${pastillas('metodo', Object.entries(METODOS), r?.metodo || 'EFECTIVO')}</fieldset>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-retiro">Guardar</button></div>`);
  guardarFormulario(m, 'form-retiro', r ? '/api/retiros/' + r.id : '/api/retiros', !!r, 'Retiro guardado', recargar);
}

function formularioRecurrente(r, recargar, concepto = '') {
  const m = abrirModal(r ? 'Editar gasto que se repite' : 'Nuevo gasto que se repite', `
    <form id="form-recurrente" class="campos">
      <label class="ancho">Concepto * <input name="concepto" required maxlength="200" value="${esc(r?.concepto ?? concepto)}" placeholder="Ej.: Arriendo del local, internet"></label>
      <label>Valor (COP) * <input name="valor" type="number" min="1" step="1" required data-numero value="${r?.valor ?? ''}"></label>
      <label>Se repite <select name="frecuencia">${Object.entries(FRECUENCIAS).map(([v, t]) => `<option value="${v}" ${v === (r?.frecuencia || 'MENSUAL') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Próxima fecha de pago * <input name="proximaFecha" type="date" required min="${hoyISO()}" value="${r && r.proximaFecha >= hoyISO() ? r.proximaFecha : ''}"></label>
      ${r ? `<label class="check ancho"><input type="checkbox" name="activo" ${r.activo ? 'checked' : ''}> Activo (si lo quitas, se pausa y no crea más pendientes)</label>` : ''}
      <p class="ancho suave" style="margin:0;font-size:13px">Tres días antes de cada fecha se crea el gasto como pendiente. Al pagarlo, lo marcas con el botón «Pagar».</p>
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-recurrente">Guardar</button></div>`);
  guardarFormulario(m, 'form-recurrente', r ? '/api/gastos-recurrentes/' + r.id : '/api/gastos-recurrentes', !!r, 'Gasto que se repite guardado', recargar,
    (d) => ({ ...d, activo: r ? d.activo : true }));
}

// =====================================================================
// REPORTES (ventas, utilidad y compras por periodo; rankings; Excel, PDF y WhatsApp)
// =====================================================================

/** Fecha local a texto AAAA-MM-DD (sin pasar por UTC, que cambiaria el dia de noche). */
const isoLocal = (d) => d.toLocaleDateString('en-CA');
/** Texto AAAA-MM-DD a fecha local. */
const fechaLocal = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (iso, dias) => { const d = fechaLocal(iso); d.setDate(d.getDate() + dias); return isoLocal(d); };
const sumarAnios = (iso, anios) => { const d = fechaLocal(iso); d.setFullYear(d.getFullYear() + anios); return isoLocal(d); };
const diasEntre = (a, b) => Math.round((fechaLocal(b) - fechaLocal(a)) / 86400000) + 1;
const fechaTexto = (iso, conAnio = true) => fechaLocal(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', ...(conAnio ? { year: 'numeric' } : {}) }).replace('.', '');
const rangoTexto = (desde, hasta) => desde === hasta ? fechaTexto(desde)
  : fechaTexto(desde, desde.slice(0, 4) !== hasta.slice(0, 4)) + ' – ' + fechaTexto(hasta);

const PERIODOS_REPORTE = {
  hoy: 'Hoy', semana: 'Esta semana', mes: 'Este mes', 'mes-pasado': 'Mes pasado',
  '7': 'Últimos 7 días', '30': 'Últimos 30 días', anio: 'Este año', otro: 'Otras fechas',
};

/** Fechas de cada periodo rapido y su comparacion natural ("este mes" contra los mismos dias del mes anterior). */
function fechasPeriodo(clave) {
  const hoy = hoyISO();
  const d = fechaLocal(hoy);
  const primeroMes = isoLocal(new Date(d.getFullYear(), d.getMonth(), 1));
  switch (clave) {
    case 'hoy': return { desde: hoy, hasta: hoy };
    case 'semana': return { desde: sumarDias(hoy, -((d.getDay() + 6) % 7)), hasta: hoy };
    case 'mes': {
      const ini = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      const fin = new Date(d.getFullYear(), d.getMonth(), 0); // ultimo dia del mes anterior
      return { desde: primeroMes, hasta: hoy, compDesde: isoLocal(ini), compHasta: isoLocal(new Date(ini.getFullYear(), ini.getMonth(), Math.min(d.getDate(), fin.getDate()))) };
    }
    case 'mes-pasado': {
      const ini = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      return { desde: isoLocal(ini), hasta: sumarDias(primeroMes, -1),
        compDesde: isoLocal(new Date(d.getFullYear(), d.getMonth() - 2, 1)), compHasta: isoLocal(new Date(d.getFullYear(), d.getMonth() - 1, 0)) };
    }
    case '7': return { desde: sumarDias(hoy, -6), hasta: hoy };
    case '30': return { desde: sumarDias(hoy, -29), hasta: hoy };
    case 'anio': return { desde: `${d.getFullYear()}-01-01`, hasta: hoy, compDesde: `${d.getFullYear() - 1}-01-01`, compHasta: sumarAnios(hoy, -1) };
    default: return null;
  }
}

/** Agrupacion que se lee bien segun la cantidad de dias. */
const agruparSugerido = (desde, hasta) => { const n = diasEntre(desde, hasta); return n <= 31 ? 'DIA' : n <= 120 ? 'SEMANA' : 'MES'; };

/** Variacion entre dos valores, como texto con flecha y color. */
function variacion(actual, anterior) {
  if (!anterior) return actual ? { texto: 'nuevo', clase: actual > 0 ? 'sube' : 'baja', pct: null } : { texto: 'sin cambio', clase: '', pct: 0 };
  const pct = Math.round((actual - anterior) * 100 / Math.abs(anterior));
  return { texto: (pct > 0 ? '▲ ' : pct < 0 ? '▼ ' : '') + Math.abs(pct) + ' %', clase: pct > 0 ? 'sube' : pct < 0 ? 'baja' : '', pct };
}

/** Parametros del reporte para la API, el Excel y la pagina para PDF. */
const paramsReporte = (f) => new URLSearchParams(Object.entries(f).filter(([, v]) => v));

async function reportes() {
  const guardado = (() => { try { return JSON.parse(sessionStorage.getItem('reporte') || 'null'); } catch { return null; } })();
  let filtro = guardado || { periodo: 'mes', ...fechasPeriodo('mes'), agrupar: 'DIA', comparar: 'anterior' };

  vista().innerHTML = `
    <header class="cabecera">
      <div><h1>Reportes</h1><p class="sub">Cómo va el negocio y qué se vende más</p></div>
      <div class="acciones">
        <button type="button" id="rep-excel">${icono('archivo', 18)}Excel</button>
        <button type="button" id="rep-pdf">${icono('archivo', 18)}PDF</button>
        <button type="button" id="rep-wa">${icono('whatsapp', 18)}WhatsApp</button>
      </div>
    </header>
    <div class="barra">
      <label>Periodo <select id="rep-periodo">${Object.entries(PERIODOS_REPORTE).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
      <label>Desde <input type="date" id="rep-desde"></label>
      <label>Hasta <input type="date" id="rep-hasta"></label>
      <label>Ver por <select id="rep-agrupar"><option value="DIA">Día</option><option value="SEMANA">Semana</option><option value="MES">Mes</option></select></label>
      <label>Comparar con <select id="rep-comparar"><option value="anterior">Periodo anterior</option><option value="anio">Mismo periodo del año pasado</option></select></label>
    </div>
    <div id="rep-contenido" style="display:flex;flex-direction:column;gap:20px"><p class="suave">Cargando…</p></div>`;

  const poner = () => {
    $('#rep-periodo').value = filtro.periodo;
    $('#rep-desde').value = filtro.desde;
    $('#rep-hasta').value = filtro.hasta;
    $('#rep-agrupar').value = filtro.agrupar;
    $('#rep-comparar').value = filtro.comparar;
  };
  /** Lo que se envia al servidor: fechas, agrupacion y, si aplica, con que fechas comparar. */
  const consulta = () => {
    const { desde, hasta, agrupar } = filtro;
    let compDesde = filtro.compDesde;
    let compHasta = filtro.compHasta;
    if (filtro.comparar === 'anio') { compDesde = sumarAnios(desde, -1); compHasta = sumarAnios(hasta, -1); }
    return { desde, hasta, agrupar, compDesde, compHasta };
  };

  let datos = null;
  const cargar = () => intentar(async () => {
    try { sessionStorage.setItem('reporte', JSON.stringify(filtro)); } catch { /* sin almacenamiento: no pasa nada */ }
    const generacion = generacionVista;
    const r = await api('/api/reportes?' + paramsReporte(consulta()));
    if (generacion !== generacionVista) return; // el usuario ya se fue a otra vista
    datos = r;
    dibujarReporte(r, filtro.comparar === 'anio' ? 'el mismo periodo del año pasado' : 'el periodo anterior');
  });

  poner();
  $('#rep-periodo').addEventListener('change', () => {
    const fechas = fechasPeriodo($('#rep-periodo').value);
    filtro = { ...filtro, periodo: $('#rep-periodo').value, compDesde: null, compHasta: null };
    if (fechas) { Object.assign(filtro, fechas); filtro.agrupar = agruparSugerido(filtro.desde, filtro.hasta); }
    poner();
    cargar();
  });
  ['rep-desde', 'rep-hasta'].forEach((id) => $('#' + id).addEventListener('change', () => {
    const desde = $('#rep-desde').value;
    const hasta = $('#rep-hasta').value;
    if (!desde || !hasta) return;
    filtro = { ...filtro, periodo: 'otro', desde, hasta, compDesde: null, compHasta: null, agrupar: agruparSugerido(desde, hasta) };
    poner();
    cargar();
  }));
  $('#rep-agrupar').addEventListener('change', () => { filtro.agrupar = $('#rep-agrupar').value; cargar(); });
  $('#rep-comparar').addEventListener('change', () => { filtro.comparar = $('#rep-comparar').value; cargar(); });

  $('#rep-excel').addEventListener('click', () => intentar(async () => {
    const respuesta = await fetch('/api/reportes/excel?' + paramsReporte(consulta()));
    if (!respuesta.ok) throw new Error((await respuesta.json().catch(() => ({}))).mensaje || 'No se pudo generar el Excel.');
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(await respuesta.blob());
    enlace.download = `reporte-${filtro.desde}-al-${filtro.hasta}.xlsx`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
  }));
  $('#rep-pdf').addEventListener('click', () => window.open('/admin/reporte.html?' + paramsReporte(consulta()), '_blank'));
  $('#rep-wa').addEventListener('click', () => {
    if (!datos) return;
    window.open('https://wa.me/?text=' + encodeURIComponent(textoWhatsappReporte(datos)), '_blank');
  });

  await cargar();
}

/** Productos ordenados para cada ranking (solo los 10 primeros). */
function rankings(productos) {
  const conMargen = productos.map((p) => ({ ...p, margen: p.ventas ? Math.round(p.utilidad * 100 / p.ventas) : 0 }));
  return {
    vendidos: [...conMargen].sort((a, b) => b.unidades - a.unidades || b.ventas - a.ventas).slice(0, 10),
    rentables: [...conMargen].sort((a, b) => b.utilidad - a.utilidad).slice(0, 10),
    menos: [...conMargen].sort((a, b) => a.utilidad - b.utilidad).slice(0, 10),
  };
}

function dibujarReporte(r, textoComparacion) {
  const a = r.resumen;
  const b = r.comparacion;
  const margen = a.ventas ? Math.round(a.utilidad * 100 / (a.ventas - a.domicilios || 1)) : 0;
  /** menosEsMejor: en los gastos, subir es malo (rojo) y bajar es bueno (verde). neutro: ni bueno ni malo. */
  const cambio = (actual, anterior, modo = '') => {
    const v = variacion(actual, anterior);
    const clase = modo === 'neutro' ? '' : modo === 'menosEsMejor' ? { sube: 'baja', baja: 'sube' }[v.clase] || '' : v.clase;
    return `<span class="${clase}">${v.texto}</span>`;
  };
  const filaComparar = (titulo, actual, anterior, modo) => `<tr><td><strong>${titulo}</strong></td><td class="num"><strong>${cop(actual)}</strong></td><td class="num suave oculta">${cop(anterior)}</td>
    <td class="num">${cambio(actual, anterior, modo)}<span class="solo-movil suave">antes ${cop(anterior)}</span></td></tr>`;
  const maximo = Math.max(1, ...r.periodos.map((p) => p.ventas));
  const { vendidos, rentables, menos } = rankings(r.productos);
  const tablaRanking = (lista, columna) => lista.length ? `<div class="tabla-contenedor"><table>
      <thead><tr><th>#</th><th>Producto</th><th class="num">Unidades</th><th class="num">Ventas</th><th class="num">Utilidad</th><th class="num">Margen</th></tr></thead>
      <tbody>${lista.map((p, i) => `<tr><td>${i + 1}</td><td><strong>${esc(p.nombre)}</strong>${p.marca ? `<br><span class="suave">${esc(p.marca)}</span>` : ''}</td>
        <td class="num ${columna === 'unidades' ? 'destacado' : ''}">${p.unidades}</td><td class="num">${cop(p.ventas)}</td>
        <td class="num ${columna === 'utilidad' ? 'destacado' : ''} ${p.utilidad < 0 ? 'peligro' : ''}">${cop(p.utilidad)}</td><td class="num">${p.margen} %</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="suave">No hubo ventas en estas fechas.</p>';

  // Debajo de las barras solo caben algunas etiquetas: una de cada tantas.
  const cada = Math.max(1, Math.ceil(r.periodos.length / 7));
  const pieBarra = (p) => r.agrupar === 'DIA' ? fechaLocal(p.desde).getDate() : r.agrupar === 'MES' ? fechaLocal(p.desde).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '') : fechaTexto(p.desde, false);
  const quedo = [['Ventas', a.ventas], ...(a.domicilios ? [['Domicilios cobrados', -a.domicilios]] : []), ['Costo de lo vendido', -(a.ventas - a.domicilios - a.utilidad)],
    ['Gastos pagados', -a.gastos], ...(a.costosAdicionales ? [['Costos adicionales de compras', -a.costosAdicionales]] : [])];

  $('#rep-contenido').innerHTML = `
    <div class="filas">
      <section class="tarjeta grande">
        <div class="titulo-tarjeta" style="align-items:flex-start"><div><h2 class="suave" style="font:600 15px/1.4 var(--fuente)">Ventas · ${rangoTexto(r.desde, r.hasta)}</h2><div class="cifra-grande">${cop(a.ventas)}</div>
          <div>${cambio(a.ventas, b.ventas)} <span class="suave">frente ${('a ' + textoComparacion).replace(/^a el /, 'al ')}</span></div></div>
          <div class="lectura" aria-live="polite"><span class="suave" id="barra-dia"></span><strong class="cifra-media" id="barra-valor"></strong></div></div>
        ${r.periodos.length > 1 ? `<div style="margin-top:18px"><div class="barras" id="barras">${r.periodos.map((p, i) => `<button type="button" data-barra="${i}" class="${p.ventas ? '' : 'vacia'}" aria-label="${esc(p.etiqueta)}: ${cop(p.ventas)}"><span style="height:${Math.max(0, p.ventas) * 100 / maximo}%"></span></button>`).join('')}</div>
        <div class="barras-pie" aria-hidden="true">${r.periodos.map((p, i) => `<span>${i % cada === 0 ? pieBarra(p) : ''}</span>`).join('')}</div></div>` : ''}
        <p class="suave" style="margin:14px 0 0">${a.numeroVentas} venta(s) · ${a.unidades} unidad(es)${a.descuentos ? ` · ${cop(a.descuentos)} en descuentos` : ''}</p>
      </section>
      <section class="destacada chica quedo">
        <h2 class="rotulo">Lo que te quedó</h2><div class="cifra-grande">${cop(a.utilidadNeta)}</div>
        <p>${a.ventas ? `De cada $100 vendidos, $${margen} son utilidad antes de gastos.` : 'No hubo ventas en estas fechas.'}</p>
        <div class="renglones">${quedo.map(([x, v]) => `<div><span>${x}</span><span>${v ? cop(v) : '$0'}</span></div>`).join('')}<div class="final"><span>Utilidad después de gastos</span><span>${cop(a.utilidadNeta)}</span></div></div>
        ${a.retiros ? `<p style="font-size:14px">Además hubo retiros por ${cop(a.retiros)} (no son gastos).</p>` : ''}
      </section>
    </div>
    <div class="filas">
      <section class="tarjeta mitad"><h2>Frente ${('a ' + textoComparacion).replace(/^a el /, 'al ')}</h2>
        <p class="suave" style="margin:-6px 0 8px">${rangoTexto(r.compDesde, r.compHasta)}</p>
        <div class="tabla-contenedor compacta" style="padding:0"><table><thead><tr><th>Concepto</th><th class="num">Ahora</th><th class="num">Antes</th><th class="num">Cambio</th></tr></thead><tbody>
          ${filaComparar('Ventas', a.ventas, b.ventas)}${filaComparar('Utilidad estimada', a.utilidad, b.utilidad)}${filaComparar('Gastos pagados', a.gastos, b.gastos, 'menosEsMejor')}${filaComparar('Después de gastos', a.utilidadNeta, b.utilidadNeta)}${filaComparar('Compras', a.compras, b.compras, 'neutro')}</tbody></table></div>
      </section>
      <section class="tarjeta mitad"><h2>Productos</h2>
        <fieldset class="opciones" style="margin-bottom:14px" aria-label="Orden de los productos">
          ${pastillas('ranking', [['vendidos', 'Más vendidos'], ['rentables', 'Más rentables'], ['menos', 'Menos rentables']], 'vendidos')}</fieldset>
        <div id="rep-ranking"></div>
        <p class="suave" style="margin:12px 0 0;font-size:14px">${r.productos.length} producto(s) vendidos en estas fechas. La lista completa está en el Excel.</p>
      </section>
    </div>
    <section class="tarjeta"><details class="numeros"><summary>${{ DIA: 'Ver los números día por día', SEMANA: 'Ver los números semana por semana', MES: 'Ver los números mes por mes' }[r.agrupar]}</summary>
      <div class="tabla-contenedor"><table class="tabla-periodos">
        <thead><tr><th>Periodo</th><th class="num">Ventas</th><th class="num">Utilidad</th><th class="num">N.º ventas</th><th class="num">Gastos</th><th class="num">Compras</th></tr></thead>
        <tbody>${r.periodos.map((p) => `<tr class="${p.numeroVentas || p.compras || p.gastos ? '' : 'inactivo'}">
          <td>${esc(p.etiqueta)}</td>
          <td class="num">${cop(p.ventas)}</td><td class="num">${cop(p.utilidad)}</td><td class="num">${p.numeroVentas}</td><td class="num">${cop(p.gastos)}</td><td class="num">${cop(p.compras)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th>Total</th><th class="num">${cop(a.ventas)}</th><th class="num">${cop(a.utilidad)}</th><th class="num">${a.numeroVentas}</th><th class="num">${cop(a.gastos)}</th><th class="num">${cop(a.compras)}</th></tr></tfoot>
      </table></div></details></section>`;
  const tablas = { vendidos: tablaRanking(vendidos, 'unidades'), rentables: tablaRanking(rentables, 'utilidad'), menos: tablaRanking(menos, 'utilidad') };
  const mostrar = () => { $('#rep-ranking').innerHTML = tablas[$('input[name="ranking"]:checked').value]; };
  $$('input[name="ranking"]').forEach((radio) => radio.addEventListener('change', mostrar));
  mostrar();
  // Al pasar por una barra (o tocarla) arriba se lee su valor. Empieza en la mas alta.
  const elegirBarra = (i) => {
    $$('[data-barra]').forEach((x) => x.classList.toggle('elegida', Number(x.dataset.barra) === i));
    $('#barra-dia').textContent = r.periodos[i].etiqueta;
    $('#barra-valor').textContent = cop(r.periodos[i].ventas);
  };
  $$('[data-barra]').forEach((x) => ['mouseenter', 'focus', 'click'].forEach((ev) => x.addEventListener(ev, () => elegirBarra(Number(x.dataset.barra)))));
  if (r.periodos.length > 1) elegirBarra(r.periodos.findIndex((p) => p.ventas === Math.max(...r.periodos.map((q) => q.ventas))));
}

/** Resumen corto para enviar por WhatsApp (el usuario elige a quien). */
function textoWhatsappReporte(r) {
  const a = r.resumen;
  const b = r.comparacion;
  const v = (x, y) => { const c = variacion(x, y); return c.pct === null ? 'nuevo' : c.texto.replace('▲', '↑').replace('▼', '↓'); };
  const { vendidos } = rankings(r.productos);
  return [
    `*Reporte ${negocio.nombreNegocio}*`,
    rangoTexto(r.desde, r.hasta),
    '',
    `Ventas: ${cop(a.ventas)} (${a.numeroVentas} venta(s))`,
    `Utilidad estimada: ${cop(a.utilidad)}`,
    `Gastos: ${cop(a.gastos + a.costosAdicionales)}`,
    `*Utilidad después de gastos: ${cop(a.utilidadNeta)}*`,
    `Compras: ${cop(a.compras)}`,
    ...(a.retiros ? [`Retiros: ${cop(a.retiros)}`] : []),
    '',
    `Frente a ${rangoTexto(r.compDesde, r.compHasta)}: ventas ${v(a.ventas, b.ventas)}, utilidad ${v(a.utilidad, b.utilidad)}`,
    ...(vendidos.length ? ['', '*Más vendidos*', ...vendidos.slice(0, 5).map((p, i) => `${i + 1}. ${p.nombre} (${p.unidades} und.)`)] : []),
  ].join('\n');
}

// =====================================================================
// CONFIGURACION
// =====================================================================

async function configuracion() {
  const c = await api('/api/configuracion');
  const urlCatalogo = location.origin + '/catalogo/';
  const check = (nombre, texto) => `<label class="check"><input type="checkbox" name="${nombre}" ${c[nombre] ? 'checked' : ''}> ${texto}</label>`;
  const campo = (nombre, texto, tipo = 'text', extra = '') => `<label>${texto} <input name="${nombre}" type="${tipo}" value="${esc(c[nombre] ?? '')}" ${extra}></label>`;
  vista().innerHTML = `
    <header class="cabecera"><div><h1>Configuración</h1><p class="sub">Datos del negocio, metas, precios y recibos</p></div>
      <div class="acciones"><button class="primario" form="form-config">Guardar cambios</button></div></header>
    <div class="con-indice"><nav class="indice" aria-label="Secciones">${[['negocio', 'Negocio'], ['redes', 'Redes'], ['metas', 'Metas'], ['precios', 'Precios y entregas'], ['marca', 'Marca'], ['catalogo', 'Catálogo'], ['recibos', 'Recibos'], ['logos', 'Logos'], ['politicas', 'Políticas'], ['promos', 'Promociones']]
      .map(([v, t]) => `<button type="button" data-seccion="config-${v}">${t}</button>`).join('')}</nav>
    <div class="pila">
    <form id="form-config" class="pila">
      <section class="tarjeta" id="config-negocio"><h2>Negocio</h2><p class="suave" style="margin:-6px 0 14px">Estos datos aparecen en el catálogo y en los recibos.</p><div class="campos">
        ${campo('nombreNegocio', 'Nombre comercial')}${campo('telefono', 'Teléfono', 'tel')}
        ${campo('whatsapp', 'WhatsApp que recibe pedidos', 'tel', 'placeholder="3001234567"')}${campo('correo', 'Correo', 'email')}
        ${campo('direccion', 'Dirección')}${campo('horarios', 'Horarios de atención', 'text', 'placeholder="Lun a Sáb 9:00 a.m. – 7:00 p.m."')}
      </div></section>
      <section class="tarjeta" id="config-redes"><h2>Redes</h2><p class="suave" style="margin:-6px 0 14px">Pega el enlace completo de cada perfil.</p><div class="campos">
        ${campo('instagram', 'Instagram', 'url')}${campo('facebook', 'Facebook', 'url')}${campo('tiktok', 'TikTok', 'url')}
      </div></section>
      <section class="tarjeta" id="config-metas"><h2>Metas del mes</h2><div class="campos">
        <label>Meta de ventas del mes <input name="metaVentasMes" type="number" min="0" step="1000" data-numero value="${c.metaVentasMes || ''}" placeholder="Ej. 12000000"></label>
        <label>Meta de utilidad del mes <input name="metaUtilidadMes" type="number" min="0" step="1000" data-numero value="${c.metaUtilidadMes || ''}" placeholder="Ej. 6000000"></label>
      </div><p class="suave" style="margin:10px 0 0">El Inicio muestra el avance. Déjalas vacías si no quieres usar metas.</p></section>
      <section class="tarjeta" id="config-precios"><h2>Precios y entregas</h2><div class="campos">
        <label>Incremento sobre el costo (%) <input name="porcentajeIncremento" type="number" min="0" data-numero value="${c.porcentajeIncremento}"></label>
        <label>Costo fijo del domicilio <input name="costoDomicilio" type="number" min="0" data-numero value="${c.costoDomicilio}"></label>
        <label>Domicilio gratis en pedidos desde <input name="envioGratisDesde" type="number" min="0" step="1000" data-numero value="${c.envioGratisDesde || ''}" placeholder="Ej. 200000"></label>
      </div><p class="suave" style="margin:10px 0 0">100 % = el precio sugerido es el doble del costo. Se redondea al millar más cercano.
        Si pones un valor de domicilio gratis, el catálogo lo anuncia arriba y no cobra el domicilio cuando el pedido llega a ese valor. Déjalo vacío para no usarlo.</p></section>
      <section class="tarjeta" id="config-marca"><h2>Marca</h2><div class="campos">
        ${campo('frase', 'Frase de la marca', 'text', 'maxlength="120" placeholder="Ej. Un universo de belleza por descubrir."')}
        <label>Color principal
          <span class="fila" style="gap:10px;align-items:center;flex-wrap:nowrap">
            <input name="colorPrincipal" type="color" value="${esc(c.colorPrincipal || '#C65360')}" style="width:64px;height:46px;padding:4px;flex:0 0 auto">
            <span class="suave" id="color-hex">${esc(c.colorPrincipal || '#C65360')}</span>
          </span>
        </label>
      </div><p class="suave" style="margin:10px 0 0">La frase va en arco sobre el logo del catálogo y al compartirlo. Del color principal salen todos los tonos del catálogo y del panel; el texto blanco debe leerse bien sobre él.</p></section>
      <section class="tarjeta" id="config-catalogo"><h2>Catálogo digital</h2>
        <div class="fila">${check('catalogoHabilitado', 'Catálogo habilitado')}${check('mostrarAgotados', 'Mostrar productos agotados con etiqueta «Agotado» (si no, se ocultan)')}</div>
        <div class="fila" style="margin-top:1em;align-items:flex-start;gap:20px">
          <div id="qr"></div>
          <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:12px">
            <p style="margin:0">Enlace público: <a href="${urlCatalogo}" target="_blank" rel="noopener">${urlCatalogo}</a></p>
            <div class="fila"><button type="button" id="copiar">Copiar enlace</button>
              <a class="boton" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Mira el catálogo de ' + (c.nombreNegocio || negocio.nombreNegocio) + ': ' + urlCatalogo)}">Compartir por WhatsApp</a>
              <a class="boton" id="descargar-qr" download="catalogo-qr.png">Descargar QR</a></div>
          </div>
        </div>
      </section>
      <section class="tarjeta" id="config-recibos"><h2>Recibos</h2>
        <div class="fila">${check('reciboMostrarLogo', 'Logo')}${check('reciboMostrarDireccion', 'Dirección')}${check('reciboMostrarTelefono', 'Teléfono')}${check('reciboMostrarCliente', 'Datos del cliente')}</div>
        <label style="margin-top:.8em">Notas al pie del recibo <textarea name="notasRecibo">${esc(c.notasRecibo)}</textarea></label>
        <label style="margin-top:.8em">Cómo te pagan (sale en la cuenta de cobro) <textarea name="datosPago" maxlength="500" placeholder="Ej. Nequi 300 123 4567 a nombre de…">${esc(c.datosPago)}</textarea></label>
      </section>
      <div class="fila fin"><button class="primario">Guardar cambios</button></div>
    </form>
    <section class="tarjeta" id="config-logos"><h2>Logos</h2>
      <p class="suave">Sube imágenes PNG, JPG o WEBP. Mejor con fondo transparente (PNG).</p>
      <div class="logos-marca">
        ${tarjetaLogo('logo', 'Logo principal', 'Para el panel, el inicio de sesión y los recibos. Sobre fondo claro.', c.logoUrl, false)}
        ${tarjetaLogo('logo-blanco', 'Logo para el catálogo', 'Va en el encabezado del catálogo, sobre el color principal: mejor blanco y transparente.', c.logoBlancoUrl, true)}
        ${tarjetaLogo('icono', 'Ícono', 'Cuadrado. Pestaña del navegador y productos sin foto.', c.iconoUrl, false)}
      </div>
    </section>
    <section class="tarjeta" id="config-politicas"></section>
    <section class="tarjeta" id="config-promos"></section></div></div>`;
  $$('[data-seccion]').forEach((b) => b.addEventListener('click', () => $('#' + b.dataset.seccion).scrollIntoView({ behavior: 'smooth' })));
  intentar(promocionesCatalogo);
  intentar(politicasConfig);
  // El color se ve en vivo al elegirlo (se guarda con "Guardar cambios").
  const selectorColor = $('#form-config [name="colorPrincipal"]');
  selectorColor.addEventListener('input', () => { $('#color-hex').textContent = selectorColor.value.toUpperCase(); aplicarColorMarca(selectorColor.value, false); });

  if (window.qrcode) {
    const qr = qrcode(0, 'M');
    qr.addData(urlCatalogo);
    qr.make();
    const imagen = qr.createDataURL(8, 2);
    $('#qr').innerHTML = `<img src="${imagen}" alt="Código QR del catálogo">`;
    $('#descargar-qr').href = imagen;
  } else {
    $('#descargar-qr').hidden = true;
  }
  $('#copiar').addEventListener('click', () => navigator.clipboard.writeText(urlCatalogo).then(() => avisar('Enlace copiado')));
  $('#form-config').addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      const datos = leerFormulario(e.target);
      datos.metaVentasMes = datos.metaVentasMes ?? 0;
      datos.metaUtilidadMes = datos.metaUtilidadMes ?? 0;
      datos.envioGratisDesde = datos.envioGratisDesde ?? 0;
      datos.frase = datos.frase ?? '';
      negocio = await api('/api/configuracion', { metodo: 'PUT', datos: { ...datos, tieneLogo: c.tieneLogo } });
      aplicarColorMarca(negocio.colorPrincipal);
      pintarLogosMarca(negocio);
      pintarLogoMenu(negocio);
      avisar('Configuración guardada');
    });
  });
  $$('form[data-subir]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      // La imagen se sube tal cual para conservar su fondo transparente.
      await api('/api/configuracion/' + form.dataset.subir, { metodo: 'POST', formulario: new FormData(form) });
      avisar('Imagen actualizada');
      negocio = await api('/api/configuracion');
      pintarLogosMarca(negocio);
      pintarLogoMenu(negocio);
      aplicarIconoMarca(negocio.iconoUrl);
      configuracion();
    });
  }));
}

/** Tarjeta para subir un logo: vista previa (sobre el color principal si es el logo blanco) y el boton. */
function tarjetaLogo(ruta, titulo, ayuda, url, sobreColor) {
  return `<div class="logo-marca">
      <strong>${titulo}</strong>
      <div class="vista-logo ${sobreColor ? 'sobre-color' : ''}">${url ? `<img src="${esc(url)}" alt="">` : '<span class="suave">Sin imagen</span>'}</div>
      <p class="suave">${ayuda}</p>
      <form data-subir="${ruta}" class="fila"><input type="file" name="archivo" accept="image/png,image/jpeg,image/webp" required style="flex:1;min-width:0"><button>Subir</button></form>
    </div>`;
}

// ---------- Políticas del negocio (dentro de Configuracion) ----------

/**
 * Editor de las politicas que salen al final del catalogo. Cada una tiene titulo y texto;
 * se pueden agregar, quitar y mover. Se guardan todas juntas.
 */
async function politicasConfig() {
  const caja = $('#config-politicas');
  let lista = await api('/api/configuracion/politicas');
  const dibujar = () => {
    caja.innerHTML = `
      <div class="fila" style="justify-content:space-between"><h2 style="margin:0">Políticas del negocio</h2>
        <button type="button" id="agregar-politica">${icono('mas', 18)}Agregar política</button></div>
      <p class="suave">Salen al final del catálogo, cada una cerrada con una flechita. Formato del texto:
        una línea como <code>1. ENVÍOS NACIONALES</code> es un subtítulo, <code>## Texto</code> un subtítulo menor,
        <code>* algo</code> una viñeta, y una línea en blanco separa párrafos. Los correos se vuelven enlaces solos.</p>
      ${lista.length ? '' : '<p class="vacio">Aún no hay políticas. Mientras no haya, el catálogo no muestra la sección.</p>'}
      <div class="lista-politicas">${lista.map((p, i) => `<div class="politica-editor" data-i="${i}">
          <div class="fila" style="gap:8px">
            <label style="flex:1;min-width:200px">Título <input data-campo="titulo" maxlength="150" value="${esc(p.titulo)}" required></label>
            <div class="fila" style="gap:6px;align-self:flex-end">
              <button type="button" class="pequeno" data-mover="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir">↑</button>
              <button type="button" class="pequeno" data-mover="1" ${i === lista.length - 1 ? 'disabled' : ''} aria-label="Bajar">↓</button>
              <button type="button" class="pequeno peligro" data-quitar-politica>Quitar</button>
            </div>
          </div>
          <label>Texto <textarea data-campo="texto" rows="8">${esc(p.texto)}</textarea></label>
        </div>`).join('')}</div>
      <div class="fila fin" style="margin-top:12px"><button type="button" class="primario" id="guardar-politicas">Guardar políticas</button></div>`;
  };
  // Antes de redibujar se copia lo escrito, para no perderlo al mover o agregar.
  const leer = () => { lista = $$('.politica-editor', caja).map((d) => ({ titulo: $('[data-campo="titulo"]', d).value, texto: $('[data-campo="texto"]', d).value })); };
  caja.onclick = (e) => {
    if (e.target.closest('#agregar-politica')) { leer(); lista.push({ titulo: '', texto: '' }); dibujar(); $$('.politica-editor input', caja).at(-1)?.focus(); return; }
    const editor = e.target.closest('.politica-editor');
    const mover = e.target.closest('[data-mover]');
    if (editor && mover) {
      leer();
      const i = Number(editor.dataset.i);
      const j = i + Number(mover.dataset.mover);
      [lista[i], lista[j]] = [lista[j], lista[i]];
      dibujar();
      return;
    }
    if (editor && e.target.closest('[data-quitar-politica]')) {
      leer();
      const i = Number(editor.dataset.i);
      if (!confirm(`¿Quitar la política «${lista[i].titulo || 'sin título'}»? Se borra al guardar.`)) return;
      lista.splice(i, 1);
      dibujar();
      return;
    }
    if (e.target.closest('#guardar-politicas')) {
      leer();
      if (lista.some((p) => !p.titulo.trim())) { avisar('Cada política necesita un título.', 'error'); return; }
      intentar(async () => {
        lista = await api('/api/configuracion/politicas', { metodo: 'PUT', datos: lista });
        dibujar();
        avisar('Políticas guardadas');
      });
    }
  };
  dibujar();
}

// ---------- Portada del catalogo (dentro de Configuracion) ----------

const imagenCatalogo = (id) => '/api/public/catalogo-imagenes/' + id;

/** Carrusel de promociones: cada una con foto, marca, titulo, texto y el producto al que lleva. */
async function promocionesCatalogo() {
  const [lista, productos] = await Promise.all([api('/api/promociones'), api('/api/productos?soloActivos=true')]);
  const nombreProducto = (id) => productos.find((p) => p.id === id)?.nombre;
  $('#config-promos').innerHTML = `
    <div class="fila" style="justify-content:space-between"><h2 style="margin:0">Carrusel de promociones del catálogo</h2>
      <button type="button" class="contorno" id="nueva-promo">${icono('mas', 18)}Nueva promoción</button></div>
    <p class="suave">Aparecen en la portada del catálogo y pasan solas. Usa fotos horizontales o cuadradas con fondo claro.</p>
    ${lista.length ? `<div class="tabla-contenedor"><table>
      <thead><tr><th>Foto</th><th>Promoción</th><th>Lleva a</th><th class="num">Orden</th><th>Estado</th><th></th></tr></thead>
      <tbody>${lista.map((p) => `<tr>
        <td>${p.imagenId ? `<img class="miniatura" src="${imagenCatalogo(p.imagenId)}" alt="">` : '<span class="suave">Sin foto</span>'}</td>
        <td><strong>${esc(p.titulo)}</strong>${p.marca ? `<br><span class="suave">${esc(p.marca)}</span>` : ''}</td>
        <td>${p.productoId ? esc(nombreProducto(p.productoId) || 'Producto desactivado') : '<span class="suave">—</span>'}</td>
        <td class="num">${p.orden}</td>
        <td>${p.activa ? '<span class="etiqueta ok">Visible</span>' : '<span class="etiqueta neutra">Oculta</span>'}</td>
        <td><div class="fila" style="gap:6px;flex-wrap:nowrap"><button type="button" class="pequeno" data-editar-promo="${p.id}">Editar</button><button type="button" class="pequeno peligro" data-borrar-promo="${p.id}">Eliminar</button></div></td>
      </tr>`).join('')}</tbody></table></div>`
      : '<p class="vacio">Aún no hay promociones. Mientras no haya, el catálogo no muestra el carrusel.</p>'}`;
  $('#nueva-promo').addEventListener('click', () => formularioPromocion(null, productos, lista.length + 1));
  $$('[data-editar-promo]').forEach((b) => b.addEventListener('click', () =>
    formularioPromocion(lista.find((p) => p.id === Number(b.dataset.editarPromo)), productos)));
  $$('[data-borrar-promo]').forEach((b) => b.addEventListener('click', () => {
    if (!confirm('¿Eliminar esta promoción del carrusel?')) return;
    intentar(async () => {
      await api('/api/promociones/' + b.dataset.borrarPromo, { metodo: 'DELETE' });
      avisar('Promoción eliminada');
      promocionesCatalogo();
    });
  }));
}

function formularioPromocion(p, productos, orden = 1) {
  const m = abrirModal(p ? 'Editar promoción' : 'Nueva promoción', `
    <form id="form-promo" class="campos">
      <label>Marca (texto pequeño) <input name="marca" value="${esc(p?.marca)}" placeholder="Ej. Natura"></label>
      <label>Título * <input name="titulo" required value="${esc(p?.titulo)}" placeholder="Ej. Frescor Maracuyá"></label>
      <label class="ancho">Texto <textarea name="texto" rows="3" placeholder="Una fragancia ligera y refrescante…">${esc(p?.texto)}</textarea></label>
      <label>Al tocarla abre <select name="productoId" data-numero><option value="">Nada (solo informativa)</option>
        ${productos.map((x) => `<option value="${x.id}" ${x.id === p?.productoId ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
      <label>Orden <input name="orden" type="number" min="0" step="1" data-numero value="${p?.orden ?? orden}"></label>
      <label class="check ancho"><input type="checkbox" name="activa" ${p?.activa === false ? '' : 'checked'}> Visible en el catálogo</label>
      <label class="ancho">Foto ${p?.imagenId ? '(ya tiene una; elige otra para reemplazarla)' : ''}<input type="file" id="foto-promo" accept="image/*"></label>
      ${p?.imagenId ? `<img src="${imagenCatalogo(p.imagenId)}" alt="" class="ancho" style="max-height:160px;object-fit:contain;justify-self:start;border-radius:12px">` : ''}
    </form>
    <div class="modal-pie"><button data-cerrar>Cancelar</button><button class="primario" form="form-promo">Guardar</button></div>`);
  $('#form-promo', m).addEventListener('submit', (e) => {
    e.preventDefault();
    intentar(async () => {
      const datos = leerFormulario(e.target);
      datos.orden = datos.orden ?? 0;
      const guardada = await api(p ? '/api/promociones/' + p.id : '/api/promociones', { metodo: p ? 'PUT' : 'POST', datos });
      const foto = $('#foto-promo', m).files;
      if (foto.length) {
        await api(`/api/promociones/${guardada.id}/imagen`, { metodo: 'POST', formulario: await formularioFotos(foto, 'archivo') });
      }
      cerrarModal();
      avisar('Promoción guardada');
      promocionesCatalogo();
    });
  });
}

/** El menu es oscuro: usa el logo blanco del catalogo o, si no hay, el normal sobre fondo blanco. */
function pintarLogoMenu(c) {
  const logo = $('#logo-menu');
  logo.src = c.logoBlancoUrl || c.logoUrl || '';
  logo.alt = c.nombreNegocio;
  logo.classList.toggle('sobre-blanco', !c.logoBlancoUrl);
  logo.hidden = !logo.getAttribute('src');
  $('#inicial-negocio').textContent = (c.nombreNegocio || 'N')[0].toUpperCase();
}

// ---------- Inicio ----------
// Marca del negocio: color, icono y logos del panel.
api('/api/configuracion').then((c) => {
  negocio = c;
  aplicarColorMarca(c.colorPrincipal);
  aplicarIconoMarca(c.iconoUrl);
  pintarLogosMarca(c);
  pintarLogoMenu(c);
  document.title = 'BeautyStock · ' + c.nombreNegocio;
}).catch(() => {});
navegar();
