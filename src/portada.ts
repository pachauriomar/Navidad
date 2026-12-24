/* Pantalla de inicio: estrellas que titilan, estrellas fugaces y una nevada más intensa. */
import { azar, lienzo, TAU } from "./util";

interface Estrella { x: number; y: number; r: number; fase: number; ritmo: number; }
interface Copo { x: number; y: number; r: number; fase: number; }
interface Fugaz { x: number; y: number; vx: number; vy: number; vida: number; }

// para cambiar la cantidad: menos píxeles por elemento = más elementos
const PIXELES_POR_ESTRELLA = 9000;
const PIXELES_POR_COPO = 3000;

/** Resplandor amarillo, dibujado una sola vez. */
const halo = lienzo(64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,240,90,0.9)");
  r.addColorStop(0.3, "rgba(255,220,0,0.4)");
  r.addColorStop(1, "rgba(255,210,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});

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
      g.clearRect(0, 0, ancho, alto);

      g.fillStyle = "#ffe600";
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
        cola.addColorStop(0, "rgba(255,245,80,1)");
        cola.addColorStop(0.4, "rgba(255,225,0,0.75)");
        cola.addColorStop(1, "rgba(255,210,0,0)");
        g.globalAlpha = Math.max(0, Math.min(1, f.vida * 1.8));
        g.strokeStyle = cola;
        g.beginPath();
        g.moveTo(f.x, f.y);
        g.lineTo(colaX, colaY);
        g.stroke();
        g.drawImage(halo, f.x - 45, f.y - 45, 90, 90);
        g.fillStyle = "#fff86b";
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
