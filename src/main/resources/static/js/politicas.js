// Texto de las politicas. Lo usan el catalogo principal y el de Perla.

/**
 * Convierte el texto de una politica en HTML. Formato sencillo (el mismo del admin):
 * "1. Titulo" = subtitulo, "## Texto" = subtitulo menor, "* algo" = viñeta, linea en blanco = otro parrafo.
 * Todo se escapa primero; los correos se vuelven enlaces.
 */
function politicaHtml(texto) {
  // Correos -> mailto; "WhatsApp: 313 648 6460" -> enlace a WhatsApp (numero de Colombia de 10 digitos).
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enlazar = (t) => esc(t)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (c) => `<a href="mailto:${c}">${c}</a>`)
    .replace(/(WhatsApp:\s*)(3\d{2}[ .-]?\d{3}[ .-]?\d{4})/gi,
      (_, a, n) => `${a}<a href="https://wa.me/57${n.replace(/\D/g, '')}" target="_blank" rel="noopener">${n}</a>`);
  return String(texto || '').replace(/\r/g, '').split(/\n\s*\n/).map((parrafo) => {
    const filas = parrafo.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!filas.length) return '';
    if (filas.every((l) => /^[*-]\s/.test(l))) return '<ul>' + filas.map((l) => '<li>' + enlazar(l.slice(2)) + '</li>').join('') + '</ul>';
    if (filas.length === 1 && /^\d+\.\s/.test(filas[0])) {
      // "1. ENVÍOS NACIONALES" en mayúsculas sostenidas se muestra como "1. Envíos nacionales".
      const t = filas[0] === filas[0].toLocaleUpperCase('es')
        ? filas[0].toLocaleLowerCase('es').replace(/^(\d+\.\s*)(\p{L})/u, (_, a, b) => a + b.toLocaleUpperCase('es'))
        : filas[0];
      return '<h4>' + esc(t) + '</h4>';
    }
    if (filas.length === 1 && filas[0].startsWith('## ')) return '<h5>' + esc(filas[0].slice(3)) + '</h5>';
    return '<p>' + filas.map(enlazar).join('<br>') + '</p>';
  }).join('');
}
