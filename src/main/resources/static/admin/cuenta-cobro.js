// =====================================================================
// CUENTA DE COBRO: todo lo que debe un cliente, en un PDF para enviarle.
// Se dibuja en el navegador (sin librerías) y cada hoja va en el PDF como imagen,
// para que salga con el logo, las letras y el color del negocio.
// Usa $, cop, fecha, telWa, negocio, api... de app.js.
// =====================================================================

const HOJA = { ancho: 612, alto: 792, margen: 46, escala: 2.5 }; // tamaño carta, en puntos

/** Compras activas con saldo, de la más antigua a la más nueva. */
const comprasPendientes = (ventas) => ventas.filter((v) => v.estado === 'ACTIVA' && v.saldo > 0)
  .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
const diaVence = (iso) => fecha(iso + 'T00:00'); // sin hora, el navegador la correria un dia

/** Texto para WhatsApp con el detalle de cada compra. */
function textoCuentaCobro(c, pendientes) {
  const nombres = (v) => {
    const todos = v.items.map((i) => (i.cantidad > 1 ? i.cantidad + ' × ' : '') + i.productoNombre);
    return todos.slice(0, 4).join(', ') + (todos.length > 4 ? ` y ${todos.length - 4} más` : '');
  };
  const visibles = pendientes.slice(0, 12);
  return [
    `Hola ${c.nombre.trim().split(/\s+/)[0]}, te saludamos de ${negocio.nombreNegocio}. Este es el resumen de tus compras pendientes:`,
    '',
    ...visibles.map((v) => `• ${fecha(v.fechaHora)}: ${nombres(v)}. ${v.pagado ? `Valor ${cop(v.total)}, abonado ${cop(v.pagado)}, ` : ''}${v.pagado ? 'debes' : 'Debes'} ${cop(v.saldo)}${v.fechaVencimiento ? ` (fecha límite: ${diaVence(v.fechaVencimiento)})` : ''}`),
    ...(pendientes.length > visibles.length ? [`• Y ${pendientes.length - visibles.length} compras más: ${cop(pendientes.slice(12).reduce((s, v) => s + v.saldo, 0))}`] : []),
    '',
    `*Total por pagar: ${cop(pendientes.reduce((s, v) => s + v.saldo, 0))}*`,
    ...(negocio.datosPago ? ['', 'Puedes pagar así:', negocio.datosPago] : []),
    '',
    '¡Muchas gracias!',
  ].join('\n');
}

/** Carga el logo sin "manchar" el lienzo; si no se puede, la cuenta sale con el nombre del negocio. */
async function logoParaLienzo(url) {
  if (!url) return null;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const local = URL.createObjectURL(await r.blob());
    const img = new Image();
    img.src = local;
    await img.decode().finally(() => URL.revokeObjectURL(local));
    return img.width && img.height ? img : null;
  } catch { return null; }
}

