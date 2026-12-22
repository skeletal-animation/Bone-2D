/** `?cloud=1` marks the editor embedded in (or opened for) the cloud product, where the vendor-player preview page is not offered. */
import { describe, expect, it } from 'vitest';
import { isCloudMode } from '../src/editor/cloud';

describe('cloud mode', () => {
  it('detects the cloud query parameter', () => {
    expect(isCloudMode('')).toBe(false);
    expect(isCloudMode('?demo=walk')).toBe(false);
    expect(isCloudMode('?cloud=0')).toBe(true);
    expect(isCloudMode('?lang=zh&cloud=1')).toBe(true);
  });
});
