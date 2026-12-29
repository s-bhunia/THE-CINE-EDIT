import { useEffect, useRef, type RefObject } from 'react';
import { RIBBON_FRAGMENT, RIBBON_VERTEX } from '@/components/gl/ribbonShader';
import { buildProgramInBackground, nextFrame, themeColour } from '@/lib/gl';
import { buildRibbon, type RibbonShape } from './ribbonMesh';

/** Written at exactly the cell size by scripts/build-light-media.mjs. */
const FRAMES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/assets/ribbon/${n}.avif`);
const CELL_WIDTH = 960;
const CELL_HEIGHT = 540;
const MIP_LEVELS = 10;
const FRAMES_PER_SECOND = 0.26;
const MAX_PIXEL_RATIO = 2;
/** A run of late frames first halves the drawing, then hands over to the flat strip. */
const SLOW_FRAME_S = 0.045;
const SLOW_FRAMES_ALLOWED = 12;
const LEAN = 0.09;
/** Pinned, the scene waits behind the curtain above until it reaches the top. */
const UNCOVERED = '0px 0px -99% 0px';

/** Decoded off the main thread, so nothing on screen stutters. */
const loadFrame = (src: string) =>
  fetch(src)
    .then((response) => response.blob())
    .then((blob) => createImageBitmap(blob))
    .catch(() => null);

/** Draws until the returned function is called. */
function play(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  canvas: HTMLCanvasElement,
  root: HTMLElement,
  onUnavailable: () => void,
) {
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = { run: at('uRun'), time: at('uTime'), lean: at('uLean') };
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform1f(at('uCount'), FRAMES.length);
  gl.uniform3fv(at('uInk'), themeColour('--color-ink'));

  const texture = gl.createTexture();
  const target = gl.TEXTURE_2D_ARRAY;
  gl.bindTexture(target, texture);
  gl.texStorage3D(target, MIP_LEVELS, gl.RGBA8, CELL_WIDTH, CELL_HEIGHT, FRAMES.length);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharper) gl.texParameteri(target, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  let gone = false;
  // One picture every few frames: this runs while the panel in front is still moving.
  const fill = async () => {
    for (const [index, loading] of FRAMES.map(loadFrame).entries()) {
      const picture = await loading;
      for (let pause = 0; pause < 3; pause += 1) await nextFrame();
      if (gone) return;
      if (!picture) continue;
      gl.texSubImage3D(
        target,
        0,
        0,
        0,
        index,
        CELL_WIDTH,
        CELL_HEIGHT,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        picture,
      );
      picture.close();
    }
    gl.generateMipmap(target);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  void fill();

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let offset = 0;
  for (const [name, size] of [
    ['aPosition', 3],
    ['aNormal', 3],
    ['aFilm', 2],
  ] as const) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
    offset += size * 4;
  }

  let shape: RibbonShape;
  let ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const fit = () => {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    shape = buildRibbon(aspect);
    gl.bufferData(gl.ARRAY_BUFFER, shape.vertices, gl.STATIC_DRAW);
    gl.uniform1f(at('uAspect'), aspect);
    gl.uniform1f(at('uFrameLength'), shape.frameLength);
  };

  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    lean.toX = (event.clientX / window.innerWidth - 0.5) * -LEAN;
    lean.toY = (event.clientY / window.innerHeight - 0.5) * LEAN;
  };

  let run = 0;
  let last = 0;
  let frame = 0;
  let slowFrames = 0;
  const draw = (now: number) => {
    const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
    slowFrames = Math.max(0, slowFrames + (delta > SLOW_FRAME_S ? 1 : -0.2));
    if (slowFrames > SLOW_FRAMES_ALLOWED) {
      if (ratio <= 1) return onUnavailable();
      ratio = Math.max(1, ratio / 2);
      slowFrames = 0;
      fit();
    }
    last = now;
    run += delta * FRAMES_PER_SECOND;
    lean.x += (lean.toX - lean.x) * 0.06;
    lean.y += (lean.toY - lean.y) * 0.06;
    gl.uniform1f(uniforms.run, run % FRAMES.length);
    gl.uniform1f(uniforms.time, now / 1000);
    gl.uniform2f(uniforms.lean, lean.x, lean.y);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, shape.count);
    const turned = ((run * shape.frameLength) / shape.reelRadius) * (180 / Math.PI);
    root.style.setProperty('--turn', `${(turned % 360).toFixed(2)}deg`);
    frame = requestAnimationFrame(draw);
  };

  const resized = new ResizeObserver(fit);
  resized.observe(canvas);
  const unpinned = window.matchMedia('(max-height: 560px)').matches;
  const seen = new IntersectionObserver(
    ([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(draw);
    },
    { rootMargin: unpinned ? '0px' : UNCOVERED },
  );
  seen.observe(canvas);
  window.addEventListener('pointermove', follow, { passive: true });
  canvas.addEventListener('webglcontextlost', onUnavailable);

  return () => {
    gone = true;
    cancelAnimationFrame(frame);
    resized.disconnect();
    seen.disconnect();
    window.removeEventListener('pointermove', follow);
    canvas.removeEventListener('webglcontextlost', onUnavailable);
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
}

interface FilmRibbonProps {
  /** Receives --turn, so the reel pays the film out at the speed it leaves. */
  rootRef: RefObject<HTMLDivElement | null>;
  onUnavailable: () => void;
}

export function FilmRibbon({ rootRef, onUnavailable }: FilmRibbonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) {
      onUnavailable();
      return;
    }
    let left = false;
    let stop: (() => void) | undefined;
    void buildProgramInBackground(gl, RIBBON_VERTEX, RIBBON_FRAGMENT).then((program) => {
      if (left) return;
      if (program) stop = play(gl, program, canvas, root, onUnavailable);
      else onUnavailable();
    });
    return () => {
      left = true;
      stop?.();
    };
  }, [rootRef, onUnavailable]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    />
  );
}
