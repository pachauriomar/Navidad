export const TAU = Math.PI * 2;
export const azar = (min: number, max: number): number => min + Math.random() * (max - min);
export const limitar = (v: number): number => Math.max(0, Math.min(1, v));

/** Curva de crecimiento con un leve rebote al final. */
export function rebote(t: number): number {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

/** Lienzo auxiliar para crear texturas e imágenes una sola vez. */
export function lienzo(lado: number, dibujar: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  dibujar(c.getContext("2d")!);
  return c;
}
