/* Ventana con el mensaje de cada caja. Puedes cambiar los textos aquí.
   El orden es el de las cajas en regalos.ts, de izquierda a derecha. */

const MENSAJES = [
  {
    foto: "001.jpeg",
    musica: "music001.m4a",
    titulo: "Para ti Amiga mia",
    parrafos: [
      "Una amistad sincera no se trata de estar presente solamente en los momentos buenos, sino de quedarse cuando las cosas se ponen difíciles. Gracias por cada risa, cada palabra de apoyo y por demostrarme que todavía existen personas con un corazón verdadero.", "Mi enfermera favorita, quiero verte pronto desfilar en tu graduación.",
    ],
  },
  {
    foto: "002.png",
    musica: "music002.m4a",
    titulo: "HoLA Cojatence xd",
    parrafos: [
      "Aunque nos separen tantos kilómetros, sigues muy cerca. Me acuerdo de ti en las cosas más sencillas.",  "Ojalá pronto podamos compartir un abrazo. Mientras tanto, te mando todo mi cariño desde aquí.",
    ],
  },
  {
    foto: "003.png",
    musica: "music003.m4a",
    titulo: "Pásalo bonito",
    parrafos: [
      "Estamos a poco de terminar el año y solo quería decirte que:",
      "Gracias por llegar a mi vida, por tu amistad y por tu cariño, por alegrarme los días, por tu tiempo. Te quiero.", "Que la Navidad te traiga alegría y que el Año Nuevo te llene de bendiciones.",
    ],
  },
  {
    foto: "004.jpeg",
    musica: "music004.m4a",
    titulo: "Paz para tu hogar",
    parrafos: [
      "Que la Nochebuena llegue sin prisas, con luces cálidas y una mesa compartida.",
      "Y que esa tranquilidad te acompañe todo el año.",
    ],
  },
  {
    foto: "005.jpeg",
    musica: "music005.m4a",
    titulo: "Por tus sueños, te hice con IA jajajaja ",
    parrafos: [
      "Que cada meta que tienes en mente encuentre su momento y su camino.",
      "Confío en ti. El año que viene tiene cosas grandes esperándote.",
    ],
  },
  {
    foto: "006.jpeg",
    musica: "music006.m4a",
    titulo: "Amigos por siempre",
    parrafos: [
      "A ti... Que sin saber quién era, un buen día decidiste incluirme en tu lista de amigos. A ti... que sin importarte, quién soy, cómo soy, y de dónde vengo me abriste el corazón y me brindaste lo más preciado que un ser humano me puede dar... ", "Tu amistad y tu valioso tiempo", "Quiero decirte gracias.",
    ],
  },
];

// La carta que abre la estrella de la punta del árbol.
const ESTRELLA = {
  video: "008.mp4",
  musica: "music007.m4a",
  titulo: "Hola Copito de Nieve",
  parrafos: [
    "La amistad no se trata de a quien haz conocido mas tiempo.",
    "Se trata de quien entro a tu vida, dijo 'estoy aquí para ti' y lo demostró.",
  ],
};

interface Carta { titulo: string; parrafos: string[]; musica: string; foto?: string; video?: string; }

const modal = document.getElementById("modal") as HTMLDialogElement;
const titulo = document.getElementById("modal-titulo")!;
const texto = document.getElementById("modal-texto")!;

const foto = document.getElementById("modal-foto") as HTMLImageElement;
const video = document.getElementById("modal-video") as HTMLVideoElement;

const cancion = new Audio();
cancion.loop = true;
let abriendo = false; // hay una carta a punto de abrirse

function detenerMusica(): void {
  cancion.pause();
  if (cancion.readyState > 0) cancion.currentTime = 0;
}

/**
 * La música arranca en el mismo instante del toque (los celulares lo exigen);
 * la carta puede aparecer un poco después, cuando la caja termina de brincar.
 */
function abrir(carta: Carta, espera = 0): void {
  if (modal.open || abriendo) return;
  abriendo = true;
  cancion.src = `music/${carta.musica}`;
  cancion.play().catch(() => {});
  window.setTimeout(() => mostrar(carta), espera);
}

function mostrar(carta: Carta): void {
  abriendo = false;
  titulo.textContent = carta.titulo;
  foto.hidden = !carta.foto;
  if (carta.foto) foto.src = `fotos/${carta.foto}`;
  video.hidden = !carta.video;
  if (carta.video) video.src = `fotos/${carta.video}`;
  texto.replaceChildren(...carta.parrafos.map((p) => {
    const linea = document.createElement("p");
    linea.textContent = p;
    return linea;
  }));
  modal.showModal();
  modal.querySelector(".contenido")!.scrollTop = 0; // siempre empieza por el título
  // si el navegador no deja reproducir solo, quedan los controles para darle "play"
  if (carta.video) video.play().catch(() => {});
}

export const mostrarMensaje = (indice: number, espera: number): void =>
  abrir(MENSAJES[indice % MENSAJES.length], espera);
export const mostrarEstrella = (): void => abrir(ESTRELLA);

video.muted = true; // suena la canción, no el audio del video
modal.addEventListener("close", () => {
  video.pause();
  detenerMusica();
});
document.getElementById("modal-cerrar")!.addEventListener("click", () => modal.close());
// tocar fuera de la ventana también la cierra
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.close();
});
