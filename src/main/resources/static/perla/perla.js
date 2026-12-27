// =====================================================================
// Catalogo de bisuteria Perla.
// Los productos llegan de /api/public/perla. La bolsa es la misma del catalogo principal:
// quien escoge aretes aqui y un perfume alla hace un solo pedido.
//
// La direccion de la pagina dice que esta abierto: #p-331 = una pieza, #bolsa = la bolsa.
// Asi el boton "atras" del celular cierra la ventana y cada pieza se puede compartir.
// =====================================================================

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cop = (n) => '$' + Math.round(n || 0).toLocaleString('es-CO');
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normalizar = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const telWa = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.length === 10 ? '57' + d : d; };
const piezasTexto = (n) => `${n} ${n === 1 ? 'pieza' : 'piezas'}`;
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const icono = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const SIN_FOTO = '/perla/img/perla-icono.png';
const foto = (p) => p.imagenes.length ? '/api/public/imagenes/' + p.imagenes[0] : SIN_FOTO;

let negocio = {};
let piezas = [];             // lo de Perla
let otros = [];              // lo del catalogo principal, por si la bolsa ya trae algo de alla
const vista = { tipo: '', texto: '', orden: 'sugerido' };

// ---------- Bolsa (compartida con el catalogo principal) ----------

function leer(clave) {
  try {
    const d = JSON.parse(localStorage.getItem(clave));
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  } catch { return {}; }
}
let bolsa = leerBolsa();
let cliente = leer('vivanta-cliente');
/** Solo ids numericos y cantidades enteras positivas; lo demas se descarta. */
function leerBolsa() {
  return Object.fromEntries(Object.entries(leer('vivanta-carrito')).filter(([id, n]) => /^\d+$/.test(id) && Number.isInteger(n) && n > 0));
}
function guardar() {
  try {
    localStorage.setItem('vivanta-carrito', JSON.stringify(bolsa));
    localStorage.setItem('vivanta-cliente', JSON.stringify(cliente));
  } catch { /* sin almacenamiento: la bolsa vive solo en esta pagina */ }
}
const buscar = (id) => piezas.find((p) => p.id === Number(id)) || otros.find((p) => p.id === Number(id));
const lineas = () => Object.entries(bolsa).map(([id, n]) => ({ p: buscar(id), n })).filter((l) => l.p);
const subtotal = () => lineas().reduce((s, l) => s + l.n * l.p.precio, 0);

function avisar(texto) {
  const caja = document.createElement('div');
  caja.textContent = texto;
  // Una ventana abierta tapa todo lo demas: el aviso se pone dentro de ella.
  const abierta = $('dialog[open]');
  let lugar = $('#avisos');
  if (abierta) { lugar = $('.avisos', abierta); if (!lugar) { lugar = document.createElement('div'); lugar.className = 'avisos'; lugar.setAttribute('aria-live', 'polite'); abierta.append(lugar); } }
  lugar.append(caja);
  setTimeout(() => caja.remove(), 3600);
}

/** Suma o quita unidades. Devuelve true si se pudo. */
function cambiar(id, delta) {
  const p = buscar(id);
  if (!p) return false;
  const nueva = (bolsa[id] || 0) + delta;
  if (nueva > p.disponible) {
    avisar(p.disponible === 1 ? 'Es la única que nos queda, y ya está en tu bolsa' : `Solo tenemos ${p.disponible} de esta pieza`);
    return false;
  }
  if (nueva <= 0) delete bolsa[id]; else bolsa[id] = nueva;
  guardar();
  pintarBolsa();
  $$(`[data-compra="${Number(id)}"]`).forEach((c) => { c.innerHTML = botonCompra(p); });
  return true;
}

/** Contadores del encabezado y la barra de abajo. */
function pintarBolsa() {
  const n = lineas().reduce((s, l) => s + l.n, 0);
  $('#bolsa-total').textContent = cop(subtotal());
  $('#bolsa-cuenta').textContent = n;
  $('#bolsa-cuenta').hidden = !n;
  $('#bolsa-btn').setAttribute('aria-label', n ? `Ver mi bolsa, ${piezasTexto(n)}` : 'Ver mi bolsa, vacía');
  $('#barra').hidden = !n;
  $('#barra-texto').textContent = 'Ver mi bolsa · ' + piezasTexto(n);
  $('#barra-total').textContent = cop(subtotal());
  document.body.classList.toggle('con-barra', n > 0);
}

