/* Cielo nocturno turquesa con galaxias, colinas, pinos lejanos y suelo nevado. */
import { galaxia } from "./portada";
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
  cielo.addColorStop(0, "#010d14");
  cielo.addColorStop(0.28, "#021822");
  cielo.addColorStop(0.52, "#03232e");
  cielo.addColorStop(0.74, "#052f3b");
  cielo.addColorStop(1, "#084450");
  g.fillStyle = cielo;
  g.fillRect(0, 0, ancho, alto);

  // galaxias lejanas, tenues para que no compitan con el árbol
  g.globalAlpha = 0.45;
  const lejanas: [number, number, number, number, string, string][] = [
    [0.14, 0.3, 0.55, 0.5, "255,140,215", "150,160,255"],
    [0.87, 0.22, 0.45, -0.4, "120,235,255", "190,140,255"],
  ];
  for (const [x, y, tam, giro, brazos, borde] of lejanas) {
    const d = Math.min(ancho, alto) * tam;
    g.save();
    g.translate(ancho * x, alto * y);
    g.rotate(giro);
    g.scale(1, 0.55);
    g.drawImage(galaxia(brazos, borde), -d / 2, -d / 2, d, d);
    g.restore();
  }
  g.globalAlpha = 1;

  // nubes suaves
  for (let i = 0; i < 14; i++) {
    const x = azar(0, ancho), y = azar(alto * 0.08, horizonte * 0.85), r = azar(0.15, 0.4) * ancho;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.11);
    const n = g.createRadialGradient(0, 0, 0, 0, 0, r);
    n.addColorStop(0, i % 2 ? "rgba(120,235,255,0.16)" : "rgba(170,130,255,0.14)");
    n.addColorStop(1, "rgba(120,200,255,0)");
    g.fillStyle = n;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }

  // sol naciente a la izquierda y resplandor tras la estrella
  const luz = (x: number, y: number, r: number, color: string): void => {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `rgba(${color},0.4)`);
    s.addColorStop(0.35, `rgba(${color},0.18)`);
    s.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = s;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  luz(0, horizonte - alto * 0.09, Math.max(ancho * 0.55, alto * 0.35), "60,190,200");
  luz(ancho / 2, punta, Math.min(ancho, alto) * 0.42, "90,220,235");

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
  colina(horizonte - alto * 0.03, alto * 0.022, 6, 2.2, "#06303a");
  colina(horizonte + alto * 0.005, alto * 0.018, 7, 4.6, "#04252f");

  // pinos lejanos
  const pino = (x: number, y: number, h: number): void => {
    g.fillStyle = "#021820";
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
  nieve.addColorStop(0, "#06303a");
  nieve.addColorStop(0.45, "#145260");
  nieve.addColorStop(1, "#6fa6b0");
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
