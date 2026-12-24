/* Árbol nevado en 3D: capas de ramas, agujas, adornos, luces y estrella. */
import * as THREE from "three";
import { azar, lienzo, TAU } from "./util";

export const ALTURA_ESTRELLA = 4.55;

interface Capa { y: number; r: number; h: number; }
// de abajo hacia arriba
const CAPAS: Capa[] = [
  { y: 0.35, r: 1.75, h: 1.05 },
  { y: 0.85, r: 1.5, h: 1.0 },
  { y: 1.35, r: 1.26, h: 0.98 },
  { y: 1.85, r: 1.03, h: 0.95 },
  { y: 2.35, r: 0.82, h: 0.92 },
  { y: 2.85, r: 0.62, h: 0.9 },
  { y: 3.35, r: 0.42, h: 0.95 },
];

/** Punto de la superficie de una capa. v = 0 en la cima, 1 en el borde. */
function superficie(capa: Capa, ang: number, v: number): THREE.Vector3 {
  const onda = 1 + 0.07 * Math.sin(ang * 9 + capa.y * 5) * v * v;
  const r = capa.r * Math.pow(v, 0.9) * onda;
  const caida = 0.06 * Math.sin(ang * 9 + capa.y * 5) * v * v * v;
  return new THREE.Vector3(Math.cos(ang) * r, capa.y + capa.h * (1 - v) - caida, Math.sin(ang) * r);
}

/** Radio aproximado del follaje a una altura dada, para colgar adornos por fuera. */
function radioExterior(y: number): number {
  let r = 0.05;
  for (const c of CAPAS) {
    const v = 1 - (y - c.y) / c.h;
    if (v >= 0 && v <= 1.05) r = Math.max(r, c.r * Math.pow(Math.min(v, 1), 0.9));
  }
  return r;
}

function enArbol(y: number, ang: number, fuera: number): THREE.Vector3 {
  const r = radioExterior(y) + fuera;
  return new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r);
}