/** Una perla vuela desde el boton hasta la bolsa. */
function volar(desde) {
  if (sinMovimiento || !desde) return;
  const a = desde.getBoundingClientRect(), b = $('#bolsa-btn').getBoundingClientRect();
  const perla = document.createElement('i');
  perla.className = 'perla-vuela';
  ($('dialog[open]') || document.body).append(perla);
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width - 18, y1 = b.top + b.height / 2;
  perla.animate([
    { transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 },
    { transform: `translate(${x0}px,${y0 - 34}px) scale(1.25)`, opacity: 1, offset: .22 },
    { transform: `translate(${x1}px,${y1}px) scale(.7)`, opacity: 1 },
  ], { duration: 720, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
    perla.remove();
    $('#bolsa-btn').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
  };
}

// ---------- Tipos de pieza ----------

/**
 * El tipo sale del nombre ("Aretes Verena" = Aretes), asi no hay que clasificar nada a mano.
 * "Coleccion", "Set" o un nombre con "+" es un conjunto.
 */
const TIPOS = [
  ['Conjuntos', /\b(sets?|coleccion|conjuntos?|juegos?|kit|duo|trio)\b|\+/],
  ['Aretes', /\b(aretes?|topos?|topitos?|candongas?|argollas?|earcuffs?|zarcillos?|pendientes?)\b/],
  ['Collares', /\b(collar|collares|cadenas?|cadenitas?|gargantillas?|chokers?|dijes?)\b/],
  ['Tobilleras', /\btobilleras?\b/],
  ['Pulseras', /\b(pulseras?|brazaletes?|pulsos?|manillas?)\b/],
  ['Anillos', /\b(anillos?|sortijas?)\b/],
  ['Relojes', /\breloj(es)?\b/],
];
function tipoDe(p) {
  if (p.combo) return 'Conjuntos';
  const n = normalizar(p.nombre);
  const hallado = TIPOS.find(([, regla]) => regla.test(n));
  if (hallado) return hallado[0];
  const c = normalizar(p.categoria);
  return !c || /^(joyeria|bisuteria|accesorios)$/.test(c) ? 'Más detalles' : p.categoria;
}
const TOPE_REGALO = 50000;
const REGALOS = '__regalos__';
const esRegalo = (p) => p.precio <= TOPE_REGALO && p.disponible > 0;

/** Tipos con piezas, del que mas tiene al que menos. */
function tiposConPiezas() {
  const cuenta = new Map();
  piezas.forEach((p) => cuenta.set(p.tipo, (cuenta.get(p.tipo) || 0) + 1));
  return [...cuenta].sort((a, b) => b[1] - a[1]);
}

// ---------- Tarjetas ----------

/** Precio tachado: el normal si hay oferta; en un set, lo que costaria por separado. */
const antesDe = (p) => p.precioAntes || (p.combo && p.precioSeparado > p.precio ? p.precioSeparado : 0);
const precio = (p) => `<p class="precio">${antesDe(p) ? `<s>${cop(antesDe(p))}</s> ` : ''}${cop(p.precio)}</p>`;
const enlaceWa = (texto) => `https://wa.me/${telWa(negocio.whatsapp)}?text=${encodeURIComponent(texto)}`;
const enlacePieza = (p) => `${location.origin}/perla/#p-${p.id}`;

function botonCompra(p) {
  const n = bolsa[p.id] || 0;
  if (p.disponible <= 0) {
    return negocio.whatsapp ? `<a class="boton linea" target="_blank" rel="noopener" href="${esc(enlaceWa(`Hola, me gustó "${p.nombre}" de Perla y está agotada. ¿Me avisas cuando vuelva?`))}">Avísame</a>`
      : '<span class="sin-stock">Agotada</span>';
  }
  if (n) return `<div class="pasos"><button type="button" data-menos="${p.id}" aria-label="Quitar una">−</button><output>${n}</output><button type="button" data-mas="${p.id}" aria-label="Agregar otra">+</button></div>`;
  return `<button type="button" class="boton linea" data-mas="${p.id}">Agregar</button>`;
}

const COLORES = ['rosa', 'lila', 'verde', 'perla'];
const colorDe = (p) => COLORES[p.id % COLORES.length];

function tarjeta(p) {
  const agotada = p.disponible <= 0;
  const oferta = p.precioAntes ? Math.round((1 - p.precio / p.precioAntes) * 100) : 0;
  return `<article class="pieza ${agotada ? 'agotada' : ''}" data-id="${p.id}">
    <button type="button" class="pieza-foto ${colorDe(p)}" data-abrir="${p.id}" aria-label="Ver ${esc(p.nombre)}">
      <img src="${foto(p)}" alt="" loading="lazy" decoding="async">
      ${p.imagenes[1] ? `<img class="segunda" src="/api/public/imagenes/${p.imagenes[1]}" alt="" loading="lazy" decoding="async">` : ''}
      ${agotada ? '<span class="franja">Agotada</span>' : oferta ? `<span class="oferta">−${oferta} %</span>` : ''}
    </button>
    <h3>${esc(p.nombre)}</h3>
    ${precio(p)}
    <div data-compra="${p.id}">${botonCompra(p)}</div>
  </article>`;
}

// ---------- Pagina ----------

function dibujarPagina() {
  const conFoto = piezas.filter((p) => p.imagenes.length && p.disponible > 0);
  const nuevas = piezas.length > 6 ? conFoto.slice(0, 4) : [];
  piezas.forEach((p) => { p.nueva = nuevas.includes(p); });
  const conjuntos = conFoto.filter((p) => p.tipo === 'Conjuntos').slice(0, 8);
  const tipos = tiposConPiezas();
  const regalos = piezas.filter(esRegalo);
  const mosaicos = tipos.slice(0, 6).map(([t, n]) => ({ clave: t, titulo: t, n, fotos: piezas.filter((p) => p.tipo === t && p.imagenes.length) }));
  // Si los tipos no llenan las parejas, el cuadro que falta es una idea de regalo por precio.
  if (mosaicos.length % 2 && regalos.length > 1) {
    mosaicos.push({ clave: REGALOS, titulo: `Hasta ${cop(TOPE_REGALO)}`, n: regalos.length, fotos: regalos.filter((p) => p.imagenes.length).reverse() });
  }

  $('#contenido').innerHTML = `
    ${tipos.length > 1 ? `<section class="mosaico" aria-label="Tipos de pieza">
      ${mosaicos.map((m, i) => `<button type="button" class="cuadro ${COLORES[i % 4]}" data-tipo="${esc(m.clave)}">
        <span class="cuadro-fotos">${(m.fotos.length ? m.fotos.slice(0, 5).map(foto) : [SIN_FOTO]).map((f, j) => `<img src="${f}" alt="" ${j ? 'loading="lazy"' : 'class="activa"'} decoding="async">`).join('')}</span>
        <span class="cuadro-nombre"><strong>${esc(m.titulo)}</strong><small>${piezasTexto(m.n)}</small></span>
      </button>`).join('')}
    </section>` : ''}

    ${nuevas.length > 3 ? `<section class="seccion">
      <h2>Recién llegadas</h2>
      <div class="rejilla cuatro">${nuevas.map(tarjeta).join('')}</div>
    </section>` : ''}

    <section class="franja-frase" id="franja">
      <h2 class="frase frase-brillo"><span class="oculto">La delicadeza también tiene su propio brillo</span><i></i><i></i></h2>
      <svg class="hilo" viewBox="0 0 400 170" aria-hidden="true">
        <path class="hilo-guia" d="M-420 60C-280 10 -140 40 -10 96 48 122 104 134 152 126 196 118 226 92 232 62 237 36 216 24 203 42 197 50 195 58 195 64 190 48 172 38 159 48 141 63 164 96 200 116 254 146 326 132 410 78 520 5 660 10 820 70"/>
        <path class="hilo-linea" d="M-420 60C-280 10 -140 40 -10 96 48 122 104 134 152 126 196 118 226 92 232 62 237 36 216 24 203 42 197 50 195 58 195 64 190 48 172 38 159 48 141 63 164 96 200 116 254 146 326 132 410 78 520 5 660 10 820 70"/>
        <g class="hilo-perla"><circle r="8" fill="url(#g-perla)"/><ellipse cx="-2.600" cy="-3" rx="2" ry="1.300" fill="#fff" transform="rotate(-35)"/></g>
        <defs><radialGradient id="g-perla" cx=".36" cy=".32" r=".7"><stop offset="0" stop-color="#FFFFFD"/><stop offset=".55" stop-color="#EECFC9"/><stop offset="1" stop-color="#C3A3D6"/></radialGradient></defs>
      </svg>
    </section>

    ${conjuntos.length > 1 ? `<section class="seccion conjuntos">
      <div class="titulo-fila"><div><h2>Ya vienen combinados</h2><p>Piezas pensadas para usarse juntas, en un solo conjunto.</p></div>
        <div class="flechas"><button type="button" class="ico" data-mover="-1" aria-label="Anteriores">${icono('flecha')}</button><button type="button" class="ico" data-mover="1" aria-label="Siguientes">${icono('flecha')}</button></div></div>
      <div class="vitrina" id="vitrina">${conjuntos.map((p, i) => `<article class="vitrina-pieza v-${COLORES[i % 3]}">
        <button type="button" data-abrir="${p.id}" aria-label="Ver ${esc(p.nombre)}"><img src="${foto(p)}" alt="" loading="lazy" decoding="async"></button>
        <div><h3>${esc(p.nombre)}</h3>${p.descripcion || p.incluye ? `<p>${esc(p.descripcion || 'Incluye ' + p.incluye)}</p>` : ''}
          <div class="vitrina-pie">${precio(p)}<div data-compra="${p.id}">${botonCompra(p)}</div></div></div>
      </article>`).join('')}</div>
    </section>` : ''}

    <section class="seccion" id="piezas">
      <h2>Todas las piezas</h2>
      <div class="herramientas">
        <label class="buscador">${icono('buscar')}<span class="oculto">Buscar</span><input type="search" id="buscar" placeholder="Nombre o color" autocomplete="off"></label>
        <label class="orden"><span class="oculto">Ordenar</span><select id="orden">
          <option value="sugerido">Sugeridas</option><option value="nuevo">Lo más nuevo</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option></select></label>
      </div>
      <div class="fichas" id="fichas" role="group" aria-label="Tipo de pieza"></div>
      <div class="rejilla cuatro" id="rejilla"></div>
      <p class="vacio" id="vacio" hidden></p>
    </section>

    <section class="seccion como" id="como">
      <h2>Tu pedido en tres pasos</h2>
      <ol>
        <li><h3>Escoge</h3><p>Agrega a tu bolsa lo que te guste. No necesitas crear una cuenta.</p></li>
        <li><h3>Envíalo por WhatsApp</h3><p>El pedido se escribe solo. Te confirmamos y acordamos la entrega por ahí mismo.</p></li>
        <li><h3>Recíbelo</h3><p>Recógelo o pídelo a domicilio${negocio.costoDomicilio ? ` (${cop(negocio.costoDomicilio)})` : ''}. Pagas por transferencia, Nequi o al recibir.</p></li>
      </ol>
    </section>

    <section class="cuidados" aria-labelledby="cuidados-titulo"><div>
      <h2 id="cuidados-titulo">Para que brille más tiempo</h2>
      <ul>
        <li><strong>Lo último que te pones.</strong> Primero el perfume y la crema; después tus piezas.</li>
        <li><strong>Lejos del agua.</strong> Quítatelas para bañarte, nadar o hacer ejercicio.</li>
        <li><strong>Un paño suave.</strong> Límpialas en seco y guárdalas separadas para que no se rayen.</li>
      </ul></div>
    </section>

    <section class="seccion politicas" id="politicas" hidden></section>`;

  dibujarFichas();
  dibujarRejilla();
  prepararAparicion();
  prepararHilo();
  moverMosaico();
}

function dibujarFichas() {
  const ficha = (clave, texto) => `<button type="button" data-ficha="${esc(clave)}" aria-pressed="${vista.tipo === clave}">${esc(texto)}</button>`;
  $('#fichas').innerHTML = ficha('', 'Todas') + tiposConPiezas().map(([t]) => ficha(t, t)).join('')
    + (piezas.some(esRegalo) ? ficha(REGALOS, 'Hasta ' + cop(TOPE_REGALO)) : '');
}

function dibujarRejilla() {
  const texto = normalizar(vista.texto.trim());
  const lista = piezas.filter((p) => (!vista.tipo || (vista.tipo === REGALOS ? esRegalo(p) : p.tipo === vista.tipo))
    && normalizar(`${p.nombre} ${p.tipo} ${p.marca} ${p.descripcion || ''} ${p.incluye || ''}`).includes(texto));
  // "Sugeridas": las que ya salieron en "Recien llegadas" van al final, para no verlas dos veces seguidas.
  const orden = { nuevo: () => 0, sugerido: (a, b) => a.nueva - b.nueva, menor: (a, b) => a.precio - b.precio, mayor: (a, b) => b.precio - a.precio }[vista.orden];
  lista.sort((a, b) => ((b.disponible > 0) - (a.disponible > 0)) || orden(a, b));
  $('#rejilla').innerHTML = lista.map(tarjeta).join('');
  $('#vacio').hidden = lista.length > 0;
  $('#vacio').innerHTML = 'No encontramos piezas así. <button type="button" class="enlace" data-ficha="">Ver todas</button>';
}

/** Cambia la rejilla; en los celulares que lo permiten, las piezas se deslizan a su nuevo lugar. */
function filtrar(cambio) {
  Object.assign(vista, cambio);
  if ('texto' in cambio && $('#buscar').value !== vista.texto) $('#buscar').value = vista.texto;
  const aplicar = () => { dibujarFichas(); dibujarRejilla(); };
  if (!document.startViewTransition || sinMovimiento || 'texto' in cambio && cambio.texto) { aplicar(); return; }
  const nombrar = () => $$('#rejilla .pieza').forEach((el) => { el.style.viewTransitionName = 'pieza-' + el.dataset.id; });
  nombrar();
  const t = document.startViewTransition(() => { aplicar(); nombrar(); });
  t.finished.finally(() => $$('#rejilla .pieza').forEach((el) => { el.style.viewTransitionName = ''; }));
}

const bajarA = (id) => document.getElementById(id)?.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'start' });

