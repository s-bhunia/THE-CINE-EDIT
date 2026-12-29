import { describe, expect, it } from 'vitest';
import { buildRibbon } from './ribbonMesh';

describe('buildRibbon', () => {
  it.each([0.46, 0.7, 1.33, 1.78, 2.37])(
    'turns more than one whole picture square to the viewer at aspect %s',
    (aspect) => {
      const { vertices, count, frameLength, gate } = buildRibbon(aspect);
      const held = Array.from({ length: count }, (_, i) =>
        vertices.subarray(i * 8, i * 8 + 8),
      ).filter(([, , , , , , along]) => {
        return Math.abs(along! - gate) < frameLength * 0.6;
      });
      expect(held.length).toBeGreaterThan(20);
      const depth = held[0]![2]!;
      for (const [, , z, , , normalZ] of held) {
        expect(z).toBeCloseTo(depth, 2);
        expect(normalZ).toBeGreaterThan(0.999);
      }
    },
  );
});
