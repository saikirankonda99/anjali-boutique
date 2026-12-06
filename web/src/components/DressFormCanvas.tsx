"use client";

import { useEffect, useRef } from "react";

/*
  A tailor's dress form wearing a blouse and a pleated lehenga, modelled in 3D
  and drawn with WebGL. It turns slowly by itself, and can be spun by dragging
  with a mouse or a finger.

  The shape is a surface of revolution: a side profile (how wide the form is at
  each height) swept in a circle, squeezed front to back, with pleats folded
  into the skirt. The fragment shader lights it and weaves the patterns: gold
  buttas, panel seams and a zari border with a temple edge at the hem.

  It needs no library. Without WebGL the canvas simply stays empty.
*/

const VERTEX_SHADER = `
attribute vec3 aPosition;
attribute vec2 aUv;
attribute float aPart;
uniform mat4 uModelView;
uniform mat4 uProjection;
uniform float uTime;
varying vec2 vUv;
varying float vPart;
varying vec3 vView;

void main() {
  vUv = aUv;
  vPart = aPart;
  vec3 position = aPosition;
  // The skirt sways a little, more towards the hem.
  if (aPart < 0.5) {
    float sway = aUv.y * aUv.y;
    position.x += sin(uTime * 0.9 + position.y * 2.2) * 0.022 * sway;
    position.z += cos(uTime * 0.7 + position.y * 1.7) * 0.016 * sway;
  }
  vec4 view = uModelView * vec4(position, 1.0);
  vView = view.xyz;
  gl_Position = uProjection * view;
}
`;

const FRAGMENT_SHADER = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 vUv;
varying float vPart;
varying vec3 vView;

const vec3 MAROON_DEEP = vec3(0.26, 0.03, 0.08);
const vec3 MAROON = vec3(0.66, 0.09, 0.19);
const vec3 RANI = vec3(0.86, 0.13, 0.42);
const vec3 LEAF_DEEP = vec3(0.02, 0.16, 0.12);
const vec3 LEAF = vec3(0.07, 0.42, 0.31);
const vec3 GOLD_DARK = vec3(0.46, 0.32, 0.07);
const vec3 GOLD = vec3(0.88, 0.69, 0.22);
const vec3 GOLD_LIGHT = vec3(1.0, 0.93, 0.66);
const vec3 LINEN = vec3(0.90, 0.84, 0.72);

float diamond(vec2 p, float size) {
  return 1.0 - smoothstep(size, size * 1.3, abs(p.x) + abs(p.y));
}