// ---------- Movimiento ----------

/** Las secciones entran al llegar a ellas. Lo que ya esta en pantalla no se esconde. */
function prepararAparicion() {
  if (sinMovimiento || !('IntersectionObserver' in window)) { $('#franja').classList.add('escrita'); return; }
  const ojo = new IntersectionObserver((vistos) => vistos.forEach((v) => {
    if (!v.isIntersecting) return;
    v.target.classList.remove('espera');
    v.target.classList.add('escrita');
    ojo.unobserve(v.target);
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.cuadro, .rejilla .pieza, .vitrina-pieza, .seccion > h2, .titulo-fila, .como li, .cuidados li').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.style.setProperty('--turno', [...el.parentElement.children].indexOf(el) % 4);
    el.classList.add('espera');
    ojo.observe(el);
  });
  ojo.observe($('#franja'));
}

/** El hilo del logo se dibuja a medida que se baja, con una perla en la punta. */
function prepararHilo() {
  const franja = $('#franja'), linea = $('.hilo-linea', franja), perla = $('.hilo-perla', franja);
  const largo = linea.getTotalLength();
  linea.style.strokeDasharray = largo;
  // El hilo es mas largo que la pantalla: solo cuenta el tramo que se alcanza a ver.
  let pedido = 0, desde = 0, hasta = largo;
  const medir = () => {
    const caja = $('.hilo', franja).getBoundingClientRect(), borde = (innerWidth - caja.width) / 2 / caja.width * 400 + 12;
    const tramos = Array.from({ length: 201 }, (_, i) => i / 200 * largo).filter((l) => { const { x } = linea.getPointAtLength(l); return x > -borde && x < 400 + borde; });
    desde = tramos[0]; hasta = tramos.at(-1);
  };
  const pintar = () => {
    pedido = 0;
    const caja = $('.hilo', franja).getBoundingClientRect();
    if (caja.bottom < -50 || caja.top > innerHeight + 50) return;
    const avance = sinMovimiento ? .62 : Math.max(0, Math.min(1, (innerHeight * .98 - caja.top) / (innerHeight * .75)));
    const punta = desde + (hasta - desde) * avance;
    linea.style.strokeDashoffset = sinMovimiento ? 0 : largo - punta;
    const q = linea.getPointAtLength(punta);
    perla.setAttribute('transform', `translate(${q.x} ${q.y})`);
  };
  addEventListener('scroll', () => { pedido ||= requestAnimationFrame(pintar); }, { passive: true });
  addEventListener('resize', () => { medir(); pintar(); });
  medir();
  pintar();
}

/** Los cuadros de categoria van cambiando de foto, uno a la vez. */
function moverMosaico() {
  const cuadros = $$('.cuadro').filter((c) => $$('img', c).length > 1);
  if (sinMovimiento || !cuadros.length) return;
  let turno = 0;
  setInterval(() => {
    if (document.hidden || $('dialog[open]')) return;
    const c = cuadros[turno++ % cuadros.length], r = c.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const fotos = $$('img', c), i = fotos.findIndex((f) => f.classList.contains('activa'));
    const siguiente = fotos[(i + 1) % fotos.length];
    siguiente.loading = 'eager';
    siguiente.decode().then(() => { fotos[i].classList.remove('activa'); siguiente.classList.add('activa'); }).catch(() => {});
  }, 1500);
}

// ---------- Detalle de una pieza ----------

let cantidad = 1;
function dibujarDetalle(p) {
  const fotos = p.imagenes.length ? p.imagenes.map((i) => '/api/public/imagenes/' + i) : [SIN_FOTO];
  const quedan = p.disponible - (bolsa[p.id] || 0);
  const pareja = piezas.filter((x) => x.id !== p.id && x.disponible > 0 && x.imagenes.length && x.tipo !== p.tipo)
    .sort((a, b) => Math.abs(a.precio - p.precio) - Math.abs(b.precio - p.precio)).slice(0, 3);
  cantidad = 1;
  $('#hoja-pieza').innerHTML = `
    <button type="button" class="cerrar" data-cerrar aria-label="Cerrar">×</button>
    <div class="detalle">
      <div class="detalle-fotos ${colorDe(p)}"><div class="detalle-tira">${fotos.map((f, i) => `<img src="${f}" alt="${esc(p.nombre)}${fotos.length > 1 ? `, foto ${i + 1}` : ''}">`).join('')}</div>
        ${fotos.length > 1 ? `<div class="puntos">${fotos.map((_, i) => `<i class="${i ? '' : 'activo'}"></i>`).join('')}</div>` : ''}</div>
      <div class="detalle-datos">
        <p class="detalle-tipo">${esc(p.tipo)} · ${esc(p.marca)}</p>
        <h2>${esc(p.nombre)}</h2>
        ${precio(p)}
        ${p.disponible === 1 ? '<p class="quedan">Solo queda 1</p>' : p.disponible > 1 && p.disponible <= 3 ? `<p class="quedan">Quedan ${p.disponible}</p>` : ''}
        <div class="detalle-compra">
          ${quedan > 1 ? `<div class="pasos"><button type="button" data-cant="-1" aria-label="Quitar una">−</button><output id="cantidad">1</output><button type="button" data-cant="1" aria-label="Agregar otra">+</button></div>` : ''}
          ${quedan > 0 ? `<button type="button" class="boton lleno" data-agregar="${p.id}">Agregar a mi bolsa</button>`
            : p.disponible > 0 ? '<button type="button" class="boton lleno" data-ver-bolsa>Ya está en tu bolsa. Verla</button>' : botonCompra(p)}
        </div>
        <div class="detalle-enlaces">
          ${negocio.whatsapp ? `<a target="_blank" rel="noopener" href="${esc(enlaceWa(`Hola, vi "${p.nombre}" en Perla y tengo una pregunta: ${enlacePieza(p)}`))}"><img src="/img/redes/whatsapp.png" alt="" width="20" height="20">Preguntar por esta pieza</a>` : ''}
          <button type="button" data-compartir="${p.id}">${icono('compartir')}Compartir</button>
        </div>
        ${p.descripcion ? `<p class="detalle-texto">${esc(p.descripcion)}</p>` : ''}
        ${p.combo && p.productosDelSet?.length ? `<ul class="incluye">${p.productosDelSet.map((c) => `<li><img src="${c.imagenId ? '/api/public/imagenes/' + c.imagenId : SIN_FOTO}" alt="">${c.cantidad > 1 ? c.cantidad + ' × ' : ''}${esc(c.nombre)}</li>`).join('')}</ul>` : ''}
      </div>
      ${pareja.length ? `<div class="pareja"><h3>Queda lindo con</h3><div>${pareja.map((x) => `<button type="button" data-abrir="${x.id}"><span class="${colorDe(x)}"><img src="${foto(x)}" alt="" loading="lazy"></span>${esc(x.nombre)}<b>${cop(x.precio)}</b></button>`).join('')}</div></div>` : ''}
    </div>`;
  $('#hoja-pieza').scrollTop = 0;
  const tira = $('.detalle-tira');
  tira.addEventListener('scroll', () => {
    const i = Math.round(tira.scrollLeft / tira.clientWidth);
    $$('.puntos i').forEach((x, j) => x.classList.toggle('activo', i === j));
  }, { passive: true });
}

async function compartir(p) {
  const datos = { title: p.nombre + ' · Perla', text: `${p.nombre} · ${cop(p.precio)}`, url: enlacePieza(p) };
  try {
    if (navigator.share) await navigator.share(datos);
    else { await navigator.clipboard.writeText(datos.url); avisar('Enlace copiado'); }
  } catch (e) { if (e.name !== 'AbortError') window.open('https://wa.me/?text=' + encodeURIComponent(datos.text + ' ' + datos.url), '_blank', 'noopener'); }
}

// ---------- Bolsa y pedido ----------

function dibujarBolsa() {
  const ls = lineas(), hoja = $('#hoja-bolsa');
  const cabeza = '<header><h2>Mi bolsa</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">×</button></header>';
  if (!ls.length) {
    hoja.innerHTML = `${cabeza}<div class="bolsa-vacia">${icono('corazon')}<p>Tu bolsa está esperando su primera pieza.</p><button type="button" class="boton lleno" data-cerrar>Seguir mirando</button></div>`;
    return;
  }
  const suma = subtotal(), entrega = cliente.entrega || 'RECOGIDA', pago = cliente.formaPago || 'ANTICIPADO';
  const meta = negocio.envioGratisDesde || 0, gratis = meta > 0 && suma >= meta;
  const domicilio = entrega === 'DOMICILIO' && !gratis ? negocio.costoDomicilio : 0;
  const opcion = (nombre, valor, texto, elegida) => `<label class="opcion"><input type="radio" name="${nombre}" value="${valor}" ${valor === elegida ? 'checked' : ''}><span>${texto}</span></label>`;
  hoja.innerHTML = `${cabeza}
    <form id="form-pedido">
      <ul class="bolsa-lista">${ls.map(({ p, n }) => `<li><span class="${colorDe(p)}"><img src="${foto(p)}" alt=""></span>
        <div><strong>${esc(p.nombre)}</strong><small>${cop(p.precio)}</small>
          <div class="pasos"><button type="button" data-menos="${p.id}" aria-label="Quitar una">−</button><output>${n}</output><button type="button" data-mas="${p.id}" aria-label="Agregar otra">+</button></div></div>
        <b>${cop(n * p.precio)}</b></li>`).join('')}</ul>
      ${meta ? `<div class="meta"><p>${gratis ? 'Tu domicilio es gratis' : `Te faltan <b>${cop(meta - suma)}</b> para el domicilio gratis`}</p><i style="--va:${Math.min(1, suma / meta)}"></i></div>` : ''}
      <fieldset><legend>¿Cómo lo recibes?</legend><div class="opciones">
        ${opcion('entrega', 'RECOGIDA', 'Lo recojo', entrega)}
        ${opcion('entrega', 'DOMICILIO', 'A domicilio' + (gratis ? ' (gratis)' : negocio.costoDomicilio ? ` (${cop(negocio.costoDomicilio)})` : ''), entrega)}</div></fieldset>
      <label class="campo">Nombre<input name="nombre" required value="${esc(cliente.nombre)}" autocomplete="name"></label>
      <label class="campo">Teléfono<input name="telefono" type="tel" required value="${esc(cliente.telefono)}" placeholder="300 000 0000" autocomplete="tel"></label>
      ${entrega === 'DOMICILIO' ? `<label class="campo">Dirección<input name="direccion" required value="${esc(cliente.direccion)}" placeholder="Calle, número y barrio" autocomplete="street-address"></label>` : ''}
      <label class="campo">¿Es para regalo o quieres decirnos algo? (opcional)<textarea name="observaciones" rows="2">${esc(cliente.observaciones)}</textarea></label>
      <fieldset><legend>¿Cómo pagas?</legend><div class="opciones">
        ${opcion('formaPago', 'ANTICIPADO', 'Transferencia o Nequi', pago)}
        ${opcion('formaPago', 'CONTRA_ENTREGA', 'Al recibir o recoger', pago)}</div></fieldset>
      <div class="bolsa-pie">
        <dl>${entrega === 'DOMICILIO' ? `<div><dt>Piezas</dt><dd>${cop(suma)}</dd></div><div><dt>Domicilio</dt><dd>${domicilio ? cop(domicilio) : gratis ? 'Gratis' : 'Se acuerda por WhatsApp'}</dd></div>` : ''}
          <div class="total"><dt>Total</dt><dd>${cop(suma + domicilio)}</dd></div></dl>
        ${negocio.whatsapp ? '<button class="boton lleno" id="enviar">Enviar pedido por WhatsApp</button>' : '<p>Por ahora no podemos recibir pedidos en línea. Vuelve pronto.</p>'}
        <p class="autoriza">Al enviarlo aceptas nuestros <button type="button" class="enlace" data-politica="terminos">términos</button> y el uso de tus datos según la <button type="button" class="enlace" data-politica="privacidad">política de privacidad</button>.</p>
      </div>
    </form>`;
}

function recordarFormulario(form) {
  cliente = { ...cliente, nombre: form.nombre.value, telefono: form.telefono.value, direccion: form.direccion?.value ?? cliente.direccion, observaciones: form.observaciones.value };
  guardar();
}

async function enviarPedido(form) {
  const boton = $('#enviar');
  // La ventana se abre antes de esperar al servidor; si no, el navegador la bloquea.
  const ventana = window.open('', '_blank');
  boton.disabled = true;
  boton.textContent = 'Enviando…';
  try {
    const r = await fetch('/api/public/pedidos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: form.nombre.value, telefono: form.telefono.value,
        tipoEntrega: cliente.entrega || 'RECOGIDA', formaPago: cliente.formaPago || 'ANTICIPADO',
        direccion: form.direccion?.value || null, observaciones: form.observaciones.value || null,
        items: lineas().map((l) => ({ productoId: l.p.id, cantidad: l.n })),
      }),
    });
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(datos.mensaje || 'No pudimos enviar el pedido. Intenta otra vez.');
    if (ventana) ventana.location = datos.whatsappUrl; else location.href = datos.whatsappUrl;
    bolsa = {};
    cliente.observaciones = '';
    guardar();
    $('#hoja-bolsa').innerHTML = `<header><h2>¡Listo!</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">×</button></header>
      <div class="bolsa-vacia">${icono('corazon')}<p>Tu pedido <b>${esc(datos.numero)}</b> por <b>${cop(datos.total)}</b> quedó registrado. Envía el mensaje en WhatsApp para que lo confirmemos.</p>
      <a class="boton lleno" href="${esc(datos.whatsappUrl)}" target="_blank" rel="noopener">Abrir WhatsApp</a></div>`;
    await cargarProductos();
    dibujarRejilla();
    pintarBolsa();
    $$('[data-compra]').forEach((c) => { const p = buscar(c.dataset.compra); if (p) c.innerHTML = botonCompra(p); });
  } catch (e) {
    ventana?.close();
    avisar(e.message);
    boton.disabled = false;
    boton.textContent = 'Enviar pedido por WhatsApp';
  }
}

