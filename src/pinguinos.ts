/* Pingüinos rey en 3D: parejas que caminan, una parejita, dos que juegan y uno que se desliza. */
import * as THREE from "three";
import { crearMarcas, crearSalpicadura, dibujoHuella, dibujoSurco } from "./huellas";
import { crearSombra } from "./regalos";
import { azar, lienzo, limitar, TAU } from "./util";

/* ---------- Plumaje (textura que envuelve el cuerpo) ---------- */

// En la textura: x = 256 es el frente, los bordes son la espalda; y = 0 es la cabeza.
function plumaje(): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(lienzo(512, (g) => {
    const lomo = g.createLinearGradient(0, 0, 0, 512);
    lomo.addColorStop(0, "#0c0d10");
    lomo.addColorStop(0.28, "#14161b");
    lomo.addColorStop(0.4, "#4a5667");
    lomo.addColorStop(1, "#2a313d");
    g.fillStyle = lomo;
    g.fillRect(0, 0, 512, 512);

    // pecho y panza
    const panza = g.createLinearGradient(0, 160, 0, 512);
    panza.addColorStop(0, "#f7a81f");
    panza.addColorStop(0.1, "#ffd85a");
    panza.addColorStop(0.3, "#fff7da");
    panza.addColorStop(0.55, "#ffffff");
    panza.addColorStop(1, "#dfe3e8");
    g.fillStyle = panza;
    g.strokeStyle = "#08090b";
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(256, 162);
    g.bezierCurveTo(330, 160, 305, 215, 350, 265);
    g.bezierCurveTo(415, 340, 400, 460, 370, 512);
    g.lineTo(142, 512);
    g.bezierCurveTo(112, 460, 97, 340, 162, 265);
    g.bezierCurveTo(207, 215, 182, 160, 256, 162);
    g.fill();
    g.stroke();

    // manchas naranjas a los lados de la cabeza
    for (const s of [-1, 1]) {
      const x = (v: number): number => 256 + s * v;
      g.fillStyle = "#f59312";
      g.beginPath();
      g.moveTo(x(92), 62);
      g.bezierCurveTo(x(138), 70, x(122), 140, x(70), 176);
      g.bezierCurveTo(x(48), 190, x(28), 188, x(20), 180);
      g.bezierCurveTo(x(78), 148, x(64), 80, x(92), 62);
      g.fill();
    }
    // textura fina de plumas
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
      g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 5);
    }
  }));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- Cuerpo ---------- */

// perfil [altura, radio] de un pingüino de altura 1
const PERFIL = [[0.04, 0.02], [0.06, 0.15], [0.14, 0.225], [0.3, 0.25], [0.45, 0.228], [0.58, 0.18],
  [0.68, 0.128], [0.75, 0.118], [0.82, 0.13], [0.9, 0.11], [0.95, 0.07], [0.975, 0.003]];

function radio(y: number): number {
  for (let i = 1; i < PERFIL.length; i++) {
    const [y1, r1] = PERFIL[i], [y0, r0] = PERFIL[i - 1];
    if (y <= y1) return r0 + (r1 - r0) * limitar((y - y0) / (y1 - y0));
  }
  return 0.003;
}

const perfil = Array.from({ length: 48 }, (_, i) => {
  const y = 0.04 + (i / 47) * 0.935;
  // promedio con las alturas vecinas para suavizar la silueta
  return new THREE.Vector2((radio(y - 0.025) + 2 * radio(y) + radio(y + 0.025)) / 4, y);
});

const piel = (color: string, roughness = 0.55) => new THREE.MeshStandardMaterial({ color, roughness });
const geoCuerpo = new THREE.LatheGeometry(perfil, 40, Math.PI, TAU);
const matCuerpo = new THREE.MeshStandardMaterial({ map: plumaje(), roughness: 0.6 });
const bola = new THREE.SphereGeometry(1, 20, 14);
const pico = new THREE.ConeGeometry(1, 1, 10);
pico.rotateX(Math.PI / 2); // apunta hacia delante
const negro = piel("#0b0c0f", 0.3), naranja = piel("#f08a2a"), dorso = piel("#323b4a");
const brillo = new THREE.MeshBasicMaterial({ color: "#ffffff" });

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, escala: number[],
               pos: number[], padre: THREE.Object3D): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(escala[0], escala[1], escala[2]);
  m.position.set(pos[0], pos[1], pos[2]);
  padre.add(m);
  return m;
}

/* ---------- Patas: tobillo, tres dedos con membrana y uñas ---------- */

