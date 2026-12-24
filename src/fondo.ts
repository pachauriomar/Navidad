/* Cielo de amanecer, montañas moradas, pinos lejanos y suelo nevado. */
import { azar, TAU } from "./util";

/**
 * @param suelo  altura (px) donde se apoya el árbol
 * @param punta  altura (px) de la estrella, para centrar allí el resplandor
 * @param patas  altura (px) donde pisa el pingüino más lejano
 */
export function pintarFondo(c: HTMLCanvasElement, ancho: number, alto: number, dpr: number,
                            suelo: number, punta: number, patas: number): void {
  c.width = Math.round(ancho * dpr);
  c.height = Math.round(alto * dpr);
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);

  // la nieve baja hasta horizonte + 5% del alto: se deja margen para que todos la pisen
  const horizonte = Math.min(suelo - (suelo - punta) * 0.3, patas - alto * 0.065);

  const cielo = g.createLinearGradient(0, 0, 0, horizonte);
  cielo.addColorStop(0, "#a57cba");
  cielo.addColorStop(0.28, "#e791b6");
  cielo.addColorStop(0.52, "#f6abb2");
  cielo.addColorStop(0.74, "#fbc9a0");
  cielo.addColorStop(1, "#fde6b4");
  g.fillStyle = cielo;
  g.fillRect(0, 0, ancho, alto);

  // nubes suaves
  for (let i = 0; i < 14; i++) {
    const x = azar(0, ancho), y = azar(alto * 0.08, horizonte * 0.85), r = azar(0.15, 0.4) * ancho;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.11);
    const n = g.createRadialGradient(0, 0, 0, 0, 0, r);
    n.addColorStop(0, i % 2 ? "rgba(255,235,225,0.55)" : "rgba(240,140,170,0.4)");
    n.addColorStop(1, "rgba(255,220,220,0)");
    g.fillStyle = n;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }

  // sol naciente a la izquierda y resplandor tras la estrella
  const luz = (x: number, y: number, r: number, color: string): void => {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `rgba(${color},0.95)`);
    s.addColorStop(0.35, `rgba(${color},0.55)`);
    s.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = s;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  luz(0, horizonte - alto * 0.09, Math.max(ancho * 0.55, alto * 0.35), "255,250,205");
  luz(ancho / 2, punta, Math.min(ancho, alto) * 0.42, "255,252,240");

  const colina = (base: number, amp: number, onda: number, fase: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, alto);
    for (let x = 0; x <= ancho + 6; x += 6) {
      const u = (x / ancho) * onda + fase;
      g.lineTo(x, base + (Math.sin(u) + 0.35 * Math.sin(u * 2.7)) * amp);
    }
    g.lineTo(ancho, alto);
    g.fill();
  };
  colina(horizonte - alto * 0.03, alto * 0.022, 6, 2.2, "#d9a2b6");
  colina(horizonte + alto * 0.005, alto * 0.018, 7, 4.6, "#ab8fb8");

  // pinos lejanos
  const pino = (x: number, y: number, h: number): void => {
    g.fillStyle = "#5d5f94";
    g.beginPath();
    g.moveTo(x, y - h);
    g.lineTo(x + h * 0.2, y);
    g.lineTo(x - h * 0.2, y);
    g.fill();
  };
  const h = alto * 0.085;
  const y = horizonte + alto * 0.045;
  pino(ancho * 0.83, y, h);
  pino(ancho * 0.93, y + h * 0.08, h * 0.65);
  pino(ancho * 0.995, y + h * 0.12, h * 0.8);
  pino(ancho * 0.06, y + h * 0.1, h * 0.55);

  // nieve del suelo
  const nieve = g.createLinearGradient(0, horizonte + alto * 0.03, 0, alto);
  nieve.addColorStop(0, "#e9c6cd");
  nieve.addColorStop(0.45, "#f7e3e4");
  nieve.addColorStop(1, "#d9c3d3");
  g.fillStyle = nieve;
  g.beginPath();
  g.moveTo(0, horizonte + alto * 0.045);
  g.quadraticCurveTo(ancho / 2, horizonte + alto * 0.02, ancho, horizonte + alto * 0.05);
  g.lineTo(ancho, alto);
  g.lineTo(0, alto);
  g.fill();

  for (let i = 0; i < (ancho * alto) / 9000; i++) {
    g.fillStyle = `rgba(255,255,255,${azar(0.3, 0.9)})`;
    g.beginPath();
    g.arc(azar(0, ancho), azar(0, alto), azar(0.5, 1.8), 0, TAU);
    g.fill();
  }
}
