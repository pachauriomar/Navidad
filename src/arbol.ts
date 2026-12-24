/* Árbol en 3D con forma de galaxia: miles de estrellas en espiral y la estrella en la punta. */
import * as THREE from "three";
import { azar, lienzo, TAU } from "./util";

export const ALTURA_ESTRELLA = 4.55;

/** Punto de luz redondo y difuminado. */
const destello = new THREE.CanvasTexture(lienzo(64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,0.9)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
}));

/** Nube de estrellas: cada llamada a `punto` devuelve posición y color de una. */
function nube(cuantas: number, tam: number, punto: (i: number) => [number, number, number, string],
              mezcla: THREE.Blending = THREE.AdditiveBlending): THREE.Points {
  const pos: number[] = [], col: number[] = [];
  const color = new THREE.Color();
  for (let i = 0; i < cuantas; i++) {
    const [x, y, z, c] = punto(i);
    pos.push(x, y, z);
    color.set(c);
    col.push(color.r, color.g, color.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size: tam, map: destello, vertexColors: true, transparent: true,
    depthWrite: false, blending: mezcla,
  }));
}

const enCono = (radio: number, ang: number, y: number, color: string): [number, number, number, string] =>
  [Math.cos(ang) * radio, y, Math.sin(ang) * radio, color];

/** Pino pintado con bordes irregulares; siempre mira a la cámara. */
function silueta(base: number, alto: number, radio: number): THREE.Sprite {
  const textura = new THREE.CanvasTexture(lienzo(512, (g) => {
    const color = g.createLinearGradient(0, 0, 0, 512);
    color.addColorStop(0, "rgba(6,52,60,0.35)");
    color.addColorStop(0.5, "rgba(5,42,48,0.85)");
    color.addColorStop(1, "rgba(3,34,36,0.95)");
    g.fillStyle = color;
    g.shadowColor = "rgba(4,40,46,0.9)";
    g.shadowBlur = 14;
    const pisos = 8;
    for (let k = 1; k <= pisos; k++) {
      const f = k / pisos, y = 20 + 455 * f, medio = 236 * f;
      g.beginPath();
      g.moveTo(256, Math.max(8, y - 100));
      g.lineTo(256 + medio, y);
      const puntas = 6 + k * 3;
      for (let i = 1; i <= puntas; i++) {
        const u = 1 - (2 * i) / puntas, um = u + 1 / puntas;
        g.lineTo(256 + medio * um, y + 22 * f * Math.sqrt(1 - um * um) + azar(0, 9));
        g.lineTo(256 + medio * u, y + 6 * f);
      }
      g.fill();
    }
  }));
  textura.colorSpace = THREE.SRGBColorSpace;
  const pino = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
  pino.scale.set(radio * 2.05, alto * 1.08, 1);
  pino.position.y = base + alto * 0.48;
  pino.renderOrder = -3;
  return pino;
}

/** El árbol como galaxia: brazos en espiral, guirnalda dorada, luces que titilan y disco a los pies. */
function crearGalaxia(grupo: THREE.Group): THREE.Points[] {
  const BASE = 0.2, ALTO = 4.1, RADIO = 1.75;
  const brazos = ["#35f0ff", "#8f7bff", "#ff63d8", "#3dffb0"];

  // silueta oscura del pino: así las luces resaltan aunque detrás haya nieve blanca
  grupo.add(silueta(BASE, ALTO, RADIO));

  // cuatro brazos que suben formando el cono
  grupo.add(nube(5600, 0.12, (i) => {
    const h = Math.pow(Math.random(), 1.3), k = i % 4;
    const r = (1 - h) * RADIO + azar(-0.1, 0.1) * (1 - h);
    return enCono(r, (k / 4) * TAU + h * TAU * 2.6 + azar(-0.22, 0.22), BASE + h * ALTO + azar(-0.04, 0.04), brazos[k]);
  }));
  // polvo de estrellas que rellena el interior
  grupo.add(nube(2200, 0.07, () => {
    const h = Math.pow(Math.random(), 1.5);
    return enCono(Math.sqrt(Math.random()) * (1 - h) * RADIO * 0.9, azar(0, TAU), BASE + h * ALTO, "#6fb7d8");
  }));
  // guirnalda dorada
  grupo.add(nube(700, 0.14, (i) => {
    const h = (i / 700) * 0.97;
    return enCono((1 - h) * RADIO * 1.05, h * TAU * 5.5, BASE + h * ALTO + azar(-0.02, 0.02), "#ffd25a");
  }));
  // disco de galaxia a los pies
  grupo.add(nube(2800, 0.11, (i) => {
    const d = Math.pow(Math.random(), 0.7);
    return enCono(0.3 + d * 2.1, (i % 3) * (TAU / 3) + d * 4.5 + azar(-0.3, 0.3), 0.08 + azar(-0.04, 0.06),
                  d < 0.35 ? "#c2187f" : d < 0.7 ? "#5b2fd0" : "#0a7fb8");
  }, THREE.NormalBlending)); // color sólido: se ve sobre la nieve blanca
  // luces grandes, en tres grupos que titilan por turnos
  return ["#ff5f7e", "#ffe27a", "#bff6ff"].map((c) => {
    const luces = nube(40, 0.34, () => {
      const h = azar(0.02, 0.88);
      return enCono((1 - h) * RADIO, azar(0, TAU), BASE + h * ALTO, c);
    });
    grupo.add(luces);
    return luces;
  });
}

