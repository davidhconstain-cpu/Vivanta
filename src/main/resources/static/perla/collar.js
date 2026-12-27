// =====================================================================
// El collar de perlas de la portada.
// Cada perla es un punto con peso; las vecinas se mantienen a la misma distancia.
// Con eso basta para que el collar caiga, se balancee al bajar la pagina
// y se mueva cuando se toca. (La tecnica se llama "integracion de Verlet".)
// =====================================================================

function iniciarCollar(lienzo) {
  const pincel = lienzo.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ancho = 0, alto = 0, escala = 1;
  let perlas = [];
  let dibujos = new Map();       // una imagen lista por cada tamaño de perla
  let visible = true, cuadro = 0, empujeScroll = 0, ultimoScroll = scrollY;

  /** Dibuja una vez la perla de radio r; despues solo se copia (es mucho mas rapido). */
  function perlaDibujada(r) {
    const clave = Math.round(r * 2);
    if (dibujos.has(clave)) return dibujos.get(clave);
    const m = r + 3;
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(m * 2 * escala);
    const p = c.getContext('2d');
    p.scale(escala, escala);
    p.translate(m, m);
    p.shadowColor = 'rgba(58,32,92,.35)';
    p.shadowBlur = 3 * escala;
    p.shadowOffsetY = 1.2 * escala;
    const cuerpo = p.createRadialGradient(-r * .32, -r * .38, r * .05, 0, 0, r);
    cuerpo.addColorStop(0, '#FFFFFD');
    cuerpo.addColorStop(.38, '#FBF4F0');
    cuerpo.addColorStop(.72, '#EECFC9');
    cuerpo.addColorStop(.93, '#C3A3D6');
    cuerpo.addColorStop(1, '#D9C3E6');
    p.fillStyle = cuerpo;
    p.beginPath(); p.arc(0, 0, r, 0, Math.PI * 2); p.fill();
    p.shadowColor = 'transparent';
    p.fillStyle = 'rgba(255,255,255,.95)';
    p.beginPath(); p.ellipse(-r * .34, -r * .4, r * .22, r * .15, -.7, 0, Math.PI * 2); p.fill();
    dibujos.set(clave, c);
    return c;
  }

  /** Reparte las perlas a lo largo de una curva de la profundidad pedida: pequeñas arriba, grandes al centro. */
  function armar() {
    const caja = lienzo.getBoundingClientRect();
    ancho = caja.width; alto = caja.height;
    escala = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = ancho * escala; lienzo.height = alto * escala;
    dibujos = new Map();
    const medio = ancho > 900 ? Math.min(ancho * .36, 520) : ancho / 2 + 6;
    const hondo = parseFloat(getComputedStyle(lienzo).getPropertyValue('--hondo')) || alto * .6;
    const curva = (t) => ({ x: ancho / 2 + (t * 2 - 1) * medio, y: hondo * (1 - (t * 2 - 1) ** 2) - 14 });
    let largo = 0, antes = curva(0);
    for (let i = 1; i <= 200; i++) { const q = curva(i / 200); largo += Math.hypot(q.x - antes.x, q.y - antes.y); antes = q; }
    const menor = ancho > 900 ? 6 : 4.4, mayor = ancho > 900 ? 13 : 9.5;
    const radio = (t) => menor + (mayor - menor) * Math.sin(Math.PI * t) ** 2;
    let n = 20;
    const suma = (k) => { let s = 0; for (let i = 0; i < k; i++) s += radio(i / (k - 1)) * 2; return s; };
    while (suma(n + 2) < largo) n += 2;
    n += 1;                      // numero impar: siempre hay una perla en el centro, la del corazon
    perlas = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1), q = curva(t);
      // Empieza recogido arriba y cae solo; con "menos movimiento" empieza ya en su sitio.
      const y = quieto ? q.y : -20 + (q.y + 20) * .12;
      return { x: q.x, y, px: q.x, py: y, r: radio(t), fija: i === 0 || i === n - 1, ax: q.x, ay: -14 };
    });
    if (quieto) { for (let i = 0; i < 500; i++) paso(0); }
    dibujar();
  }

  function paso(tiempo) {
    const brisa = Math.sin(tiempo / 1700) * .012 + Math.sin(tiempo / 610) * .005;
    for (const p of perlas) {
      if (p.fija) { p.x = p.ax; p.y = p.ay; continue; }
      const vx = (p.x - p.px) * .988, vy = (p.y - p.py) * .988;
      p.px = p.x; p.py = p.y;
      p.x += Math.max(-26, Math.min(26, vx)) + brisa;
      p.y += Math.max(-26, Math.min(26, vy)) + .34 + empujeScroll;
    }
    empujeScroll *= .8;
    for (let k = 0; k < 40; k++) {
      // Se recorre en los dos sentidos para que el tiron llegue igual a ambos lados.
      const alReves = k % 2;
      for (let j = 1; j < perlas.length; j++) {
        const i = alReves ? perlas.length - j : j;
        const a = perlas[i - 1], b = perlas[i];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .001;
        const sobra = (d - (a.r + b.r) * .985) / d;
        if (a.fija) { b.x -= dx * sobra; b.y -= dy * sobra; }
        else if (b.fija) { a.x += dx * sobra; a.y += dy * sobra; }
        else { a.x += dx * sobra / 2; a.y += dy * sobra / 2; b.x -= dx * sobra / 2; b.y -= dy * sobra / 2; }
      }
    }
  }

  /** El dije: el corazon de linea de la marca, colgado de la perla del centro. */
  function corazon(p, giro) {
    const s = p.r * 2.1;
    pincel.save();
    pincel.translate(p.x, p.y + p.r * .8);
    pincel.rotate(giro);
    pincel.strokeStyle = '#FFFFFD';
    pincel.lineWidth = Math.max(2.4, p.r * .3);
    pincel.lineJoin = pincel.lineCap = 'round';
    pincel.beginPath();
    pincel.arc(0, s * .16, s * .15, 0, Math.PI * 2);
    pincel.stroke();
    pincel.beginPath();
    pincel.moveTo(0, s * .62);
    pincel.bezierCurveTo(-s * .2, s * .16, -s * 1.02, s * .22, -s * .92, s * .9);
    pincel.bezierCurveTo(-s * .84, s * 1.38, -s * .3, s * 1.66, 0, s * 2.02);
    pincel.bezierCurveTo(s * .3, s * 1.66, s * .84, s * 1.38, s * .92, s * .9);
    pincel.bezierCurveTo(s * 1.02, s * .22, s * .2, s * .16, 0, s * .62);
    pincel.stroke();
    pincel.restore();
  }

  function dibujar() {
    pincel.setTransform(escala, 0, 0, escala, 0, 0);
    pincel.clearRect(0, 0, ancho, alto);
    const c = (perlas.length - 1) / 2;
    corazon(perlas[c], Math.atan2(perlas[c + 1].y - perlas[c - 1].y, perlas[c + 1].x - perlas[c - 1].x));
    for (const p of perlas) {
      const imagen = perlaDibujada(p.r), lado = imagen.width / escala;
      pincel.drawImage(imagen, p.x - lado / 2, p.y - lado / 2, lado, lado);
    }
  }

  // Los pasos van a 60 por segundo aunque la pantalla sea de 120.
  let previo = 0, pendiente = 0;
  function animar(ahora) {
    cuadro = 0;
    pendiente = Math.min(pendiente + (previo ? ahora - previo : 16.7), 50);
    previo = ahora;
    while (pendiente >= 16.6) { paso(ahora); pendiente -= 16.7; }
    dibujar();
    if (visible) cuadro = requestAnimationFrame(animar);
  }
  const arrancar = () => { if (!quieto && visible && !cuadro) { previo = 0; cuadro = requestAnimationFrame(animar); } };

  /** El dedo o el mouse arrastra las perlas cercanas en la direccion en que se mueve. */
  let dedo = null;
  lienzo.parentElement.addEventListener('pointermove', (e) => {
    const caja = lienzo.getBoundingClientRect();
    const x = e.clientX - caja.left, y = e.clientY - caja.top;
    if (dedo) {
      const dx = Math.max(-30, Math.min(30, x - dedo.x)), dy = Math.max(-30, Math.min(30, y - dedo.y));
      for (const p of perlas) {
        const cerca = 1 - Math.hypot(p.x - x, p.y - y) / 80;
        if (cerca > 0 && !p.fija) { p.px -= dx * cerca * .2; p.py -= dy * cerca * .2; }
      }
    }
    dedo = { x, y };
  }, { passive: true });
  lienzo.parentElement.addEventListener('pointerleave', () => { dedo = null; });
  addEventListener('scroll', () => {
    empujeScroll = Math.max(-1.6, Math.min(1.6, empujeScroll - (scrollY - ultimoScroll) * .022));
    ultimoScroll = scrollY;
  }, { passive: true });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; arrancar(); }).observe(lienzo);
  // En el celular, la barra del navegador cambia el alto al bajar: solo se rearma si cambia el ancho.
  let anchoPrevio = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== anchoPrevio) { anchoPrevio = innerWidth; armar(); arrancar(); } });
  armar();
  arrancar();
}