function geometriaCapa(capa: Capa): THREE.BufferGeometry {
  const RAD = 90, ALT = 14;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const nieve = new THREE.Color("#f4eef2"), verde = new THREE.Color("#1f5137");
  for (let j = 0; j <= ALT; j++) {
    const v = j / ALT;
    for (let i = 0; i <= RAD; i++) {
      const a = (i / RAD) * TAU;
      const p = superficie(capa, a, v);
      pos.push(p.x, p.y, p.z);
      const mancha = Math.sin(a * 13 + v * 9 + capa.y * 7) + Math.sin(a * 7 - v * 17);
      const mezcla = v < 0.45 && capa.y > 3 ? 1 : v < 0.45 ? 0.75 : mancha > 0.7 ? 0.8 : 0.05;
      const c = nieve.clone().lerp(verde, mezcla);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < ALT; j++) {
    for (let i = 0; i < RAD; i++) {
      const a = j * (RAD + 1) + i, b = a + RAD + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function crearFollaje(grupo: THREE.Group): void {
  const piel = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const base = new THREE.MeshLambertMaterial({ color: "#123524", side: THREE.DoubleSide });
  for (const capa of CAPAS) {
    grupo.add(new THREE.Mesh(geometriaCapa(capa), piel));
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(capa.r * 0.88, 40), base);
    fondo.rotation.x = Math.PI / 2;
    fondo.position.y = capa.y + 0.04;
    grupo.add(fondo);
  }

  // agujas: miles de púas finas, dibujadas con una sola llamada (InstancedMesh)
  const pua = new THREE.ConeGeometry(0.022, 1, 4);
  pua.translate(0, 0.5, 0);
  const porCapa = CAPAS.map((c) => Math.round(150 + c.r * 330));
  const total = porCapa.reduce((a, b) => a + b, 0);
  const agujas = new THREE.InstancedMesh(pua, new THREE.MeshLambertMaterial(), total);
  const verdes = ["#1d5a3a", "#2a7048", "#14432d", "#3b7d52"].map((c) => new THREE.Color(c));
  const m = new THREE.Object3D(), arriba = new THREE.Vector3(0, 1, 0);
  let n = 0;
  CAPAS.forEach((capa, k) => {
    for (let i = 0; i < porCapa[k]; i++) {
      const borde = i < porCapa[k] * 0.65;
      const a = azar(0, TAU);
      const punta = k === CAPAS.length - 1; // la punta va cubierta de agujas
      const v = borde ? azar(0.8, 1.0) : azar(punta ? 0.05 : 0.25, 0.85);
      m.position.copy(superficie(capa, a, v));
      m.position.y += 0.015;
      const dir = new THREE.Vector3(Math.cos(a) + azar(-0.45, 0.45), azar(-0.75, -0.1),
                                    Math.sin(a) + azar(-0.45, 0.45)).normalize();
      m.quaternion.setFromUnitVectors(arriba, dir);
      const largo = (borde ? azar(0.18, 0.36) : azar(0.1, 0.22)) * (0.6 + capa.r * 0.3);
      m.scale.set(1, largo, 1);
      m.updateMatrix();
      agujas.setMatrixAt(n, m.matrix);
      agujas.setColorAt(n, verdes[i % verdes.length]);
      n++;
    }
  });
  grupo.add(agujas);
}

/* ---------- Adornos ---------- */

const AUREO = Math.PI * (3 - Math.sqrt(5));

function crearEsferas(grupo: THREE.Group): void {
  const bola = new THREE.SphereGeometry(1, 24, 18);
  const tapa = new THREE.CylinderGeometry(0.4, 0.4, 0.35, 12);
  const oro = new THREE.MeshPhongMaterial({ color: "#d9ae4c", shininess: 90, specular: "#fff3c4" });
  const mats = ["#8e1426", "#b7791f", "#17285c", "#0f4a3a", "#7a4a2a"].map(
    (c) => new THREE.MeshPhongMaterial({ color: c, shininess: 110, specular: "#ffffff" }));
  for (let i = 0; i < 34; i++) {
    const y = 0.5 + 3.3 * (1 - Math.sqrt(1 - (i + 0.5) / 37));
    const tam = 0.115 - y * 0.012;
    const adorno = new THREE.Group();
    const e = new THREE.Mesh(bola, mats[i % mats.length]);
    e.scale.setScalar(tam);
    const t = new THREE.Mesh(tapa, oro);
    t.scale.setScalar(tam * 0.9);
    t.position.y = tam;
    adorno.add(e, t);
    adorno.position.copy(enArbol(y, i * AUREO * 1.6, 0.11));
    grupo.add(adorno);
  }
}

function crearBastones(grupo: THREE.Group): void {
  const textura = new THREE.CanvasTexture(lienzo(64, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#c92a36";
    g.fillRect(0, 0, 32, 64);
  }));
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(7, 1);
  textura.colorSpace = THREE.SRGBColorSpace;
  const curva = new THREE.CatmullRomCurve3(
    [[0, -0.2, 0], [0, 0.08, 0], [0.02, 0.17, 0], [0.09, 0.19, 0], [0.14, 0.11, 0]]
      .map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curva, 40, 0.028, 8);
  const mat = new THREE.MeshPhongMaterial({ map: textura, shininess: 60 });
  for (let i = 0; i < 9; i++) {
    const y = 0.75 + i * 0.27, a = i * 2.3 + 0.8;
    const b = new THREE.Mesh(geo, mat);
    b.position.copy(enArbol(y, a, 0.14));
    b.rotation.y = -a + Math.PI / 2;
    grupo.add(b);
  }
}

/** Medallones dorados con muñeco de nieve, arbolito o Papá Noel. */
function medallon(figura: "muneco" | "arbolito" | "noel"): THREE.SpriteMaterial {
  const textura = new THREE.CanvasTexture(lienzo(256, (g) => {
    const circulo = (x: number, y: number, r: number, color: string): void => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
    const poli = (p: number[], color: string): void => {
      g.fillStyle = color;
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.fill();
    };
    circulo(128, 128, 116, "rgba(255,244,240,0.4)");
    if (figura === "muneco") {
      circulo(128, 180, 48, "#fff");
      circulo(128, 112, 36, "#fff");
      g.fillStyle = "#26323f";
      g.fillRect(100, 46, 56, 38);
      g.fillRect(88, 78, 80, 10);
      g.fillStyle = "#c92a36";
      g.fillRect(100, 70, 56, 9);
      g.fillRect(96, 140, 64, 15);
      g.fillRect(142, 150, 15, 34);
      circulo(116, 106, 5, "#26323f");
      circulo(141, 106, 5, "#26323f");
      poli([126, 117, 158, 124, 126, 128], "#ef8a2c");
      [170, 192].forEach((y) => circulo(128, y, 5, "#26323f"));
    } else if (figura === "arbolito") {
      g.fillStyle = "#7a4a2a";
      g.fillRect(116, 196, 24, 24);
      poli([128, 58, 172, 118, 84, 118], "#3fae6a");
      poli([128, 90, 186, 160, 70, 160], "#3fae6a");
      poli([128, 126, 198, 202, 58, 202], "#349a5c");
      [[120, 100], [146, 145], [100, 180], [160, 184], [112, 145]].forEach(
        ([x, y], i) => circulo(x, y, 7, ["#e8434f", "#ffd45e", "#6fc8ff"][i % 3]));
      circulo(128, 55, 12, "#ffd45e");
    } else {
      circulo(128, 190, 44, "#c92a36");
      circulo(128, 130, 38, "#f3c6a5");
      circulo(100, 158, 22, "#fff");
      circulo(128, 170, 30, "#fff");
      circulo(156, 158, 22, "#fff");
      poli([86, 112, 134, 46, 178, 108], "#c92a36");
      g.fillStyle = "#fff";
      g.fillRect(82, 102, 94, 17);
      circulo(178, 100, 13, "#fff");
      circulo(115, 134, 5, "#26323f");
      circulo(142, 134, 5, "#26323f");
      circulo(128, 146, 8, "#e88a7a");
    }
    g.strokeStyle = "#e9c25f";
    g.lineWidth = 13;
    g.beginPath();
    g.arc(128, 128, 118, 0, TAU);
    g.stroke();
  }));
  textura.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: textura });
}

