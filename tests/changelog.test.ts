/** The update notes are complete in both languages: every release has the same lines and Chinese text in `zh`. */
import { describe, expect, it } from 'vitest';
import { CHANGELOG } from '../src/editor/changelog';

const hasChinese = (s: string) => /[\u4e00-\u9fff]/.test(s);

describe('changelog', () => {
  it('has a Chinese entry with the same number of lines as the English one for every release', () => {
    for (const release of CHANGELOG) {
      expect(release.zh, `v${release.version} has no Chinese lines`).toBeTruthy();
      expect(release.zh!.length, `v${release.version} line count`).toBe(release.en.length);
      for (const line of release.zh!) {
        expect(line.trim(), `v${release.version} has an empty Chinese line`).not.toBe('');
        expect(hasChinese(line), `v${release.version}: ${line}`).toBe(true);
      }
    }
  });
});
