/* Marcas vivas en la nieve: huellas y surco que se borran solos, y nieve que salpica. */
import * as THREE from "three";
import { azar, lienzo, TAU } from "./util";

/** Calcomanías acostadas sobre el piso. Cuando se llenan, se reutiliza la más antigua. */
export function crearMarcas(dibujo: (g: CanvasRenderingContext2D) => void, total: number, vida: number) {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const nace = new THREE.InstancedBufferAttribute(new Float32Array(total).fill(-1e4), 1);
  geo.setAttribute("nace", nace);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { mapa: { value: new THREE.CanvasTexture(lienzo(64, dibujo)) }, ahora: { value: 0 }, vida: { value: vida } },
    vertexShader: `
      attribute float nace; uniform float ahora; uniform float vida;
      varying vec2 vUv; varying float vA;
      void main() {
        vUv = uv;
        float edad = ahora - nace;
        vA = edad < 0.0 ? 0.0 : 1.0 - smoothstep(vida * 0.55, vida, edad);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D mapa; varying vec2 vUv; varying float vA;
      void main() {
        vec4 c = texture2D(mapa, vUv);
        gl_FragColor = vec4(c.rgb, c.a * vA);
      }`,
  });
  const malla = new THREE.InstancedMesh(geo, mat, total);
  malla.frustumCulled = false;
  malla.renderOrder = -4; // antes que la silueta del árbol, para no taparla
  const molde = new THREE.Object3D();
  let n = 0;

  return {
    malla,
    poner(x: number, z: number, rumbo: number, ancho: number, largo: number, t: number): void {
      molde.position.set(x, 0.006, z);
      molde.rotation.set(0, rumbo, 0);
      molde.scale.set(ancho, 1, largo);
      molde.updateMatrix();
      malla.setMatrixAt(n, molde.matrix);
      malla.instanceMatrix.needsUpdate = true;
      nace.setX(n, t);
      nace.needsUpdate = true;
      n = (n + 1) % total;
    },
    animar(t: number): void {
      mat.uniforms.ahora.value = t;
    },
  };
}

/** Huella de tres dedos (los dedos apuntan hacia +z del pingüino). */
export function dibujoHuella(g: CanvasRenderingContext2D): void {
  const forma = (dy: number, color: string, grosor: number): void => {
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineCap = "round";
    g.lineWidth = grosor;
    for (const [x, y] of [[12, 50], [32, 57], [52, 50]]) {
      g.beginPath();
      g.moveTo(32, 20 + dy);
      g.lineTo(x, y + dy);
      g.stroke();
    }
    g.beginPath();
    g.arc(32, 19 + dy, grosor * 0.75, 0, TAU);
    g.fill();
  };
  forma(5, "rgba(255,255,255,0.95)", 13);   // nieve empujada hacia el borde
  forma(0, "rgba(70,104,156,0.85)", 11);    // hueco en sombra
}

/** Tramo del surco que deja la panza: centro hundido y bordes levantados. */
export function dibujoSurco(g: CanvasRenderingContext2D): void {
  const d = g.createLinearGradient(8, 0, 56, 0);
  d.addColorStop(0, "rgba(255,255,255,0)");
  d.addColorStop(0.14, "rgba(255,255,255,0.9)");
  d.addColorStop(0.32, "rgba(96,130,180,0.55)");
  d.addColorStop(0.55, "rgba(160,190,225,0.4)");
  d.addColorStop(0.84, "rgba(255,255,255,0.9)");
  d.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = d;
  g.fillRect(8, 0, 48, 64);
  g.globalCompositeOperation = "destination-in"; // puntas suaves para que los tramos se unan
  const p = g.createLinearGradient(0, 0, 0, 64);
  p.addColorStop(0, "rgba(0,0,0,0)");
  p.addColorStop(0.3, "rgba(0,0,0,1)");
  p.addColorStop(0.7, "rgba(0,0,0,1)");
  p.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = p;
  g.fillRect(0, 0, 64, 64);
}

/** Granos y terrones de nieve que saltan, caen y se deshacen. */
export function crearSalpicadura(total: number) {
  const pos = new Float32Array(total * 3), vel = new Float32Array(total * 3);
  const dato = new Float32Array(total * 2); // [tamaño, opacidad]
  const edad = new Float32Array(total).fill(9), dura = new Float32Array(total).fill(1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("dato", new THREE.BufferAttribute(dato, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { escala: { value: 800 } },
    vertexShader: `
      attribute vec2 dato; uniform float escala; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vA = dato.y;
        gl_PointSize = dato.x * escala / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vA;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        if (d > 1.0) discard;
        // blanco arriba y azulado abajo, para que se vea como un grumo sobre la nieve
        vec3 c = mix(vec3(1.0), vec3(0.48, 0.63, 0.86), smoothstep(-0.2, 0.4, p.y));
        gl_FragColor = vec4(c, vA * (1.0 - smoothstep(0.65, 1.0, d)));
      }`,
  });
  const puntos = new THREE.Points(geo, mat);
  puntos.frustumCulled = false;
  let n = 0;

  return {
    puntos,
    escala(valor: number): void {
      mat.uniforms.escala.value = valor;
    },
    lanzar(x: number, y: number, z: number, vx: number, vy: number, vz: number, tam: number): void {
      pos.set([x + azar(-0.05, 0.05), y, z + azar(-0.05, 0.05)], n * 3);
      vel.set([vx, vy, vz], n * 3);
      dato[n * 2] = tam;
      edad[n] = 0;
      dura[n] = azar(0.45, 0.95);
      n = (n + 1) % total;
    },
    animar(dt: number): void {
      for (let i = 0; i < total; i++) {
        edad[i] += dt;
        const resto = 1 - edad[i] / dura[i];
        if (resto <= 0) {
          dato[i * 2 + 1] = 0;
          continue;
        }
        vel[i * 3 + 1] -= 4.2 * dt; // gravedad
        for (let k = 0; k < 3; k++) pos[i * 3 + k] += vel[i * 3 + k] * dt;
        if (pos[i * 3 + 1] < 0.01) {
          pos[i * 3 + 1] = 0.01;
          vel.fill(0, i * 3, i * 3 + 3);
        }
        dato[i * 2 + 1] = Math.min(1, resto * 1.8);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.dato.needsUpdate = true;
    },
  };
}