const PUNTAS = [[-0.1, 0.15], [0, 0.215], [0.1, 0.15]]; // [x, z] de cada uña

const geoMembrana = ((): THREE.ExtrudeGeometry => {
  const f = new THREE.Shape();
  f.moveTo(-0.04, -0.035);
  f.lineTo(0.04, -0.035);
  f.lineTo(0.1, 0.15);
  f.quadraticCurveTo(0.045, 0.115, 0.038, 0.135);
  f.lineTo(0, 0.215);
  f.lineTo(-0.038, 0.135);
  f.quadraticCurveTo(-0.045, 0.115, -0.1, 0.15);
  f.closePath();
  const geo = new THREE.ExtrudeGeometry(f, {
    depth: 0.016, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2); // acostada sobre el suelo
  geo.translate(0, 0.022, 0);
  return geo;
})();

const geoTobillo = new THREE.CylinderGeometry(0.042, 0.032, 0.17, 12);
const cuero = piel("#37302f", 0.7), dedo = piel("#57494a", 0.6);

function crearPata(): THREE.Group {
  const p = new THREE.Group();
  p.add(new THREE.Mesh(geoMembrana, cuero));
  malla(geoTobillo, cuero, [1, 1, 1], [0, 0.1, 0], p); // sube hasta meterse en el cuerpo
  for (const [x, z] of PUNTAS) {
    const largo = Math.hypot(x, z);
    const hueso = malla(bola, dedo, [0.018, 0.017, largo / 2], [x / 2, 0.028, z / 2], p);
    hueso.rotation.y = Math.atan2(x, z);
    const una = malla(pico, negro, [0.01, 0.009, 0.045], [x * 1.08, 0.016, z * 1.08], p);
    una.rotation.set(0.3, Math.atan2(x, z), 0, "YXZ");
  }
  return p;
}

interface Pinguino {
  raiz: THREE.Group;    // posición y rumbo en el suelo
  cuerpo: THREE.Group;  // se balancea o se acuesta
  alas: THREE.Group[];
  patas: THREE.Group[];
}

function crearPinguino(tam: number): Pinguino {
  const raiz = new THREE.Group(), modelo = new THREE.Group(), cuerpo = new THREE.Group();
  modelo.scale.setScalar(tam);
  raiz.add(modelo);
  modelo.add(cuerpo);

  malla(geoCuerpo, matCuerpo, [1, 1, 0.9], [0, 0, 0], cuerpo);
  malla(pico, negro, [0.032, 0.032, 0.2], [0, 0.845, 0.2], cuerpo).rotation.x = 0.16;
  malla(pico, naranja, [0.017, 0.012, 0.13], [0, 0.823, 0.18], cuerpo).rotation.x = 0.18;
  for (const s of [-1, 1]) {
    malla(bola, negro, [0.019, 0.019, 0.019], [s * 0.074, 0.875, 0.087], cuerpo);
    malla(bola, brillo, [0.006, 0.006, 0.006], [s * 0.081, 0.882, 0.103], cuerpo);
  }
  malla(pico, dorso, [0.07, 0.035, 0.18], [0, 0.11, -0.23], cuerpo).rotation.x = Math.PI + 0.35;

  const alas = [-1, 1].map((s) => {
    const hombro = new THREE.Group();
    hombro.position.set(s * 0.17, 0.62, 0);
    malla(bola, dorso, [0.033, 0.21, 0.08], [s * 0.02, -0.18, 0], hombro);
    cuerpo.add(hombro);
    return hombro;
  });
  const patas = [-1, 1].map(() => {
    const p = crearPata();
    modelo.add(p);
    return p;
  });

  raiz.add(crearSombra(tam * 0.8));
  return { raiz, cuerpo, alas, patas };
}

/** Deja el pingüino de pie, con las alas abiertas en el ángulo dado. */
function reposo(p: Pinguino, alas: number): void {
  p.cuerpo.rotation.set(0, 0, 0);
  p.cuerpo.position.set(0, 0, 0);
  p.alas.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * alas));
  p.patas.forEach((f, i) => {
    const s = i ? 1 : -1;
    f.position.set(s * 0.105, 0, 0.07);
    f.rotation.set(0, s * 0.22, 0); // dedos un poco hacia fuera
  });
}