function crearMedallones(grupo: THREE.Group): void {
  const mats = [medallon("muneco"), medallon("arbolito"), medallon("noel")];
  const sitios = [[1.95, 1.2], [1.25, 2.35], [2.65, 0.25], [1.1, 4.25], [1.75, 5.35]];
  sitios.forEach(([y, a], i) => {
    const s = new THREE.Sprite(mats[i % 3]);
    s.scale.setScalar(0.82 - y * 0.085);
    s.position.copy(enArbol(y, a, 0.36));
    grupo.add(s);
  });
}

/** Campanas doradas y estrellitas de madera. */
function crearFiguras(grupo: THREE.Group): void {
  const perfil = [[0.005, 0.17], [0.045, 0.15], [0.06, 0.08], [0.075, 0.035], [0.11, 0]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const campana = new THREE.LatheGeometry(perfil, 18);
  const oro = new THREE.MeshPhongMaterial({
    color: "#d6a53a", shininess: 90, specular: "#fff0b8", side: THREE.DoubleSide,
  });
  [[0.95, 1.6], [1.8, 3.4], [1.5, 5.6], [2.75, 2.7], [0.8, 4.3]].forEach(([y, a]) => {
    const c = new THREE.Mesh(campana, oro);
    c.position.copy(enArbol(y, a, 0.14));
    grupo.add(c);
  });

  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.055 : 0.13;
    forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const estrellita = new THREE.ExtrudeGeometry(forma, { depth: 0.035, bevelEnabled: false });
  const madera = new THREE.MeshLambertMaterial({ color: "#a8692f" });
  [[1.2, 0.3], [2.3, 4.9], [0.75, 2.9], [3.15, 1.0]].forEach(([y, a]) => {
    const e = new THREE.Mesh(estrellita, madera);
    e.position.copy(enArbol(y, a, 0.14));
    e.rotation.y = Math.PI / 2 - a;
    grupo.add(e);
  });
}

export interface Luz { material: THREE.MeshBasicMaterial; color: THREE.Color; fase: number; }

function crearLuces(grupo: THREE.Group): Luz[] {
  const bombilla = new THREE.SphereGeometry(0.032, 10, 8);
  const luces: Luz[] = ["#ffe9a8", "#ff9fb4", "#8fe3f0", "#ffc266", "#ffffff", "#ffd1e8"].map((c, i) => ({
    material: new THREE.MeshBasicMaterial({ color: c }), color: new THREE.Color(c), fase: i * 1.7,
  }));
  const puntos: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) {
    const s = i / 160;
    puntos.push(enArbol(0.55 + s * 3.45 - Math.abs(Math.sin(s * 55)) * 0.05, s * TAU * 4.5, 0.09));
  }
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 500, 0.008, 5);
  grupo.add(new THREE.Mesh(cable, new THREE.MeshLambertMaterial({ color: "#c59a45" })));
  puntos.forEach((p, i) => {
    if (i % 2) return;
    const b = new THREE.Mesh(bombilla, luces[(i / 2) % luces.length].material);
    b.position.copy(p);
    grupo.add(b);
  });
  return luces;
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

  capa(rayos(12, 256, 0.07), 5.2, -0.3, "rayos-largos");
  capa(rayos(24, 190, 0.04), 5.2, -0.25, "rayos-cortos");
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
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.7, 20),
                                new THREE.MeshLambertMaterial({ color: "#6b4428" }));
  tronco.position.y = 0.35;
  grupo.add(tronco);
  crearFollaje(grupo);
  crearEsferas(grupo);
  crearBastones(grupo);
  crearFiguras(grupo);
  crearMedallones(grupo);
  const luces = crearLuces(grupo);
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
      for (const l of luces) {
        l.material.color.copy(l.color).multiplyScalar(0.7 + 0.45 * Math.sin(t * 3.4 + l.fase));
      }
      estrella.rotation.y = -grupo.rotation.y + Math.sin(t * 1.1) * 0.45;
      estrella.scale.setScalar(1 + 0.09 * Math.sin(t * 3)); // late para invitar a tocarla
      // el sol: los rayos giran y centellean, el halo respira
      largos.material.rotation = t * 0.18;
      cortos.material.rotation = -t * 0.3;
      largos.scale.setScalar(5.2 + 0.35 * Math.sin(t * 2.3));
      cortos.scale.setScalar(5.2 + 0.3 * Math.sin(t * 3.1 + 2));
      halo.scale.setScalar(2.2 + 0.2 * Math.sin(t * 4));
    },
  };
}
