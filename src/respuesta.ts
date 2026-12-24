/* Botón "Responder": formulario opcional que envía la respuesta al correo mediante Formspree. */

// Los mensajes se ven en tu correo y en https://formspree.io (pestaña Submissions).
const FORMSPREE = "https://formspree.io/f/xnpvorpw";

const ventana = document.getElementById("respuesta") as HTMLDialogElement;
const formulario = document.getElementById("formulario") as HTMLFormElement;
const nombre = document.getElementById("nombre") as HTMLInputElement;
const comentario = document.getElementById("comentario") as HTMLTextAreaElement;
const aviso = document.getElementById("aviso")!;

/* ---------- Reproductor de música ---------- */

const audio = document.getElementById("musica-respuesta") as HTMLAudioElement;
const botonMusica = document.getElementById("musica-boton")!;
const linea = document.getElementById("musica-linea") as HTMLInputElement;
const tiempo = document.getElementById("musica-tiempo")!;

const reloj = (s: number): string =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";

function pintar(): void {
  const avance = audio.duration ? audio.currentTime / audio.duration : 0;
  linea.value = String(Math.round(avance * 1000));
  linea.style.setProperty("--avance", `${avance * 100}%`);
  tiempo.textContent = `${reloj(audio.currentTime)} / ${reloj(audio.duration)}`;
}

function estado(sonando: boolean): void {
  botonMusica.classList.toggle("sonando", sonando);
  botonMusica.setAttribute("aria-label", sonando ? "Detener música" : "Reproducir música");
}

function detener(): void {
  audio.pause();
  if (audio.readyState > 0) audio.currentTime = 0;
  pintar();
}

botonMusica.addEventListener("click", () => {
  if (audio.paused) audio.play().catch(() => { aviso.textContent = "No se pudo reproducir la música."; });
  else detener();
});
linea.addEventListener("input", () => {
  if (audio.duration) audio.currentTime = (Number(linea.value) / 1000) * audio.duration;
  pintar();
});
audio.addEventListener("play", () => estado(true));
audio.addEventListener("pause", () => estado(false));
audio.addEventListener("ended", detener);
audio.addEventListener("loadedmetadata", pintar);
audio.addEventListener("timeupdate", pintar);
ventana.addEventListener("close", detener); // al cerrar la ventana, la música se apaga

document.getElementById("responder")!.addEventListener("click", () => {
  aviso.textContent = "";
  ventana.showModal();
});
// lo escrito se conserva si se cierra sin enviar
document.getElementById("cancelar")!.addEventListener("click", () => ventana.close());

const enviar = formulario.querySelector('button[type="submit"]') as HTMLButtonElement;

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (enviar.disabled) return;
  const quien = nombre.value.trim(), que = comentario.value.trim();
  if (!quien || !que) {
    aviso.textContent = "Escribe tu nombre y tu comentario.";
    return;
  }
  enviar.disabled = true; // evita enviar dos veces
  aviso.textContent = "Enviando...";
  try {
    const r = await fetch(FORMSPREE, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ nombre: quien, comentario: que, _subject: `Respuesta de ${quien} 🎄` }),
    });
    if (!r.ok) throw new Error(String(r.status));
    formulario.reset();
    aviso.textContent = "¡Mensaje enviado! Gracias 💌";
  } catch {
    // lo escrito se conserva para volver a intentarlo
    aviso.textContent = "No se pudo enviar. Revisa tu internet e inténtalo otra vez.";
  } finally {
    enviar.disabled = false;
  }
});