// ---------- Que ventana esta abierta (segun la direccion) ----------

let abiertaAqui = false;
function abrir(hash) {
  // De una ventana a otra se reemplaza la direccion: "atras" siempre vuelve a la pagina.
  if ($('dialog[open]')) location.replace(hash);
  else { abiertaAqui = true; location.hash = hash; }
}
function cerrar() {
  if (abiertaAqui) history.back();
  else { history.replaceState(null, '', location.pathname); mostrarVentana(); }
}
function mostrarVentana() {
  const h = location.hash, pieza = h.startsWith('#p-') ? piezas.find((p) => p.id === Number(h.slice(3))) : null;
  const poner = (d, si) => { if (si && !d.open) d.showModal(); if (!si && d.open) d.close(); };
  if (pieza) dibujarDetalle(pieza);
  if (h === '#bolsa') dibujarBolsa();
  poner($('#hoja-pieza'), Boolean(pieza));
  poner($('#hoja-bolsa'), h === '#bolsa');
  if (!pieza && h !== '#bolsa') abiertaAqui = false;
}

function abrirMenu(si) {
  $('#menu').inert = !si;
  $('#cabeza').classList.toggle('abierta', si);
  $('#menu-btn').setAttribute('aria-expanded', String(si));
}

/** Cierra lo que este abierto y baja a una parte de la pagina. */
function irA(id, despues) {
  abrirMenu(false);
  const habia = $('dialog[open]');
  if (habia) cerrar();
  setTimeout(() => { despues?.(); bajarA(id); }, habia ? 260 : 0);
}