/** Dibuja la cuenta y devuelve una hoja (canvas) o varias si no cabe en una. */
async function hojasCuentaCobro(c, pendientes) {
  const { ancho, alto, margen, escala } = HOJA;
  const derecha = ancho - margen;
  const principal = '#' + (negocio.colorPrincipal || '#C65360').slice(1).match(/../g).map((x) => Math.round(parseInt(x, 16) * 0.83).toString(16).padStart(2, '0')).join('');
  const TEXTO = '#2A161B', SUAVE = '#74575E', LINEA = '#EADFE0';
  const [logo] = await Promise.all([logoParaLienzo(negocio.logoUrl),
    ...['400 10px Figtree', '600 10px Figtree', '700 10px Figtree', '600 20px Jost'].map((f) => document.fonts.load(f).catch(() => null))]);

  const hojas = [];
  let x, y;
  const letra = (tam, peso = 400, familia = 'Figtree, "Segoe UI", sans-serif') => { x.font = `${peso} ${tam}px ${familia}`; };
  const escribir = (t, px, py, { color = TEXTO, lado = 'left' } = {}) => { x.fillStyle = color; x.textAlign = lado; x.fillText(t, px, py); };
  const linea = (py, color = LINEA) => { x.fillStyle = color; x.fillRect(margen, py, derecha - margen, 1); };
  /** Parte un texto en renglones que quepan en el ancho (con la letra actual). */
  const renglones = (texto, max) => String(texto).split('\n').flatMap((parrafo) => {
    const salida = [''];
    for (let palabra of parrafo.split(/\s+/)) {
      while (x.measureText(palabra).width > max) { // palabra mas larga que el renglon
        let n = palabra.length;
        while (n > 1 && x.measureText(palabra.slice(0, n)).width > max) n--;
        salida.push(palabra.slice(0, n)); palabra = palabra.slice(n);
      }
      const junto = (salida.at(-1) + ' ' + palabra).trim();
      if (x.measureText(junto).width <= max) salida[salida.length - 1] = junto; else salida.push(palabra);
    }
    return salida.filter((r, i) => r || i || salida.length === 1);
  });
  const nuevaHoja = () => {
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho * escala; lienzo.height = alto * escala;
    x = lienzo.getContext('2d');
    x.scale(escala, escala);
    x.fillStyle = '#fff'; x.fillRect(0, 0, ancho, alto);
    x.fillStyle = principal; x.fillRect(0, 0, ancho, 7);
    hojas.push(lienzo);
    y = 40;
  };
  /** Pasa a otra hoja si lo que sigue no cabe (abajo queda libre el pie). */
  const cabe = (necesita) => { if (y + necesita > alto - 62) { nuevaHoja(); y = 52; return false; } return true; };

  // ---------- Encabezado ----------
  nuevaHoja();
  let bajoLogo = y;
  if (logo) {
    const f = Math.min(150 / logo.width, 62 / logo.height);
    x.drawImage(logo, margen, y, logo.width * f, logo.height * f);
    bajoLogo = y + logo.height * f + 14;
  } else {
    letra(22, 600, 'Jost, sans-serif');
    escribir(negocio.nombreNegocio, margen, y + 20, { color: principal });
    bajoLogo = y + 38;
  }
  letra(9.5);
  for (const dato of [logo && negocio.nombreNegocio, negocio.telefono && 'Tel. ' + negocio.telefono, negocio.correo].filter(Boolean)) {
    escribir(dato, margen, bajoLogo, { color: SUAVE }); bajoLogo += 13;
  }
  letra(22, 600, 'Jost, sans-serif');
  escribir('Cuenta de cobro', derecha, y + 20, { color: principal, lado: 'right' });
  letra(10.5);
  escribir(fecha(new Date()), derecha, y + 38, { color: SUAVE, lado: 'right' });
  y = Math.max(bajoLogo, y + 52) + 8;
  linea(y); y += 24;

  // ---------- Cliente y total ----------
  const total = pendientes.reduce((s, v) => s + v.saldo, 0);
  letra(15, 600);
  const nombre = renglones(c.nombre, 250).slice(0, 2);
  x.fillStyle = '#F8F5F5'; x.beginPath(); x.roundRect(margen, y, derecha - margen, 70, 10); x.fill();
  letra(9.5); escribir('Cliente', margen + 16, y + 21, { color: SUAVE });
  letra(15, 600); nombre.forEach((r, i) => escribir(r, margen + 16, y + 40 + i * 17));
  letra(9.5); escribir('Total por pagar', derecha - 16, y + 21, { color: SUAVE, lado: 'right' });
  letra(26, 600, 'Jost, sans-serif'); escribir(cop(total), derecha - 16, y + 50, { color: principal, lado: 'right' });
  y += 98;

  // ---------- Compras ----------
  const titulo = (v, sigue) => {
    letra(11.5, 700); escribir(`Compra del ${fecha(v.fechaHora)}${sigue ? ' (continuación)' : ''}`, margen, y);
    letra(9.5); escribir(v.numero, derecha, y, { color: SUAVE, lado: 'right' });
    y += 19;
  };
  for (const v of pendientes) {
    cabe(95);
    titulo(v);
    for (const i of v.items) {
      letra(10.5);
      const partes = renglones(`${i.cantidad} × ${i.productoNombre}`, derecha - margen - 90);
      if (!cabe(partes.length * 14)) titulo(v, true);
      letra(10.5);
      escribir(cop(i.total), derecha, y, { lado: 'right' });
      for (const r of partes) { escribir(r, margen, y); y += 14; }
      y += 2;
    }
    const cuentas = [
      v.descuentoGlobal && ['Descuento', '−' + cop(v.descuentoGlobal)],
      v.cargoDomicilio && ['Domicilio', cop(v.cargoDomicilio)],
      (v.pagado || v.descuentoGlobal || v.cargoDomicilio || v.items.length > 1) && ['Valor de la compra', cop(v.total)],
      v.pagado && ['Abonado', '−' + cop(v.pagado)],
    ].filter(Boolean);
    if (!cabe(cuentas.length * 14 + 34)) titulo(v, true);
    y += 4;
    letra(10);
    for (const [t, valor] of cuentas) {
      escribir(t, derecha - 95, y, { color: SUAVE, lado: 'right' }); escribir(valor, derecha, y, { color: SUAVE, lado: 'right' }); y += 14;
    }
    if (v.fechaVencimiento) escribir('Fecha límite de pago: ' + diaVence(v.fechaVencimiento), margen, y + 1, { color: SUAVE });
    letra(11, 700);
    escribir('Debes', derecha - 95, y + 1, { lado: 'right' }); escribir(cop(v.saldo), derecha, y + 1, { lado: 'right' });
    y += 14; linea(y); y += 23;
  }

  // ---------- Total y cómo pagar ----------
  letra(11);
  const pago = negocio.datosPago ? renglones(negocio.datosPago, derecha - margen - 32) : [];
  cabe(pago.length ? pago.length * 15 + 74 : 20);
  letra(13, 700); escribir('Total por pagar', derecha - 110, y + 6, { lado: 'right' });
  letra(17, 600, 'Jost, sans-serif'); escribir(cop(total), derecha, y + 7, { color: principal, lado: 'right' });
  y += 34;
  if (pago.length) {
    x.fillStyle = '#F8F5F5'; x.beginPath(); x.roundRect(margen, y, derecha - margen, pago.length * 15 + 40, 10); x.fill();
    letra(11, 700); escribir('Cómo pagar', margen + 16, y + 22);
    letra(11); pago.forEach((r, i) => escribir(r, margen + 16, y + 40 + i * 15));
  }

  // ---------- Pie de cada hoja ----------
  hojas.forEach((h, i) => {
    x = h.getContext('2d');
    letra(8.5);
    escribir('Resumen informal de compras pendientes. No reemplaza la factura electrónica.', margen, alto - 30, { color: SUAVE });
    if (hojas.length > 1) escribir(`Hoja ${i + 1} de ${hojas.length}`, derecha, alto - 30, { color: SUAVE, lado: 'right' });
  });
  return hojas;
}

