"use client";

import { useEffect, useRef } from "react";

/*
  A length of silk moving slowly in 3D, drawn with WebGL.

  The cloth is a flat grid of points. The vertex shader lifts each point into
  soft folds that drift over time; the fragment shader works out how the light
  falls on the folds and paints the weave: a maroon body with small gold
  buttas, and a green and gold zari border with a temple edge along one side.

  It needs no library. If WebGL is not available the canvas stays empty and
  the gradient behind it shows instead.
*/

const VERTEX_SHADER = `
attribute vec2 aUv;
uniform float uTime;
uniform vec2 uPointer;
uniform mat4 uMatrix;
varying vec2 vUv;
varying vec3 vPos;

void main() {
  vUv = aUv;
  float x = (aUv.x - 0.5) * 4.2;
  float y = (aUv.y - 0.5) * 2.8;

  // Long folds that travel along the cloth, plus smaller ripples across them.
  float z = 0.26 * sin(x * 1.15 + uTime * 0.45 + y * 0.35);
  z += 0.13 * sin(x * 2.6 - y * 1.7 + uTime * 0.7);
  z += 0.07 * sin(y * 3.4 + x * 0.6 + uTime * 0.55);
  z += 0.035 * sin(x * 6.0 + y * 4.5 - uTime * 0.9);
  float ridge = sin(x * 2.1 + y * 0.9 + uTime * 0.35);
  z += 0.09 * ridge * abs(ridge);

  // A gentle swell that follows the pointer.
  vec2 toPointer = vec2(x, y) - uPointer * vec2(2.1, 1.4);
  z += 0.16 * exp(-dot(toPointer, toPointer) * 0.9);

  vPos = vec3(x, y, z);
  gl_Position = uMatrix * vec4(vPos, 1.0);
}
`;

const FRAGMENT_SHADER = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 vUv;
varying vec3 vPos;
uniform float uTime;

const vec3 MAROON_DEEP = vec3(0.23, 0.035, 0.07);
const vec3 MAROON = vec3(0.56, 0.09, 0.15);
const vec3 RANI = vec3(0.78, 0.10, 0.36);
const vec3 LEAF = vec3(0.04, 0.26, 0.20);
const vec3 GOLD_DARK = vec3(0.50, 0.36, 0.08);
const vec3 GOLD = vec3(0.86, 0.68, 0.22);
const vec3 GOLD_LIGHT = vec3(1.0, 0.92, 0.62);

void main() {
  // The surface normal, from how the position changes between pixels.
  vec3 normal = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (normal.z < 0.0) normal = -normal;

  vec3 lightDir = normalize(vec3(-0.45, 0.55, 0.75));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfDir = normalize(lightDir + viewDir);

  float diffuse = max(dot(normal, lightDir), 0.0);
  float glint = pow(max(dot(normal, halfDir), 0.0), 90.0);
  float sheen = pow(max(dot(normal, halfDir), 0.0), 14.0);
  float facing = max(dot(normal, viewDir), 0.0);

  // Shot silk: the colour leans towards pink where the cloth turns away.
  vec3 body = mix(MAROON_DEEP, MAROON, 0.15 + 0.85 * diffuse * diffuse);
  body = mix(body, RANI, pow(1.0 - facing, 3.0) * 0.4);

  // Small gold buttas woven across the body, in staggered rows.
  vec2 cell = vUv * vec2(21.0, 14.0);
  cell.x += step(1.0, mod(floor(cell.y), 2.0)) * 0.5;
  vec2 inCell = fract(cell) - 0.5;
  float butta = 1.0 - smoothstep(0.075, 0.1, abs(inCell.x) + abs(inCell.y));

  // The zari border runs along the lower edge of the cloth.
  float v = vUv.y;
  float inBorder = 1.0 - smoothstep(0.208, 0.212, v);
  float tooth = abs(fract(vUv.x * 46.0) - 0.5) * 2.0;
  float temple = step(0.212, v) * (1.0 - step(0.212 + 0.034 * (1.0 - tooth), v));
  float stripes =
      (smoothstep(0.016, 0.019, v) - smoothstep(0.036, 0.039, v))
    + (smoothstep(0.052, 0.054, v) - smoothstep(0.060, 0.062, v))
    + (smoothstep(0.150, 0.152, v) - smoothstep(0.158, 0.160, v))
    + (smoothstep(0.174, 0.177, v) - smoothstep(0.198, 0.201, v));
  vec2 borderCell = vec2(vUv.x * 30.0, (v - 0.105) * 30.0 * 0.667);
  vec2 inBorderCell = vec2(fract(borderCell.x) - 0.5, borderCell.y);
  float borderMotif = 1.0 - smoothstep(0.2, 0.24, abs(inBorderCell.x) + abs(inBorderCell.y) * 1.2);
  borderMotif *= step(0.066, v) * (1.0 - step(0.146, v));

  float goldMask = clamp(butta * (1.0 - inBorder) * step(0.26, v)
    + inBorder * clamp(stripes + borderMotif, 0.0, 1.0)
    + temple * 0.0, 0.0, 1.0);

  vec3 border = mix(LEAF * 0.55, LEAF * 1.5, diffuse);
  vec3 cloth = mix(body, border, max(inBorder, temple));

  // Metallic thread: dark in shadow, bright where it catches the light.
  vec3 gold = mix(GOLD_DARK, GOLD, diffuse);
  gold = mix(gold, GOLD_LIGHT, clamp(sheen * 0.9 + glint, 0.0, 1.0));
  vec3 color = mix(cloth, gold, goldMask);

  // The silk's own shine, and the fine lines of the weave.
  color += vec3(1.0, 0.55, 0.5) * (sheen * 0.15 + glint * 0.34) * (1.0 - goldMask);
  color *= 0.965 + 0.035 * sin(vUv.y * 1500.0);

  // Shade the valleys of the folds a little.
  color *= 0.6 + 0.4 * smoothstep(-0.4, 0.32, vPos.z);

  // Fade the cloth out at its ends so it melts into the page.
  float alpha = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
  alpha *= smoothstep(1.0, 0.94, vUv.y);
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

const COLUMNS = 180;
const ROWS = 110;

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

// Column-major 4x4 matrix product, a * b.
function multiply(a: number[], b: number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < 4; k++) {
        out[column * 4 + row] += a[k * 4 + row] * b[column * 4 + k];
      }
    }
  }
  return out;
}

