/* Cajas de regalo con tapa, cintas y moño; los colores siguen la imagen de referencia. */
import * as THREE from "three";
import { lienzo, limitar, rebote, TAU } from "./util";

interface Datos {
  x: number; z: number; w: number; h: number; giro: number;
  caja: string; cinta: string; tapa?: string; retraso: number;
}

const DATOS: Datos[] = [
  { x: -2.0, z: -0.1, w: 0.62, h: 0.52, giro: 0.15, caja: "#a32c48", cinta: "#e6cfa0", retraso: 1.3 },
  { x: -1.72, z: 1.0, w: 0.85, h: 0.55, giro: 0.22, caja: "#1f6b42", cinta: "#e2bd62", tapa: "#e9e1cf", retraso: 1.5 },
  { x: -0.55, z: 2.0, w: 0.72, h: 0.6, giro: 0.08, caja: "#e9606f", cinta: "#f6ead6", retraso: 1.7 },
  { x: 0.9, z: 1.85, w: 0.66, h: 0.48, giro: -0.1, caja: "#25357d", cinta: "#e2bd62", tapa: "#e9e1cf", retraso: 1.9 },
  { x: 1.82, z: 0.35, w: 0.62, h: 0.74, giro: -0.15, caja: "#f2b43c", cinta: "#c92a36", retraso: 2.1 },
  { x: 2.02, z: 1.1, w: 0.54, h: 0.66, giro: -0.28, caja: "#f4e3d2", cinta: "#c92a36", retraso: 2.3 },
];

const sombra = new THREE.CanvasTexture(lienzo(128, (g) => {
  const r = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  r.addColorStop(0, "rgba(90,50,90,0.55)");
  r.addColorStop(1, "rgba(90,50,90,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
}));

export function crearSombra(ancho: number): THREE.Mesh {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * 0.75),
    new THREE.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false }));
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.005;
  return s;
}

export function crearRegalos() {
  const grupo = new THREE.Group();

  let lista_i = 0;
  const lista = DATOS.map((d) => {
    const nodo = new THREE.Group();   // posición en el suelo
    const caja = new THREE.Group();   // lo que cae y brinca
    const mat = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const bloque = (w: number, h: number, p: number, color: string, y: number): void => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), mat(color));
      m.position.y = y;
      caja.add(m);
    };
    const { w, h } = d;
    bloque(w, h, w, d.caja, h / 2);
    bloque(w * 1.07, h * 0.18, w * 1.07, d.tapa ?? d.caja, h * 0.93);
    bloque(w * 0.13, h * 1.04, w * 1.09, d.cinta, h * 0.515);
    bloque(w * 1.09, h * 1.035, w * 0.13, d.cinta, h * 0.515);

    const lazo = new THREE.TorusGeometry(w * 0.13, w * 0.035, 10, 24);
    for (const s of [-1, 1]) {
      const aro = new THREE.Mesh(lazo, mat(d.cinta));
      aro.position.set(s * w * 0.12, h * 1.03 + w * 0.09, 0);
      aro.rotation.z = -s * 0.55;
      aro.scale.y = 0.65;
      caja.add(aro);
    }
    caja.rotation.y = d.giro;
    const sb = crearSombra(w * 1.9);
    nodo.add(sb, caja);
    nodo.position.set(d.x, 0, d.z);
    grupo.add(nodo);
    // lugar de cada caja en la órbita, repartidas por igual alrededor del árbol
    const angulo = (lista_i++ / DATOS.length) * TAU;
    return { d, nodo, caja, angulo, salto: -9 };
  });

  return {
    grupo,
    animar(t: number): void {
      for (const r of lista) {
        const p = limitar((t - r.d.retraso) / 0.9);
        r.nodo.visible = p > 0;
        // giran alrededor del árbol; el óvalo cabe también en un celular
        const a = r.angulo + t * 0.35;
        r.nodo.position.set(Math.cos(a) * 1.95, 0, Math.sin(a) * 1.7);
        r.caja.rotation.y = r.d.giro + t * 0.5;
        const s = t - r.salto;
        const brinco = s < 0.6 ? Math.sin((s / 0.6) * Math.PI) * 0.45 : 0;
        r.caja.position.y = (1 - rebote(p)) * 1.4 + brinco;
        r.caja.scale.setScalar(0.3 + 0.7 * limitar(p * 2));
      }
    },
    /** Devuelve el número de la caja que está bajo el puntero, o -1. */
    buscar(rayo: THREE.Raycaster): number {
      const golpe = rayo.intersectObjects(lista.filter((r) => r.nodo.visible).map((r) => r.caja), true)[0];
      return golpe ? lista.findIndex((r) => r.caja === golpe.object.parent) : -1;
    },
    brincar(indice: number, t: number): void {
      lista[indice].salto = t;
    },
  };
}