/** Arma un PDF con una imagen por hoja. */
async function pdfDeHojas(hojas) {
  const partes = [], inicios = [];
  let largo = 0;
  const poner = (p) => { const b = typeof p === 'string' ? new TextEncoder().encode(p) : p; partes.push(b); largo += b.length; };
  const objeto = (n, ...contenido) => { inicios[n] = largo; poner(`${n} 0 obj\n`); contenido.forEach(poner); poner('\nendobj\n'); };
  poner('%PDF-1.4\n');
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objeto(2, `<< /Type /Pages /Count ${hojas.length} /Kids [${hojas.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  for (const [i, h] of hojas.entries()) {
    const n = 3 + i * 3;
    const jpg = new Uint8Array(await (await new Promise((listo) => h.toBlob(listo, 'image/jpeg', 0.92))).arrayBuffer());
    const dibujo = `q ${HOJA.ancho} 0 0 ${HOJA.alto} 0 0 cm /I Do Q`;
    objeto(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${HOJA.ancho} ${HOJA.alto}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    objeto(n + 1, `<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`);
    objeto(n + 2, `<< /Type /XObject /Subtype /Image /Width ${h.width} /Height ${h.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream');
  }
  const tabla = largo;
  poner(`xref\n0 ${inicios.length}\n0000000000 65535 f \n${inicios.slice(1).map((d) => String(d).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${inicios.length} /Root 1 0 R >>\nstartxref\n${tabla}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' });
}

/** Ventana con la vista previa y las formas de enviar la cuenta. */
async function abrirCuentaCobro(id, recargar) {
  const [d, config] = await Promise.all([api('/api/clientes/' + id), api('/api/configuracion')]);
  negocio = config;
  const c = d.cliente;
  const pendientes = comprasPendientes(d.ventas);
  if (!pendientes.length) { avisar(`${c.nombre} no tiene compras pendientes`); return; }
  const hojas = await hojasCuentaCobro(c, pendientes);
  const nombreArchivo = `Cuenta de cobro ${c.nombre.replace(/[\\/:*?"<>|]+/g, ' ').trim()} ${hoyISO()}.pdf`;
  const archivo = new File([await pdfDeHojas(hojas)], nombreArchivo, { type: 'application/pdf' });
  const url = URL.createObjectURL(archivo);
  // En el celular se comparte con el PDF adjunto; en el PC se descarga.
  const comparte = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [archivo] });
  const m = abrirModal('Cuenta de cobro', `
    ${negocio.datosPago ? '' : '<p class="aviso-cobro">Aún no dice cómo pagar. Escribe tu Nequi o cuenta en <a href="#configuracion" data-cerrar>Configuración</a>, en la parte de Recibos.</p>'}
    <div class="hojas-cobro"></div>
    ${c.telefono ? '' : `<p class="aviso-cobro">${esc(c.nombre)} no tiene teléfono guardado. <button type="button" class="pequeno" data-tel>Añadir teléfono</button></p>`}
    <div class="modal-pie">
      ${c.telefono ? `<a class="boton" target="_blank" rel="noopener" href="https://wa.me/${telWa(c.telefono)}?text=${encodeURIComponent(textoCuentaCobro(c, pendientes))}">${icono('whatsapp', 18)}Enviar solo mensaje</a>` : ''}
      <a class="boton ${comparte ? '' : 'primario'}" href="${url}" download="${esc(nombreArchivo)}">Descargar PDF</a>
      ${comparte ? '<button type="button" class="primario" data-compartir>Compartir PDF</button>' : ''}
    </div>`, { grande: true });
  hojas.forEach((h, i) => { h.setAttribute('role', 'img'); h.setAttribute('aria-label', `Cuenta de cobro de ${c.nombre}, hoja ${i + 1} de ${hojas.length}`); $('.hojas-cobro', m).append(h); });
  $('[data-tel]', m)?.addEventListener('click', () => formularioCliente(c, () => { recargar(); intentar(() => abrirCuentaCobro(id, recargar)); }));
  $('[data-compartir]', m)?.addEventListener('click', () => navigator.share({ files: [archivo], title: 'Cuenta de cobro' })
    .catch((e) => { if (e.name !== 'AbortError') avisar('No se pudo compartir. Usa Descargar PDF.', 'error'); }));
}