// ---------- Botones ----------

document.addEventListener('click', (e) => {
  const b = e.target.closest('button, a');
  if (!b) {
    if (e.target.matches('dialog[open]')) cerrar();       // tocar fuera de la ventana
    if (!e.target.closest('#cabeza')) abrirMenu(false);
    return;
  }
  const d = b.dataset;
  if (b.id === 'menu-btn') return abrirMenu(b.getAttribute('aria-expanded') !== 'true');
  if (b.id === 'bolsa-btn' || b.id === 'barra' || 'verBolsa' in d) return abrir('#bolsa');
  if (b.id === 'buscar-btn') return irA('piezas', () => $('#buscar')?.focus({ preventScroll: true }));
  if ('cerrar' in d) return cerrar();
  if (d.bajar) return irA(d.bajar);
  if (d.abrir) return abrir('#p-' + d.abrir);
  if (d.tipo) return irA('piezas', () => filtrar({ tipo: d.tipo, texto: '' }));
  if ('ficha' in d) return filtrar({ tipo: d.ficha, texto: '' });
  if (d.compartir) return compartir(buscar(d.compartir));
  if (d.mover) return $('#vitrina').scrollBy({ left: d.mover * $('.vitrina-pieza').offsetWidth, behavior: sinMovimiento ? 'auto' : 'smooth' });
  if (d.cant) {
    const p = buscar(location.hash.slice(3)), tope = p.disponible - (bolsa[p.id] || 0);
    cantidad = Math.max(1, Math.min(tope, cantidad + Number(d.cant)));
    $('#cantidad').textContent = cantidad;
    return;
  }
  if (d.agregar) {
    if (cambiar(d.agregar, cantidad)) { volar(b); dibujarBotonDetalle(d.agregar); }
    return;
  }
  if (d.mas || d.menos) {
    const id = d.mas || d.menos, caja = b.closest('[data-compra]'), primera = d.mas && !bolsa[id];
    if (cambiar(id, d.mas ? 1 : -1)) {
      if (primera) volar(b);
      if (b.closest('#hoja-bolsa')) { recordarFormulario($('#form-pedido')); dibujarBolsa(); }
      else caja?.querySelector(d.mas ? '[data-mas]' : '[data-menos], [data-mas]')?.focus({ preventScroll: true });
    }
    return;
  }
  if ('politica' in d) {
    irA('politicas', () => { const x = $$('.politica').find((t) => d.politica && t.dataset.titulo.includes(d.politica)); if (x) x.open = true; });
  }
});