/** Rayos de sol: triángulos finos que salen del centro y se desvanecen en la punta. */
function rayos(cuantos: number, largo: number, ancho: number): HTMLCanvasElement {
  return lienzo(512, (g) => {
    const color = g.createRadialGradient(0, 0, 0, 0, 0, largo);
    color.addColorStop(0, "rgba(255,255,255,1)");
    color.addColorStop(0.3, "rgba(255,245,90,1)");
    color.addColorStop(0.65, "rgba(255,190,0,0.95)");
    color.addColorStop(1, "rgba(255,120,0,0)");
    g.fillStyle = color;
    g.translate(256, 256);
    for (let i = 0; i < cuantos; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(-ancho) * largo, Math.sin(-ancho) * largo);
      g.lineTo(Math.cos(ancho) * largo, Math.sin(ancho) * largo);
      g.fill();
      g.rotate(TAU / cuantos);
    }
  });
}

function crearEstrella(grupo: THREE.Group): THREE.Group {
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.17 : 0.39;
    if (i) forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2,
  });
  geo.translate(0, 0, -0.04);
  const estrella = new THREE.Group();
  estrella.add(new THREE.Mesh(geo, [
    new THREE.MeshBasicMaterial({ color: "#fff04a" }),
    new THREE.MeshBasicMaterial({ color: "#ffb300" }),
  ]));
  // resplandor de sol: un halo cálido y dos coronas de rayos que giran en sentidos contrarios
  const capa = (textura: HTMLCanvasElement, tam: number, z: number, nombre: string): void => {
    const mapa = new THREE.CanvasTexture(textura);
    mapa.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, depthWrite: false }));
    sprite.scale.setScalar(tam);
    sprite.renderOrder = nombre === "halo" ? -2 : -1; // los rayos van sobre el halo
    sprite.position.z = z;
    sprite.name = nombre;
    estrella.add(sprite);
  };

  capa(rayos(12, 256, 0.07), 3.4, -0.3, "rayos-largos");
  capa(rayos(24, 190, 0.04), 3.4, -0.25, "rayos-cortos");
  capa(lienzo(256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.22, "rgba(255,250,170,0.95)");
    r.addColorStop(0.45, "rgba(255,215,40,0.55)");
    r.addColorStop(0.75, "rgba(255,190,0,0.18)");
    r.addColorStop(1, "rgba(255,180,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  }), 2.2, -0.15, "halo");

  // zona de toque más grande que la estrella, para acertar fácil con el dedo
  const zona = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10),
                              new THREE.MeshBasicMaterial({ visible: false }));
  zona.name = "zona-estrella";
  estrella.add(zona);
  estrella.position.y = ALTURA_ESTRELLA;
  grupo.add(estrella);
  return estrella;
}

export function crearArbol() {
  const grupo = new THREE.Group();
  const luces = crearGalaxia(grupo);
  const estrella = crearEstrella(grupo);

  const zona = estrella.getObjectByName("zona-estrella")!;
  const sol = (nombre: string) => estrella.getObjectByName(nombre) as THREE.Sprite;
  const largos = sol("rayos-largos"), cortos = sol("rayos-cortos"), halo = sol("halo");

  return {
    grupo,
    tocaEstrella(rayo: THREE.Raycaster): boolean {
      return rayo.intersectObject(zona, false).length > 0;
    },
    /** Titileo de las luces y estrella siempre mirando casi de frente. */
    animar(t: number): void {
      luces.forEach((l, k) => {
        (l.material as THREE.PointsMaterial).opacity = 0.6 + 0.4 * Math.sin(t * 3.4 + k * 2.1);
      });
      estrella.rotation.y = -grupo.rotation.y + Math.sin(t * 1.1) * 0.45;
      estrella.scale.setScalar(1 + 0.09 * Math.sin(t * 3)); // late para invitar a tocarla
      // el sol: los rayos giran y centellean, el halo respira
      largos.material.rotation = t * 0.18;
      cortos.material.rotation = -t * 0.3;
      largos.scale.setScalar(3.4 + 0.25 * Math.sin(t * 2.3));
      cortos.scale.setScalar(3.4 + 0.2 * Math.sin(t * 3.1 + 2));
      halo.scale.setScalar(2.2 + 0.2 * Math.sin(t * 4));
    },
  };
}
