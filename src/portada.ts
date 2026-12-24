/* Pantalla de inicio: cielo turquesa claro con galaxias blancas, estrellas que titilan, estrellas fugaces y nevada. */
import { azar, lienzo, TAU } from "./util";

interface Estrella { x: number; y: number; r: number; fase: number; ritmo: number; }
interface Copo { x: number; y: number; r: number; fase: number; }
interface Fugaz { x: number; y: number; vx: number; vy: number; vida: number; }

// para cambiar la cantidad: menos píxeles por elemento = más elementos
const PIXELES_POR_ESTRELLA = 22000;
const PIXELES_POR_COPO = 3000;

/** Resplandor amarillo, dibujado una sola vez. */
const halo = lienzo(64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,0.9)");
  r.addColorStop(0.3, "rgba(225,252,255,0.35)");
  r.addColorStop(1, "rgba(210,250,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});

/** Galaxia espiral vista de frente, dibujada una sola vez: núcleo brillante y tres brazos de estrellas. */
export function galaxia(brazos: string, borde: string): HTMLCanvasElement {
  return lienzo(640, (g) => {
    const mancha = (x: number, y: number, r: number, color: string, fuerza: number): void => {
      const n = g.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, `rgba(${color},${fuerza})`);
      n.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = n;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    g.globalCompositeOperation = "lighter";
    mancha(320, 320, 300, brazos, 0.22);
    for (let i = 0; i < 3600; i++) {
      const d = Math.pow(Math.random(), 1.1);
      const a = (i % 3) * (TAU / 3) + d * 5.2 + azar(-0.42, 0.42) * (1 - d * 0.5);
      const x = 320 + Math.cos(a) * d * 290, y = 320 + Math.sin(a) * d * 290;
      const color = d < 0.28 ? "255,255,255" : Math.random() < 0.6 ? brazos : borde;
      if (i % 24 === 0) mancha(x, y, azar(18, 44), color, 0.2); // gas del brazo
      g.fillStyle = `rgba(${color},${azar(0.35, 1) * (1 - d * 0.55)})`;
      g.beginPath();
      g.arc(x, y, azar(0.6, 2.4), 0, TAU);
      g.fill();
    }
    mancha(320, 320, 120, "225,250,255", 0.75);
    mancha(320, 320, 48, "255,255,255", 1);
  });
}

// posición (fracción de la pantalla), tamaño, inclinación, giro por segundo y colores de cada galaxia
const GALAXIAS = [
  { x: 0.5, y: 0.5, tam: 1.5, inclina: -0.55, giro: 0.045, img: galaxia("255,255,255", "215,248,255") },
  { x: 0.12, y: 0.13, tam: 0.7, inclina: 0.5, giro: -0.07, img: galaxia("255,255,255", "225,245,255") },
  { x: 0.88, y: 0.84, tam: 0.8, inclina: 0.35, giro: 0.06, img: galaxia("255,255,255", "210,250,250") },
  { x: 0.9, y: 0.2, tam: 0.38, inclina: -0.2, giro: 0.1, img: galaxia("255,255,255", "220,250,255") },
];

export function crearPortada(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  let ancho = 0, alto = 0, dpr = 1;
  let estrellas: Estrella[] = [], copos: Copo[] = [], fugaces: Fugaz[] = [];
  let proxima = 0.5; // segundos para la siguiente estrella fugaz

  const lanzar = (): Fugaz => {
    const lado = Math.random() < 0.5 ? 1 : -1;
    const rapidez = azar(0.55, 0.85) * Math.max(ancho, 700);
    const angulo = azar(0.35, 0.6);
    return {
      x: lado > 0 ? azar(0, ancho * 0.6) : azar(ancho * 0.4, ancho),
      y: azar(0, alto * 0.35),
      vx: lado * Math.cos(angulo) * rapidez,
      vy: Math.sin(angulo) * rapidez,
      vida: 1,
    };
  };

  /** Estrella de cuatro puntas. */
  const destello = (x: number, y: number, r: number): void => {
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fill();
  };

  return {
    ajustar(w: number, h: number, escala: number): void {
      ancho = w; alto = h; dpr = escala;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      estrellas = Array.from({ length: Math.round((w * h) / PIXELES_POR_ESTRELLA) }, () => (
        { x: azar(0, w), y: azar(0, h), r: azar(5, 14), fase: azar(0, TAU), ritmo: azar(2.5, 6) }));
      copos = Array.from({ length: Math.min(700, Math.round((w * h) / PIXELES_POR_COPO)) }, () => (
        { x: azar(0, w), y: azar(0, h), r: azar(0.8, 3.2), fase: azar(0, TAU) }));
    },
    dibujar(t: number, dt: number): void {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      // cielo turquesa claro, como un cielo despejado
      const cielo = g.createLinearGradient(0, 0, 0, alto);
      cielo.addColorStop(0, "#0b7f93");
      cielo.addColorStop(0.55, "#2fb4c0");
      cielo.addColorStop(1, "#9be3e2");
      g.fillStyle = cielo;
      g.fillRect(0, 0, ancho, alto);

      // galaxias girando despacio
      g.globalCompositeOperation = "lighter";
      const lado = Math.min(ancho, alto);
      for (const gx of GALAXIAS) {
        const d = lado * gx.tam;
        g.save();
        g.translate(ancho * gx.x, alto * gx.y);
        g.rotate(gx.inclina);
        g.scale(1, 0.58);
        g.rotate(t * gx.giro);
        g.globalAlpha = gx.tam > 1 ? 0.7 : 0.9; // la del centro, más suave
        g.drawImage(gx.img, -d / 2, -d / 2, d, d);
        g.restore();
      }
      g.globalCompositeOperation = "source-over";

      g.fillStyle = "#ffffff";
      for (const e of estrellas) {
        // titileo: se apagan casi del todo y vuelven con fuerza
        const brillo = Math.pow(0.5 + 0.5 * Math.sin(t * e.ritmo + e.fase), 2);
        const r = e.r * (0.55 + brillo * 0.65);
        g.globalAlpha = brillo;
        g.drawImage(halo, e.x - r * 2, e.y - r * 2, r * 4, r * 4);
        g.globalAlpha = 0.15 + brillo * 0.85;
        destello(e.x, e.y, r);
      }

      proxima -= dt;
      if (proxima <= 0) {
        fugaces.push(lanzar());
        proxima = azar(0.7, 2);
      }
      g.lineCap = "round";
      g.lineWidth = 7;
      for (const f of fugaces) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vida -= dt * 0.9;
        const colaX = f.x - f.vx * 0.3, colaY = f.y - f.vy * 0.3;
        const cola = g.createLinearGradient(f.x, f.y, colaX, colaY);
        cola.addColorStop(0, "rgba(255,255,255,1)");
        cola.addColorStop(0.4, "rgba(225,252,255,0.7)");
        cola.addColorStop(1, "rgba(210,250,255,0)");
        g.globalAlpha = Math.max(0, Math.min(1, f.vida * 1.8));
        g.strokeStyle = cola;
        g.beginPath();
        g.moveTo(f.x, f.y);
        g.lineTo(colaX, colaY);
        g.stroke();
        g.drawImage(halo, f.x - 45, f.y - 45, 90, 90);
        g.fillStyle = "#ffffff";
        destello(f.x, f.y, 24);
      }
      fugaces = fugaces.filter((f) => f.vida > 0);

      g.fillStyle = "#ffffff";
      g.globalAlpha = 0.8;
      g.beginPath();
      for (const k of copos) {
        k.y += (25 + k.r * 28) * dt;
        k.x += Math.sin(t * 1.2 + k.fase) * 18 * dt;
        if (k.y > alto + 5) { k.y = -5; k.x = azar(0, ancho); }
        g.moveTo(k.x + k.r, k.y);
        g.arc(k.x, k.y, k.r, 0, TAU);
      }
      g.fill();
      g.globalAlpha = 1;
    },
  };
}