/** Despues de agregar, el boton del detalle lleva a la bolsa. */
function dibujarBotonDetalle(id) {
  const p = buscar(id), quedan = p.disponible - (bolsa[id] || 0);
  $('.detalle-compra').innerHTML = `<button type="button" class="boton lleno" data-ver-bolsa>Agregada. Ver mi bolsa</button>${quedan > 0 ? `<button type="button" class="boton linea" data-agregar="${p.id}">Otra más</button>` : ''}`;
  cantidad = 1;
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'buscar') filtrar({ texto: e.target.value });
  const form = e.target.closest('#form-pedido');
  if (form) recordarFormulario(form);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'orden') filtrar({ orden: e.target.value });
  if (e.target.name === 'entrega' || e.target.name === 'formaPago') {
    cliente[e.target.name] = e.target.value;
    guardar();
    if (e.target.name === 'entrega') { dibujarBolsa(); $('[name="entrega"]:checked').focus({ preventScroll: true }); }
  }
});
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'form-pedido') enviarPedido(e.target); });
$$('dialog').forEach((d) => d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); }));   // tecla Escape
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirMenu(false); });
addEventListener('hashchange', mostrarVentana);
// Si la bolsa cambio en el catalogo principal (otra pestaña o el boton "atras"), se actualiza aqui.
const releer = () => { bolsa = leerBolsa(); pintarBolsa(); $$('[data-compra]').forEach((c) => { const p = buscar(c.dataset.compra); if (p) c.innerHTML = botonCompra(p); }); };
addEventListener('storage', (e) => { if (e.key === 'vivanta-carrito') releer(); });
addEventListener('pageshow', (e) => { if (e.persisted) releer(); });