/** Andar bamboleante: el cuerpo se mece y las patas se alternan. */
function caminar(p: Pinguino, fase: number): void {
  reposo(p, 0.22 + 0.12 * Math.abs(Math.sin(fase)));
  p.cuerpo.rotation.z = Math.sin(fase) * 0.13;
  p.cuerpo.position.y = Math.abs(Math.cos(fase)) * 0.025;
  p.patas.forEach((f, i) => {
    const paso = fase + i * Math.PI;
    const enAire = Math.max(0, -Math.sin(paso));
    f.position.z = 0.05 + Math.cos(paso) * 0.085;
    f.position.y = enAire * 0.065;
    f.rotation.x = -Math.cos(paso) * enAire * 0.45; // levanta el talón y apoya de nuevo
  });
}

/** Profundidad (z) del pingüino más lejano: la nieve debe empezar más arriba que sus patas. */
export const fondoPinguinos = (aspecto: number): number => (aspecto < 0.8 ? -5.8 : -4.6);

export function crearPinguinos() {
  const grupo = new THREE.Group();
  const nuevo = (tam: number): Pinguino => {
    const p = crearPinguino(tam * 1.22);
    grupo.add(p.raiz);
    return p;
  };

  // dos parejas que pasean en sentidos contrarios
  const paseos = [
    { a: nuevo(1.05), b: nuevo(0.95), z: -4.6, sentido: 1, inicio: 0.2, velocidad: 0.34 },
    { a: nuevo(1.0), b: nuevo(0.9), z: -2.9, sentido: -1, inicio: 0.72, velocidad: 0.27 },
  ];
  const novios = [nuevo(1.05), nuevo(0.95)];
  const juego = [nuevo(0.92), nuevo(0.85)];
  const travieso = nuevo(0.85);
  const nieve = new THREE.Mesh(bola, piel("#ffffff", 0.9));
  nieve.scale.setScalar(0.11);
  grupo.add(nieve);

  const corazon = new THREE.CanvasTexture(lienzo(64, (g) => {
    g.fillStyle = "#e8436a";
    g.beginPath();
    g.moveTo(32, 56);
    g.bezierCurveTo(-8, 28, 12, 0, 32, 18);
    g.bezierCurveTo(52, 0, 72, 28, 32, 56);
    g.fill();
  }));
  corazon.colorSpace = THREE.SRGBColorSpace;
  const amor = new THREE.Sprite(new THREE.SpriteMaterial({ map: corazon, depthWrite: false }));
  grupo.add(amor);

  // medio ancho visible a cada profundidad: se recalcula al cambiar la pantalla
  let medio = (_z: number): number => 6;
  let vertical = false;

  // huellas, surco y nieve que salta
  const huellas = crearMarcas(dibujoHuella, 320, 9);
  const surco = crearMarcas(dibujoSurco, 260, 6);
  const salpica = crearSalpicadura(900);
  grupo.add(huellas.malla, surco.malla, salpica.puntos);
  const enElAire = paseos.map(() => [[false, false], [false, false]]);
  const pie = new THREE.Vector3();
  let antes = 0;
  let ultimoX: number | null = null; // último tramo del surco
  let porSoltar = 0;                 // granos pendientes de la salpicadura

  return {
    grupo,
    ajustar(camara: THREE.PerspectiveCamera): void {
      const frente = camara.getWorldDirection(new THREE.Vector3());
      vertical = camara.aspect < 0.8;
      salpica.escala((window.innerHeight * Math.min(window.devicePixelRatio || 1, 2)) /
        (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))));
      medio = (z) => new THREE.Vector3(0, 0, z).sub(camara.position).dot(frente) *
        Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * camara.aspect;
    },
    animar(t: number): void {
      const dt = Math.max(0, Math.min(0.05, t - antes));
      antes = t;
      // paseos: cruzan la pantalla y vuelven a entrar por el otro lado
      paseos.forEach((q, n) => {
        const borde = medio(q.z) + 1.2;
        const avance = (q.inicio * 2 * borde + t * q.velocidad) % (2 * borde);
        const x = q.sentido * (avance - borde);
        [q.a, q.b].forEach((p, i) => {
          p.raiz.position.set(x - q.sentido * i * 0.74, 0, q.z + i * 0.25);
          p.raiz.rotation.y = q.sentido * 1.25;
          const fase = t * 5 + i * 1.3;
          caminar(p, fase);

          // cada vez que una pata vuelve a apoyarse, deja su huella
          p.patas.forEach((f, j) => {
            const arriba = -Math.sin(fase + j * Math.PI) > 0.05;
            if (enElAire[n][i][j] && !arriba) {
              p.raiz.updateMatrixWorld(true);
              f.getWorldPosition(pie);
              // se separan las dos filas para que cada pisada se distinga
              huellas.poner(pie.x, pie.z + (j ? 0.14 : -0.06), p.raiz.rotation.y, 0.2, 0.19, t);
              for (let k = 0; k < 4; k++) {
                salpica.lanzar(pie.x, 0.03, pie.z, azar(-0.35, 0.35), azar(0.3, 0.9), azar(-0.25, 0.35), azar(0.035, 0.07));
              }
            }
            enElAire[n][i][j] = arriba;
          });
        });
      });

      // la parejita: se miran, se acercan y juntan los picos
      const zn = vertical ? -5.8 : -3.8;
      const xn = medio(zn) * (vertical ? 0.74 : 0.56);
      const beso = Math.pow(0.5 + 0.5 * Math.sin(t * 1.1), 3);
      novios.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.raiz.position.set(xn + s * (0.41 - 0.1 * beso), 0, zn);
        p.raiz.rotation.y = -s * 1.2;
        reposo(p, 0.15);
        p.cuerpo.rotation.x = beso * 0.13;
      });
      amor.position.set(xn, 1.4 + beso * 0.35, zn);
      amor.scale.setScalar(0.34 * beso);

      // juego: se lanzan una bola de nieve
      const zj = vertical ? -5.6 : -3.5;
      const xj = -medio(zj) * (vertical ? 0.72 : 0.56);
      const sep = vertical ? 0.55 : 0.95;
      const vuelo = (t * 0.7) % 2;
      const k = vuelo < 1 ? vuelo : 2 - vuelo;
      juego.forEach((p, i) => {
        const s = i ? 1 : -1;
        const lanza = Math.max(0, 1 - Math.abs(k - i) * 4); // cerca de tener la bola
        p.raiz.position.set(xj + s * sep, 0, zj);
        p.raiz.rotation.y = -s * 1.1;
        reposo(p, 0.25 + lanza * 1.5);
        p.raiz.position.y = lanza * 0.12;
      });
      nieve.position.set(xj + (k * 2 - 1) * (sep - 0.26), 0.73 + Math.sin(k * Math.PI) * 0.9, zj);

      // el travieso: se desliza de panza de un lado a otro
      const zt = -1.9;
      const alcance = medio(zt) * 0.82;
      const x = Math.sin(t * 0.33 + 2) * alcance;
      const rumbo = Math.cos(t * 0.33 + 2) >= 0 ? 1 : -1;
      reposo(travieso, 1.0 + Math.sin(t * 9) * 0.25);
      travieso.cuerpo.rotation.x = 1.45;
      travieso.cuerpo.position.set(0, 0.22, -0.45);
      travieso.patas.forEach((f, i) => {
        const s = i ? 1 : -1;
        f.position.set(s * 0.085, 0.17, -0.42);
        f.rotation.set(1.45 + Math.sin(t * 9 + i * Math.PI) * 0.2, Math.PI, 0); // pataleo
      });
      travieso.raiz.position.set(x, 0, zt);
      travieso.raiz.rotation.y = rumbo * 1.35;

      // surco detrás de la panza y nieve salpicando: más fuerte cuanto más rápido va
      const prisa = Math.abs(Math.cos(t * 0.33 + 2));
      const giro = travieso.raiz.rotation.y;
      const ax = Math.sin(giro), az = Math.cos(giro); // hacia dónde va
      if (ultimoX === null || Math.abs(x - ultimoX) > 0.09) {
        surco.poner(x - ax * 0.15, zt - az * 0.15, giro, 0.7, 0.34, t);
        ultimoX = x;
      }
      porSoltar += dt * 420 * prisa * prisa;
      for (; porSoltar >= 1; porSoltar--) {
        const lado = Math.random() < 0.5 ? -1 : 1;
        const punto = azar(-0.45, 0.55); // desde las patas hasta el pecho
        const abre = azar(0.3, 1.1) * lado, atras = -azar(0.2, 1.1) * prisa;
        const grumo = Math.random() < 0.08;
        salpica.lanzar(x + ax * punto + az * lado * 0.22, 0.05, zt + az * punto - ax * lado * 0.22,
          ax * atras + az * abre, azar(0.8, 2.6) * (0.4 + prisa * 0.6), az * atras - ax * abre,
          grumo ? azar(0.14, 0.22) : azar(0.05, 0.12));
      }
      huellas.animar(t);
      surco.animar(t);
      salpica.animar(dt);
    },
  };
}
