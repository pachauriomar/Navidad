/* Cordillera nevada: un relieve 3D calculado con ruido y pintado punto por punto
   (se hace una sola vez cada vez que cambia el tamaño de la pantalla). */

const azarFijo = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Ruido suave entre 0 y 1. */
function ruido(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = azarFijo(ix, iy), b = azarFijo(ix + 1, iy), c = azarFijo(ix, iy + 1), d = azarFijo(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Ruido "de crestas": forma filos, quebradas y picos como los de una cordillera. */
function relieve(x: number, y: number, capas: number): number {
  let suma = 0, fuerza = 0.55, previo = 1;
  for (let i = 0; i < capas; i++) {
    let n = 1 - Math.abs(2 * ruido(x, y) - 1);
    n *= n;
    suma += n * fuerza * (0.4 + 0.6 * previo);
    previo = n;
    const nx = x * 1.9 + y * 0.6 + 7.3;
    y = y * 1.9 - x * 0.6 + 3.1;
    x = nx;
    fuerza *= 0.5;
  }
  return suma;
}

const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;
const tramo = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * @param base  altura (px) donde empiezan las montañas (quedan tapadas por la nieve del suelo)
 * @param alto  altura aproximada (px) de los picos más grandes
 */
export function pintarCordillera(g: CanvasRenderingContext2D, ancho: number, base: number, alto: number): void {
  const k = Math.min(1.5, Math.sqrt(700000 / (ancho * alto * 1.5))); // detalle sin hacer lenta la página
  const W = Math.ceil(ancho * k), H = Math.ceil(alto * 1.6 * k), S = alto * k;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const cx = c.getContext("2d")!;
  const img = cx.createImageData(W, H);
  const p = img.data;
  const techo = new Float32Array(W).fill(H); // hasta dónde está pintada cada columna

  const altura = (x: number, z: number, capas: number): number =>
    relieve(x * 0.68 + 11.7, z * 0.95 + 4.2, capas) * tramo(0.85, 2.3, z);

  // de cerca a lejos: lo cercano tapa lo lejano
  for (let z = 1; z < 3.4; z += 0.012) {
    const lejos = tramo(1.2, 3.4, z);
    for (let px = 0; px < W; px++) {
      const x = ((px - W / 2) / S) * (0.55 + 0.35 * z);
      const h = altura(x, z, 6);
      const y = H - 1 - h * S * (1.2 / Math.pow(z, 0.45)) - (z - 1) * S * 0.09;
      const tope = techo[px];
      if (y >= tope) continue;

      // pendiente del terreno para saber cuánta luz de luna recibe
      const e = 0.012;
      const dx = (altura(x + e, z, 6) - h) / e, dz = (altura(x, z + e, 6) - h) / e;
      const largo = Math.hypot(dx, dz, 1);
      const luz = Math.max(0, (dx * 0.75 + dz * 0.3 + 0.55) / largo / 0.98);
      const empinado = 1 - 1 / largo;
      const grano = ruido(x * 38, z * 38);
      const nieve = tramo(0.34, 0.5, h + (grano - 0.5) * 0.2 + (ruido(x * 9, z * 9) - 0.5) * 0.18 - empinado * 0.22);

      const l = Math.min(1, luz * 1.1);
      const roca = 0.85 + grano * 0.35;
      let r = mezcla(mezcla(14, 92, l) * roca, mezcla(62, 238, l), nieve);
      let v = mezcla(mezcla(30, 108, l) * roca, mezcla(100, 248, l), nieve);
      let b = mezcla(mezcla(44, 122, l) * roca, mezcla(136, 255, l), nieve);
      const bruma = lejos * 0.55; // lo lejano se funde con el cielo
      r = mezcla(r, 22, bruma);
      v = mezcla(v, 92, bruma);
      b = mezcla(b, 108, bruma);

      const desde = Math.max(0, Math.floor(y));
      for (let py = desde; py < tope; py++) {
        const i = (py * W + px) * 4;
        p[i] = r;
        p[i + 1] = v;
        p[i + 2] = b;
        p[i + 3] = py === desde && y > desde ? 255 * (desde + 1 - y) : 255;
      }
      techo[px] = Math.max(0, y);
    }
  }
  cx.putImageData(img, 0, 0);
  g.drawImage(c, 0, base - H / k, W / k, H / k);
}