void main() {
  vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
  vec3 viewDir = normalize(-vView);
  if (dot(normal, viewDir) < 0.0) normal = -normal;

  vec3 keyLight = normalize(vec3(-0.55, 0.65, 0.6));
  vec3 fillLight = normalize(vec3(0.7, 0.1, 0.5));
  vec3 halfDir = normalize(keyLight + viewDir);

  float diffuse = max(dot(normal, keyLight), 0.0);
  float fill = max(dot(normal, fillLight), 0.0) * 0.35;
  float sheen = pow(max(dot(normal, halfDir), 0.0), 18.0);
  float glint = pow(max(dot(normal, halfDir), 0.0), 80.0);
  float rim = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
  float light = clamp(0.16 + diffuse * 0.9 + fill, 0.0, 1.3);

  vec3 cloth;
  float gold = 0.0;

  if (vPart < 0.5) {
    // The lehenga skirt. vUv.y runs from the waist (0) to the hem (1).
    float t = vUv.y;
    vec3 body = mix(MAROON_DEEP, MAROON, light);
    body = mix(body, RANI, rim * 0.55);

    vec2 cell = vec2(vUv.x * 40.0, t * 15.0);
    cell.x += step(1.0, mod(floor(cell.y), 2.0)) * 0.5;
    float butta = diamond(fract(cell) - 0.5, 0.11) * step(0.1, t) * (1.0 - step(0.78, t));

    // Thin gold seams where the panels of the skirt meet.
    float seam = 1.0 - smoothstep(0.012, 0.02, abs(fract(vUv.x * 12.0) - 0.5));
    seam *= step(0.03, t) * (1.0 - step(0.8, t)) * 0.8;

    // The zari border at the hem, with a temple edge above it.
    float tooth = abs(fract(vUv.x * 48.0) - 0.5) * 2.0;
    float border = step(0.84 - 0.03 * (1.0 - tooth), t);
    float stripes =
        (smoothstep(0.862, 0.866, t) - smoothstep(0.878, 0.882, t))
      + (smoothstep(0.952, 0.956, t) - smoothstep(0.985, 0.99, t));
    vec2 borderCell = vec2(fract(vUv.x * 30.0) - 0.5, (t - 0.917) * 22.0);
    float borderMotif = diamond(borderCell, 0.26) * step(0.885, t) * (1.0 - step(0.95, t));
    float waistband = 1.0 - step(0.03, t);

    vec3 borderColor = mix(LEAF_DEEP, LEAF, light);
    cloth = mix(body, borderColor, border);
    gold = clamp((butta + seam) * (1.0 - border) + border * (stripes + borderMotif) + waistband, 0.0, 1.0);
  } else if (vPart < 1.5) {
    // The blouse, and above it the linen of the form itself.
    float s = vUv.y;
    vec3 blouse = mix(LEAF_DEEP, LEAF, light);
    blouse = mix(blouse, vec3(0.2, 0.75, 0.55), rim * 0.35);
    vec2 cell = vec2(vUv.x * 26.0, s * 13.0);
    cell.x += step(1.0, mod(floor(cell.y), 2.0)) * 0.5;
    float butta = diamond(fract(cell) - 0.5, 0.1) * step(0.12, s) * (1.0 - step(0.74, s));
    float bands = (1.0 - step(0.07, s)) + (step(0.77, s) - step(0.83, s));
    float isBlouse = 1.0 - step(0.83, s);
    vec3 linen = LINEN * (0.35 + light * 0.75);
    cloth = mix(linen, blouse, isBlouse);
    gold = clamp((butta + bands) * isBlouse, 0.0, 1.0);
  } else if (vPart < 2.5) {
    // The neck of the form.
    cloth = LINEN * (0.35 + light * 0.75);
  } else {
    // The turned cap on top.
    cloth = mix(GOLD_DARK, GOLD, light);
    gold = 1.0;
  }

  vec3 goldColor = mix(GOLD_DARK, GOLD, clamp(light, 0.0, 1.0));
  goldColor = mix(goldColor, GOLD_LIGHT, clamp(sheen + glint, 0.0, 1.0));
  vec3 color = mix(cloth, goldColor, gold);
  color += vec3(1.0, 0.72, 0.66) * (sheen * 0.22 + glint * 0.4) * (1.0 - gold) * step(vPart, 1.5);
  color += vec3(1.0, 0.82, 0.6) * rim * 0.12;

  gl_FragColor = vec4(color, 1.0);
}
`;

const AROUND = 144; // points around the form

type Profile = { y: number; radius: number; depth: number };

// Smoothly blends between hand-placed control points [position, value].
function curve(points: Array<[number, number]>, at: number): number {
  if (at <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (at <= points[i][0]) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const k = (at - x0) / (x1 - x0);
      const eased = k * k * (3 - 2 * k);
      return y0 + (y1 - y0) * eased;
    }
  }
  return points[points.length - 1][1];
}

// Each part gives, for a height fraction v, where that ring sits and how big it is.
const PARTS: Array<{ rows: number; ring: (v: number) => Profile; pleats: boolean }> = [
  {
    // Skirt: waist to hem, flaring like a bell.
    rows: 84,
    pleats: true,
    ring: (v) => ({ y: 0.12 - 1.47 * v, radius: 0.335 + 0.74 * Math.pow(v, 0.82), depth: 0.8 + 0.2 * v }),
  },
  {
    // Torso: waist, bust, shoulders, then in to the neck.
    rows: 64,
    pleats: false,
    ring: (v) => ({
      y: 0.12 + curve([[0, 0], [0.86, 0.8], [1, 0.93]], v),
      radius: curve([[0, 0.335], [0.2, 0.36], [0.48, 0.47], [0.7, 0.46], [0.84, 0.4], [0.93, 0.22], [1, 0.13]], v),
      depth: curve([[0, 0.8], [0.48, 0.74], [0.8, 0.58], [1, 0.9]], v),
    }),
  },
  {
    rows: 10,
    pleats: false,
    ring: (v) => ({ y: 1.05 + 0.15 * v, radius: 0.13 - 0.012 * v, depth: 0.95 }),
  },
  {
    // The cap: a small turned knob.
    rows: 16,
    pleats: false,
    ring: (v) => ({
      y: 1.2 + 0.17 * v,
      radius: curve([[0, 0.118], [0.3, 0.165], [0.65, 0.15], [1, 0.001]], v),
      depth: 1,
    }),
  },
];

function buildForm() {
  const positions: number[] = [];
  const uvs: number[] = [];
  const parts: number[] = [];
  const indices: number[] = [];

  PARTS.forEach((part, partIndex) => {
    const first = positions.length / 3;
    for (let row = 0; row <= part.rows; row++) {
      const v = row / part.rows;
      const { y, radius, depth } = part.ring(v);
      for (let column = 0; column <= AROUND; column++) {
        const u = column / AROUND;
        const angle = u * Math.PI * 2;
        let r = radius;
        if (part.pleats) {
          // Narrow pleats over broad folds, both deepening towards the hem.
          r *= 1 + 0.05 * v * Math.sin(angle * 28) + 0.03 * v * Math.sin(angle * 7 + 1.3);
        }
        let z = Math.sin(angle) * r * depth;
        if (partIndex === 1) {
          // A little fullness at the front of the bust.
          z += 0.07 * Math.exp(-Math.pow((v - 0.5) / 0.16, 2)) * Math.max(0, Math.sin(angle));
        }
        positions.push(Math.cos(angle) * r, y, z);
        uvs.push(u, v);
        parts.push(partIndex);
      }
    }
    for (let row = 0; row < part.rows; row++) {
      for (let column = 0; column < AROUND; column++) {
        const a = first + row * (AROUND + 1) + column;
        const b = a + 1;
        const c = a + AROUND + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  });

  return {
    positions: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    parts: new Float32Array(parts),
    indices: new Uint16Array(indices),
  };
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function DressFormCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl || !gl.getExtension("OES_standard_derivatives")) return;

    const vertexShader = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!vertexShader || !fragmentShader || !program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const form = buildForm();
    const attribute = (name: string, data: Float32Array, size: number) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    };
    attribute("aPosition", form.positions, 3);
    attribute("aUv", form.uvs, 2);
    attribute("aPart", form.parts, 1);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, form.indices, gl.STATIC_DRAW);

    const modelViewLocation = gl.getUniformLocation(program, "uModelView");
    const projectionLocation = gl.getUniformLocation(program, "uProjection");
    const timeLocation = gl.getUniformLocation(program, "uTime");

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let visible = true;
    let disposed = false;
    let angle = 0.6;
    let spin = 0.006; // radians each frame; a drag adds to it, then it settles back
    let dragging = false;
    let lastX = 0;
    const started = performance.now();

    const draw = () => {
      if (disposed) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);

      if (!dragging) {
        angle += spin;
        spin += (0.006 - spin) * 0.03;
      }

      const aspect = width / height;
      const fov = (30 * Math.PI) / 180;
      const f = 1 / Math.tan(fov / 2);
      const near = 0.1;
      const far = 40;
      const projection = new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) / (near - far), -1,
        0, 0, (2 * far * near) / (near - far), 0,
      ]);
      // Stand back far enough that the whole form fits, whatever the canvas shape.
      const distance = Math.max(7.4, 5.4 / aspect);
      const c = Math.cos(angle), s = Math.sin(angle);
      const tilt = 0.12;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      // Turn about the upright axis, tip towards the viewer a little, then step back.
      const modelView = new Float32Array([
        c, st * s, -ct * s, 0,
        0, ct, st, 0,
        s, -st * c, ct * c, 0,
        0, 0.1, -distance, 1,
      ]);

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(projectionLocation, false, projection);
      gl.uniformMatrix4fv(modelViewLocation, false, modelView);
      gl.uniform1f(timeLocation, reducedMotion ? 0 : (performance.now() - started) / 1000);
      gl.drawElements(gl.TRIANGLES, form.indices.length, gl.UNSIGNED_SHORT, 0);

      if ((!reducedMotion || dragging) && visible && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    const onDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
      restart();
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const delta = (event.clientX - lastX) * 0.012;
      lastX = event.clientX;
      angle += delta;
      spin = Math.max(-0.12, Math.min(0.12, delta));
    };
    const onUp = () => {
      dragging = false;
      restart();
    };

    const observer = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) restart();
    });
    observer.observe(canvas);
    const onVisibility = () => { if (!document.hidden) restart(); };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", restart);
    document.addEventListener("visibilitychange", onVisibility);
    restart();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", restart);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="A dress form wearing a green blouse and a maroon lehenga with a gold border. Drag to turn it."
      className={`block h-full w-full cursor-grab touch-pan-y active:cursor-grabbing ${className}`}
    />
  );
}
