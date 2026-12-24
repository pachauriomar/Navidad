/* Piso de nieve: montículos en perspectiva iluminados por la luna, grano,
   destellos y huellas. Se pinta una sola vez por tamaño de pantalla. */
import { azar, TAU } from "./util";

const azarFijo = (x: number, y: number): number => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
function ruido(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = azarFijo(ix, iy), b = azarFijo(ix + 1, iy), c = azarFijo(ix, iy + 1), d = azarFijo(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function pintarSuelo(g: CanvasRenderingContext2D, ancho: number, alto: number,
                            borde: (x: number) => number): void {
  let arriba = alto;
  for (let x = 0; x <= ancho; x += 6) arriba = Math.min(arriba, borde(x));
  arriba = Math.floor(arriba) - 2;
  const fondo = alto - arriba;

  const k = Math.min(1.5, Math.sqrt(480000 / (ancho * fondo)));
  const W = Math.ceil(ancho * k), H = Math.ceil(fondo * k);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const cx = c.getContext("2d")!;
  const img = cx.createImageData(W, H);
  const p = img.data;

  // altura de la nieve en coordenadas del piso (X = lado, Z = profundidad)
  const altura = (X: number, Z: number, fino: number): number =>
    ruido(X * 1.0 + Z * 0.5 + 3, Z * 2.3) * 0.62 +        // montículos grandes
    ruido(X * 2.6 + 4, Z * 6 + 9) * 0.2 +                 // ondas del viento
    ruido(X * 9 + 5, Z * 17) * 0.05 * fino;               // irregularidades

  for (let py = 0; py < H; py++) {
    const hondo = py / H;                            // 0 = lejos, 1 = cerca
    const Z = 1.6 / (hondo + 0.22);
    const fino = Math.max(0, 1 - Z / 6);
    for (let px = 0; px < W; px++) {
      const y = arriba + py / k, orilla = borde(px / k);
      if (y < orilla - 1) continue;
      const X = ((px - W / 2) / H) * (1.5 + Z * 0.25);
      const e = 0.04;
      const h = altura(X, Z, fino);
      const dx = (altura(X + e, Z, fino) - h) / e, dz = (altura(X, Z + e, fino) - h) / e;
      // luz de luna desde la izquierda
      let luz = 0.66 + dx * 0.26 + dz * 0.11 + (h - 0.43) * 0.35;
      luz = Math.max(0, Math.min(1, luz));
      const grano = (azarFijo(px, py) - 0.5) * (5 + 9 * hondo);
      const lejos = Math.max(0, 1 - hondo * 3.5);    // la nieve lejana toma el color del cielo
      const i = (py * W + px) * 4;
      p[i] = 148 + 104 * luz + grano - 55 * lejos;
      p[i + 1] = 176 + 78 * luz + grano - 34 * lejos;
      p[i + 2] = 212 + 43 * luz + grano - 22 * lejos;
      p[i + 3] = 255 * Math.min(1, y - orilla + 1);
    }
  }
  cx.putImageData(img, 0, 0);
  g.drawImage(c, 0, arriba, W / k, H / k);

  const ovalo = (x: number, y: number, rx: number, ry: number, giro: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, giro, 0, TAU);
    g.fill();
  };
  const tope = borde(ancho / 2) + 4;

  // destellos de los cristales de hielo
  for (let i = 0; i < (ancho * fondo) / 1800; i++) {
    const x = azar(0, ancho), y = azar(tope, alto), r = azar(0.4, 1.3) * (0.4 + (y - tope) / (alto - tope));
    ovalo(x, y + r * 0.8, r, r * 0.6, 0, "rgba(110,150,200,0.35)");
    ovalo(x, y, r, r, 0, `rgba(255,255,255,${azar(0.6, 1)})`);
    if (Math.random() < 0.04) {
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.fillRect(x - r * 4, y - 0.4, r * 8, 0.8);
      g.fillRect(x - 0.4, y - r * 4, 0.8, r * 8);
    }
  }
}
