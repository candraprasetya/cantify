// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { Innertube } from 'youtubei.js/web';
import { resolvePlayer, UnplayableError } from './resolver';

vi.mock('./botguard', () => ({
  botguard: {
    mint: vi.fn(async () => 'mock-po-token'),
  },
}));

describe('resolvePlayer age-gate handling', () => {
  it('marks age-gated refusals internally without exposing YouTube login or age-restriction messages', async () => {
    const fakeYt = {
      session: {
        context: { client: { visitorData: 'mock' } },
        player: { signature_timestamp: 20000 },
      },
      actions: {
        execute: vi.fn(async () => ({
          data: {
            playabilityStatus: {
              status: 'LOGIN_REQUIRED',
              reason: 'Sign in to confirm your age. This video may be inappropriate for some users.',
            },
          },
        })),
      },
    } as unknown as Innertube;

    await expect(resolvePlayer(fakeYt, 'ageGatedVid1')).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(UnplayableError);
      const unplayable = err as UnplayableError;
      expect(unplayable.ageGated).toBe(true);
      expect(unplayable.message.toLowerCase()).not.toContain('sign in');
      expect(unplayable.message.toLowerCase()).not.toContain('age-restricted');
      expect(unplayable.message.toLowerCase()).not.toContain('confirm your age');
      return true;
    });
  });
});
