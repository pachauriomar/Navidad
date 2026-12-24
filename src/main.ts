/* Punto de entrada: une el fondo, la escena 3D, la nieve y el botón. */
import * as THREE from "three";
import { ALTURA_ESTRELLA, crearArbol } from "./arbol";
import { pintarFondo } from "./fondo";
import { mostrarEstrella, mostrarMensaje } from "./mensajes";
import { crearNieve } from "./nieve";
import { crearPinguinos, fondoPinguinos } from "./pinguinos";
import { crearPortada } from "./portada";
import { crearRegalos, crearSombra } from "./regalos";
import "./respuesta";
import { limitar, rebote } from "./util";

const lienzoFondo = document.getElementById("fondo") as HTMLCanvasElement;
const lienzoEscena = document.getElementById("escena") as HTMLCanvasElement;
const boton = document.getElementById("iniciar") as HTMLButtonElement;
const nieve = crearNieve(document.getElementById("nieve") as HTMLCanvasElement);

const portada = crearPortada(document.getElementById("portada") as HTMLCanvasElement);

const renderer = new THREE.WebGLRenderer({ canvas: lienzoEscena, alpha: true, antialias: true });
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

escena.add(new THREE.HemisphereLight("#fff4f6", "#6a5a80", 1.9));
const sol = new THREE.DirectionalLight("#ffe0b8", 1.7);
sol.position.set(-4, 5, 6);
const contraluz = new THREE.DirectionalLight("#ff9ec4", 0.9);
contraluz.position.set(3, 3, -5);
escena.add(sol, contraluz);

const arbol = crearArbol();
const regalos = crearRegalos();
const pinguinos = crearPinguinos();
const sombraArbol = crearSombra(5);
escena.add(sombraArbol, arbol.grupo, regalos.grupo, pinguinos.grupo);

/** Encuadra la escena para que quepa igual en celular (vertical) y computadora. */
function ajustar(): void {
  const ancho = window.innerWidth, alto = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(ancho, alto, false);

  const aspecto = ancho / alto;
  // altura visible (en unidades del mundo): manda el alto o el ancho, lo que apriete más
  const visible = Math.max(5 / 0.64, 4.9 / aspecto);
  const fraccionSuelo = aspecto < 0.8 ? 0.83 : 0.87;
  const mira = new THREE.Vector3(0, (fraccionSuelo - 0.5) * visible, 0);
  const dist = visible / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)));
  const inclinacion = THREE.MathUtils.degToRad(9);
  camara.aspect = aspecto;
  camara.position.set(0, mira.y + dist * Math.sin(inclinacion), dist * Math.cos(inclinacion));
  camara.lookAt(mira);
  camara.updateProjectionMatrix();
  camara.updateMatrixWorld();
  pinguinos.ajustar(camara);

  const enPantalla = (y: number, z = 0): number =>
    ((1 - new THREE.Vector3(0, y, z).project(camara).y) / 2) * alto;
  pintarFondo(lienzoFondo, ancho, alto, dpr, enPantalla(0), enPantalla(ALTURA_ESTRELLA),
              enPantalla(0, fondoPinguinos(aspecto)));
  nieve.ajustar(ancho, alto, dpr);
  portada.ajustar(ancho, alto, dpr);
}

let inicio: number | null = null; // instante del clic (segundos)
let anterior = performance.now() / 1000;

function cuadro(ms: number): void {
  const ahora = ms / 1000;
  const dt = Math.max(0, Math.min(0.05, ahora - anterior));
  anterior = ahora;
  nieve.dibujar(ahora, dt);
  // la portada deja de dibujarse cuando termina de desvanecerse
  if (inicio === null || ahora - inicio < 1.6) portada.dibujar(ahora, dt);

  if (inicio !== null) {
    const t = ahora - inicio;
    const p = limitar((t - 0.3) / 2.4);
    const escala = Math.max(0.001, rebote(p));
    arbol.grupo.visible = p > 0;
    arbol.grupo.scale.setScalar(escala);
    sombraArbol.scale.setScalar(escala);
    // gira sin parar, con un impulso extra mientras crece
    arbol.grupo.rotation.y = t * 0.5 + 4 * (1 - Math.pow(1 - p, 3));
    arbol.animar(t);
    regalos.animar(t);
    pinguinos.animar(t);
    renderer.render(escena, camara);
  }
  requestAnimationFrame(cuadro);
}

boton.addEventListener("click", () => {
  if (inicio !== null) return;
  inicio = performance.now() / 1000;
  boton.classList.add("oculto");
  boton.disabled = true;
  document.body.classList.add("iniciado");
  document.getElementById("titulo")!.removeAttribute("aria-hidden");
});

const rayo = new THREE.Raycaster();
function apuntar(e: MouseEvent): void {
  rayo.setFromCamera(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1,
                                       1 - (e.clientY / window.innerHeight) * 2), camara);
}

function cajaEn(e: MouseEvent): number {
  if (inicio === null) return -1;
  apuntar(e);
  return regalos.buscar(rayo);
}

function estrellaEn(e: MouseEvent): boolean {
  if (inicio === null || !arbol.grupo.visible) return false;
  apuntar(e);
  return arbol.tocaEstrella(rayo);
}

// Al tocar una caja: brinca y luego se abre su mensaje.
lienzoEscena.addEventListener("click", (e) => {
  // sin retraso: así el navegador permite reproducir el video con sonido
  if (estrellaEn(e)) return mostrarEstrella();
  const i = cajaEn(e);
  if (i < 0 || inicio === null) return;
  regalos.brincar(i, performance.now() / 1000 - inicio);
  mostrarMensaje(i, 450);
});

lienzoEscena.addEventListener("pointermove", (e) => {
  lienzoEscena.style.cursor = estrellaEn(e) || cajaEn(e) >= 0 ? "pointer" : "default";
});

window.addEventListener("resize", ajustar);
ajustar();
requestAnimationFrame(cuadro);
