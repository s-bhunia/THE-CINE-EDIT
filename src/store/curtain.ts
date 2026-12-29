export type CurtainPhase = 'closed' | 'opening' | 'open' | 'closing';

interface CurtainState {
  phase: CurtainPhase;
  /** How long the current move takes. */
  ms: number;
}

const PREMIERE_MS = 2200;
const SCENE_OPEN_MS = 1250;
const SCENE_CLOSE_MS = 620;

let state: CurtainState = { phase: 'closed', ms: 0 };
let move = 0;
const listeners = new Set<() => void>();

const set = (next: CurtainState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

/** Settles on a timer rather than on the drawing, so a page never waits on the GPU. */
function run(via: CurtainPhase, to: CurtainPhase, ms: number) {
  const id = ++move;
  set({ phase: via, ms });
  return new Promise<void>((resolve) =>
    setTimeout(() => {
      if (id === move) set({ phase: to, ms: 0 });
      resolve();
    }, ms),
  );
}

export const curtain = {
  premiere: () => run('opening', 'open', PREMIERE_MS),
  open: () => run('opening', 'open', SCENE_OPEN_MS),
  close: () => run('closing', 'closed', SCENE_CLOSE_MS),
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
};