// Where the camera sits and how the cloth is turned, for a given canvas shape.
function sceneMatrix(aspect: number, tiltX: number, tiltY: number): number[] {
  const fov = (34 * Math.PI) / 180;
  const f = 1 / Math.tan(fov / 2);
  const near = 0.1;
  const far = 30;
  const projection = [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
  // Narrow screens stand further back so the whole width of cloth stays in view.
  const distance = aspect < 1 ? 5.4 : 4.3;
  const translate = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -distance, 1];
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
  const cy = Math.cos(tiltY), sy = Math.sin(tiltY);
  const cz = Math.cos(-0.16), sz = Math.sin(-0.16);
  const rotateX = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
  const rotateY = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
  const rotateZ = [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  return multiply(projection, multiply(translate, multiply(rotateX, multiply(rotateY, rotateZ))));
}

export default function SilkCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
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

    // The grid of points, and the triangles that join them.
    const uvs = new Float32Array((COLUMNS + 1) * (ROWS + 1) * 2);
    let p = 0;
    for (let row = 0; row <= ROWS; row++) {
      for (let column = 0; column <= COLUMNS; column++) {
        uvs[p++] = column / COLUMNS;
        uvs[p++] = row / ROWS;
      }
    }
    const indices = new Uint16Array(COLUMNS * ROWS * 6);
    let i = 0;
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const a = row * (COLUMNS + 1) + column;
        const b = a + 1;
        const c = a + COLUMNS + 1;
        const d = c + 1;
        indices[i++] = a; indices[i++] = c; indices[i++] = b;
        indices[i++] = b; indices[i++] = c; indices[i++] = d;
      }
    }

    const uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    const uvLocation = gl.getAttribLocation(program, "aUv");
    gl.enableVertexAttribArray(uvLocation);
    gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 0, 0);

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const timeLocation = gl.getUniformLocation(program, "uTime");
    const pointerLocation = gl.getUniformLocation(program, "uPointer");
    const matrixLocation = gl.getUniformLocation(program, "uMatrix");

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0.2, y: 0, targetX: 0.2, targetY: 0 };
    let frame = 0;
    let visible = true;
    let disposed = false;
    const started = performance.now();

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    const draw = () => {
      if (disposed) return;
      resize();
      // Ease towards where the pointer is, so the cloth never jumps.
      pointer.x += (pointer.targetX - pointer.x) * 0.045;
      pointer.y += (pointer.targetY - pointer.y) * 0.045;
      const seconds = reducedMotion ? 4 : (performance.now() - started) / 1000 + 4;
      const aspect = canvas.width / canvas.height;
      const matrix = sceneMatrix(aspect, -0.5 + pointer.y * 0.05, -0.42 + pointer.x * 0.07);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(timeLocation, seconds);
      gl.uniform2f(pointerLocation, pointer.x, pointer.y);
      gl.uniformMatrix4fv(matrixLocation, false, new Float32Array(matrix));
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      if (!reducedMotion && visible && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      pointer.targetX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.targetY = -(((event.clientY - bounds.top) / bounds.height) * 2 - 1);
    };

    // Stop drawing while the cloth is scrolled out of view or the tab is hidden.
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) restart();
    });
    observer.observe(canvas);
    const onVisibility = () => { if (!document.hidden) restart(); };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", restart);
    document.addEventListener("visibilitychange", onVisibility);
    restart();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", restart);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
