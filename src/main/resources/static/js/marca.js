// =====================================================================
// Marca del negocio: color principal y pestaña del navegador.
// Lo usan el catálogo, el admin, el inicio de sesión, los recibos y los reportes.
//
// Cada tono rosado de los estilos es una variable --m-xxxxxx (xxxxxx = el color de Vivanta).
// Cuando el negocio elige otro color, cada tono se recalcula mezclando el color nuevo
// con blanco (w) o negro (k) en la misma proporción en que salía del rosado de Vivanta.
// =====================================================================

const COLOR_VIVANTA = "#C65360";
/** tono: [w|k, proporción del color principal, transparencia opcional] */
const TONOS = {
  "c65360": ["w", 1],
  "9e354a": ["k", 0.75],
  "f3d8d8": ["w", 0.24],
  "f8e8e6": ["w", 0.14],
  "2f2024": ["k", 0.28],
  "e7c9c6": ["w", 0.34],
  "4a1726": ["k", 0.35],
  "713b49": ["k", 0.63],
  "b04856": ["k", 0.88],
  "fdf3f1": ["w", 0.08],
  "d9b3b3": ["w", 0.5],
  "f1dedb": ["w", 0.21],
  "5a2933": ["k", 0.48],
  "b94656": ["k", 0.91],
  "d46e79": ["w", 0.82],
  "5a1b2a40": ["k", 0.42, "40"],
  "713b4910": ["k", 0.63, "10"],
  "c98d96": ["w", 0.73],
  "40262d": ["k", 0.37],
  "c6536026": ["w", 1, "26"],
  "713b4920": ["k", 0.63, "20"],
  "713b4930": ["k", 0.63, "30"],
  "713b4926": ["k", 0.63, "26"],
  "f2d2cb": ["w", 0.29],
  "e9c8d5": ["w", 0.29],
  "d9b4c4": ["w", 0.45],
  "8c3e61": ["k", 0.8],
  "4b202222": ["k", 0.37, "22"],
  "70404a": ["k", 0.63],
  "4a202a": ["k", 0.39],
  "3f3031": ["k", 0.39],
  "e4b8bb": ["w", 0.43],
  "481c2a": ["k", 0.39],
  "e9b2a0": ["w", 0.52],
  "efdadd": ["w", 0.23],
  "713b4922": ["k", 0.63, "22"],
  "7a3045": ["k", 0.65],
  "713b4912": ["k", 0.63, "12"],
  "efc5c6": ["w", 0.34],
  "8a4a57": ["k", 0.76],
  "21151b80": ["k", 0.2, "80"],
  "32161d25": ["k", 0.27, "25"],
  "f3e4e2": ["w", 0.17],
  "f0e7e4": ["w", 0.17],
  "713b4908": ["k", 0.63, "08"],
  "f9e8e5": ["w", 0.15],
  "4b2732": ["k", 0.42],
  "f6ecea": ["w", 0.12],
  "f0dedb": ["w", 0.21],
  "4a3a3e": ["k", 0.47],
  "f1dadd": ["w", 0.22],
  "382a30": ["k", 0.35],
  "e4c5ca": ["w", 0.37],
  "c6536040": ["w", 1, "40"],
  "713b4918": ["k", 0.63, "18"],
  "b0485633": ["k", 0.88, "33"],
  "4a172640": ["k", 0.35, "40"],
  "8e3541": ["k", 0.7],
  "e07784": ["w", 0.73],
  "ea8d98": ["w", 0.59],
  "4a2f35": ["k", 0.43],
};

function hexARgb(hex) {
  const h = String(hex || "").replace("#", "");
  return /^[0-9a-f]{6}$/i.test(h) ? [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) : null;
}

/** Pone las variables de color a partir del color principal (#RRGGBB). */
function aplicarColorMarca(color, recordar = true) {
  const base = hexARgb(color);
  const raiz = document.documentElement.style;
  if (!base || color.toUpperCase() === COLOR_VIVANTA) {
    // Sin color o con el de Vivanta: valen los tonos que ya traen los estilos.
    Object.keys(TONOS).forEach((t) => raiz.removeProperty("--m-" + t));
  } else {
    for (const [tono, [con, p, alfa]] of Object.entries(TONOS)) {
      const otro = con === "w" ? 255 : 0;
      const hex = base.map((v) => Math.round(v * p + otro * (1 - p)).toString(16).padStart(2, "0")).join("");
      raiz.setProperty("--m-" + tono, "#" + hex + (alfa || ""));
    }
  }
  // La barra del navegador en el celular toma el mismo color.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", base ? color : COLOR_VIVANTA);
  if (recordar) { try { localStorage.setItem("color-marca", color || ""); } catch { /* sin almacenamiento */ } }
}

/** Icono de la pestaña del navegador. */
function aplicarIconoMarca(url) {
  if (!url) return;
  let enlace = document.querySelector("link[rel=\"icon\"]");
  if (!enlace) { enlace = document.createElement("link"); enlace.rel = "icon"; document.head.append(enlace); }
  enlace.href = url;
}

// Mientras llegan los datos, se usa el último color visto (así la página no cambia de color al cargar).
try { const guardado = localStorage.getItem("color-marca"); if (guardado) aplicarColorMarca(guardado, false); } catch { /* sin almacenamiento */ }

/**
 * Pone el logo del negocio en cada <img data-logo-marca>. Si el negocio aún no subió logo,
 * en su lugar se escribe el nombre (así un negocio nuevo no muestra el logo de otro).
 */
function pintarLogosMarca(marca) {
  document.querySelectorAll('img[data-logo-marca]').forEach((img) => {
    let nombre = img.nextElementSibling?.classList.contains('logo-nombre') ? img.nextElementSibling : null;
    if (marca.logoUrl) {
      img.src = marca.logoUrl;
      img.alt = marca.nombreNegocio || '';
      img.hidden = false;
      if (nombre) nombre.hidden = true;
      return;
    }
    img.hidden = true;
    if (!nombre) {
      nombre = document.createElement('span');
      nombre.className = 'logo-nombre';
      img.after(nombre);
    }
    nombre.textContent = marca.nombreNegocio || '';
    nombre.hidden = false;
  });
}

/** Trae la marca del negocio (es pública) y la aplica: color, icono y logos. */
async function cargarMarca() {
  try {
    const marca = await (await fetch('/api/public/marca')).json();
    aplicarColorMarca(marca.colorPrincipal);
    aplicarIconoMarca(marca.iconoUrl);
    pintarLogosMarca(marca);
    return marca;
  } catch {
    return null;
  }
}
