import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CURTAIN_FRAGMENT, CURTAIN_VERTEX } from '@/components/gl/curtainShader';
import { usePrefersReducedMotion } from '@/components/ui/usePrefersReducedMotion';
import { buildProgram, themeColour } from '@/lib/gl';
import { curtain } from '@/store/curtain';

const HOUSE_LIGHTS_MS = 900;
const MAX_PIXEL_RATIO = 1.25;
/** Velvet has no hard detail, so a phone can draw it at its own CSS resolution. */
const TOUCH_PIXEL_RATIO = 1;
const MIN_PIXEL_RATIO = 0.45;
/** A GPU that keeps missing frames is given fewer pixels until it stops, and
 * then excused from the curtain altogether. */
const SLOW_FRAME_MS = 26;
const SLOW_FRAMES_ALLOWED = 3;

export function StageCurtain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { phase, ms } = useSyncExternalStore(curtain.subscribe, curtain.getSnapshot);
  const reducedMotion = usePrefersReducedMotion();
  const [flat, setFlat] = useState(false);
  const plain = flat || reducedMotion;
  const hung = phase !== 'open';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || plain || !hung) return;
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      // Better a plain fade than a curtain drawn in slow motion by the processor.
      failIfMajorPerformanceCaveat: true,
    });
    const program = gl && buildProgram(gl, CURTAIN_VERTEX, CURTAIN_FRAGMENT);
    if (!gl || !program) {
      setFlat(true);
      return;
    }

    const at = (name: string) => gl.getUniformLocation(program, name);
    const open = at('uOpen');
    const time = at('uTime');
    const light = at('uLight');
    let ratio = Math.min(
      window.devicePixelRatio,
      window.matchMedia('(pointer: coarse)').matches
        ? TOUCH_PIXEL_RATIO
        : MAX_PIXEL_RATIO,
    );
    gl.useProgram(program);
    gl.uniform3fv(at('uCloth'), themeColour('--color-velvet'));
    gl.uniform3fv(at('uGold'), themeColour('--color-safelight'));

    const fit = () => {
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at('uResolution'), canvas.width, canvas.height);
    };
    fit();
    window.addEventListener('resize', fit);

    const lose = () => setFlat(true);
    canvas.addEventListener('webglcontextlost', lose);

    const hungAt = performance.now();
    let from = curtain.getSnapshot().phase === 'closing' ? 1 : 0;
    let moveAt = hungAt;
    let last = curtain.getSnapshot();
    const lit = last.phase === 'closing';

    let drawnAt = 0;
    let slowFrames = 0;
    let frame = requestAnimationFrame(function draw(now) {
      if (drawnAt && now - drawnAt > SLOW_FRAME_MS) slowFrames += 1;
      drawnAt = now;
      if (slowFrames > SLOW_FRAMES_ALLOWED) {
        if (ratio <= MIN_PIXEL_RATIO) return setFlat(true);
        ratio = Math.max(MIN_PIXEL_RATIO, ratio * 0.65);
        slowFrames = 0;
        fit();
      }
      const state = curtain.getSnapshot();
      if (state !== last) {
        last = state;
        moveAt = now;
        from = state.phase === 'closing' ? 1 : 0;
      }
      const done = state.ms ? Math.min(1, Math.max(0, now - moveAt) / state.ms) : 0;
      const amount =
        state.phase === 'opening' ? done : state.phase === 'closing' ? from - done : 0;
      gl.uniform1f(open, amount);
      gl.uniform1f(time, now / 1000);
      gl.uniform1f(
        light,
        lit ? 1 : Math.min(1, Math.max(0, now - hungAt) / HOUSE_LIGHTS_MS),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(draw);
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fit);
      canvas.removeEventListener('webglcontextlost', lose);
      gl.deleteProgram(program);
    };
  }, [plain, hung]);

  if (!hung) return null;

  return plain ? (
    <div
      aria-hidden="true"
      data-curtain
      className="pointer-events-none fixed inset-0 z-[290] bg-ink transition-opacity"
      style={{
        opacity: phase === 'opening' ? 0 : 1,
        animation: phase === 'closing' ? `portrait-fade-in ${ms}ms ease-out` : undefined,
        transitionDuration: `${reducedMotion ? 220 : ms}ms`,
      }}
    />
  ) : (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-curtain
      className="pointer-events-none fixed inset-0 z-[290] h-full w-full"
    />
  );
}