// ---------- Encabezado, cinta y pie ----------

function urlSegura(texto) {
  let t = String(texto || '').trim();
  if (t && !/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t;
  try { const u = new URL(t); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; }
}

function dibujarMarco() {
  const n = negocio;
  const frases = ['Pide por WhatsApp', 'Sin crear cuenta', 'Paga al recibir o por transferencia', 'Recoge o recibe en casa'];
  if (n.envioGratisDesde > 0) frases.unshift('Domicilio gratis desde ' + cop(n.envioGratisDesde));
  const tira = frases.map((f) => `<span>${esc(f)}</span>${icono('corazon')}`).join('');
  $('#cinta').innerHTML = `<div>${tira}</div><div aria-hidden="true">${tira}</div><div aria-hidden="true">${tira}</div>`;

  $('#menu-lista').innerHTML = tiposConPiezas().map(([t, c]) => `<li><button type="button" data-tipo="${esc(t)}">${esc(t)}<small>${c}</small></button></li>`).join('')
    + `<li><button type="button" data-bajar="como">Cómo comprar</button></li>
      <li class="con-politicas"><button type="button" data-politica="">Políticas</button></li>
      <li><a href="/catalogo/">Belleza y perfumería en ${esc(n.nombreNegocio)}${icono('flecha')}</a></li>`;

  const red = (img, nombre, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="/img/redes/${img}.png" alt="" width="28" height="28">${nombre}</a>` : '';
  $('#pie').innerHTML = `
    <img class="pie-logo" src="/perla/img/perla-logo-blanco.webp" alt="Perla" width="640" height="478" loading="lazy">
    <nav class="redes" aria-label="Redes sociales">${n.whatsapp ? red('whatsapp', 'WhatsApp', 'https://wa.me/' + telWa(n.whatsapp)) : ''}${red('instagram', 'Instagram', urlSegura(n.instagram))}${red('facebook', 'Facebook', urlSegura(n.facebook))}${red('tiktok', 'TikTok', urlSegura(n.tiktok))}</nav>
    ${n.direccion || n.horarios ? `<p class="lugar">${n.direccion ? `<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n.direccion)}">${esc(n.direccion)}</a>` : ''}${n.direccion && n.horarios ? '<br>' : ''}${esc(n.horarios || '')}</p>` : ''}
    <a class="boton claro" href="/catalogo/">Ver belleza y perfumería</a>
    <p class="derechos">© ${new Date().getFullYear()} Perla, por ${esc(n.nombreNegocio)}</p>`;

  if (n.whatsapp) {
    $('#ayuda').href = enlaceWa('Hola, estoy viendo Perla y necesito ayuda para escoger.');
    $('#ayuda').hidden = false;
  }
}

async function cargarPoliticas() {
  let lista = [];
  try { lista = await (await fetch('/api/public/politicas')).json(); } catch { return; }
  if (!Array.isArray(lista) || !lista.length || !$('#politicas')) return;
  $('#politicas').innerHTML = '<h2>Políticas</h2>' + lista.map((p) => `<details class="politica" data-titulo="${esc(normalizar(p.titulo))}"><summary>${esc(p.titulo)}</summary><div>${politicaHtml(p.texto)}</div></details>`).join('');
  $('#politicas').hidden = false;
  document.body.classList.add('hay-politicas');
}

// ---------- Inicio ----------

/** Trae los productos. Si alguno de los dos catalogos falla, no se borra nada de la bolsa. */
async function cargarProductos() {
  const traer = async (ruta) => { const r = await fetch(ruta); if (!r.ok) throw new Error(ruta); return r.json(); };
  const [perla, principal] = await Promise.all([traer('/api/public/perla'), traer('/api/public/catalogo').catch(() => null)]);
  negocio = perla.negocio;
  piezas = perla.productos.map((p) => ({ ...p, imagenes: p.imagenes || [], tipo: tipoDe(p) })).sort((a, b) => b.id - a.id);
  otros = (principal?.productos || []).map((p) => ({ ...p, imagenes: p.imagenes || [] }));
  if (perla.habilitado && principal) {
    Object.keys(bolsa).forEach((id) => { if (!buscar(id)) delete bolsa[id]; });
    guardar();
  }
  return perla.habilitado;
}

async function iniciar() {
  if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]);
  $('#portada').classList.add('escrita');
  let abierto;
  try { abierto = await cargarProductos(); } catch {
    $('#contenido').innerHTML = '<p class="cargando">No pudimos abrir el catálogo. <button type="button" class="enlace" onclick="location.reload()">Intentar otra vez</button></p>';
    return;
  }
  dibujarMarco();
  pintarBolsa();
  if (!abierto || !piezas.length) {
    $('#contenido').innerHTML = '<p class="cargando">Estamos preparando las piezas. Vuelve pronto o mira <a href="/catalogo/">belleza y perfumería</a>.</p>';
    return;
  }
  dibujarPagina();
  mostrarVentana();
  // Desde el buscador del catalogo principal se llega con ?q=aretes.
  const q = new URLSearchParams(location.search).get('q');
  if (q) { filtrar({ texto: q }); bajarA('piezas'); }
  cargarPoliticas();
}

// El boton de ayuda saluda en la portada y luego se encoge, para no tapar las piezas.
addEventListener('scroll', () => $('#ayuda').classList.toggle('corta', scrollY > 420), { passive: true });
iniciarCollar($('#collar'));
iniciar();
