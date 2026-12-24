/* Nieve en capas: los copos cercanos son más grandes y rápidos; el viento va cambiando. */
import { azar, lienzo, TAU } from "./util";

interface Copo { x: number; y: number; z: number; r: number; fase: number; }

const imagen = lienzo(32, (g) => {
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.5, "rgba(250,250,255,0.85)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
});

export function crearNieve(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  let ancho = 0, alto = 0, dpr = 1;
  let copos: Copo[] = [];

  const nuevo = (y: number): Copo => {
    const z = Math.pow(Math.random(), 1.8); // la mayoría, lejanos
    return { x: azar(0, ancho), y, z, r: 1 + z * 4 + azar(0, 1), fase: azar(0, TAU) };
  };

  return {
    ajustar(w: number, h: number, escala: number): void {
      ancho = w; alto = h; dpr = escala;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      copos = Array.from({ length: Math.min(380, Math.round((w * h) / 3200)) }, () => nuevo(azar(0, h)));
    },
    dibujar(t: number, dt: number): void {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, ancho, alto);
      const viento = Math.sin(t * 0.21) * 16 + Math.sin(t * 0.57) * 9;
      for (const k of copos) {
        k.y += (22 + k.z * 70) * dt;
        k.x += (viento * (0.3 + k.z) + Math.sin(t * 1.3 + k.fase) * 14) * dt;
        if (k.y > alto + 10) Object.assign(k, nuevo(-10));
        if (k.x > ancho + 10) k.x = -10;
        else if (k.x < -10) k.x = ancho + 10;
        g.globalAlpha = 0.45 + k.z * 0.5;
        g.drawImage(imagen, k.x - k.r, k.y - k.r, k.r * 2, k.r * 2);
      }
    },
  };
}
