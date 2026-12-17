import { describe, expect, it } from 'vitest';
import { WECHAT_PRESET, wechatGuide, wechatGuideEntry, withWechatGuide } from '@/core/export/wechat';
import type { ZipEntry } from '@/core/export/zip';

describe('wechatGuide', () => {
  it('contains the platform limits, the runtime setup and the license note', () => {
    const text = wechatGuide('hero');
    expect(text).toContain('微信小游戏');
    expect(text).toContain('hero.json');
    expect(text).toContain('4 MB');
    expect(text).toContain('20 MB');
    expect(text).toContain('spine-ts');
    expect(text).toContain('Esoteric Software LLC');
    expect(text).toContain('Skeletal Animation Cloud 与 Esoteric Software LLC 无任何关联');
  });

  it('prepends the intro paragraph when given', () => {
    const text = wechatGuide('hero', '三个骨架。');
    expect(text.startsWith('三个骨架。\n\n# 微信小游戏接入说明')).toBe(true);
  });

  it('names the Spine data version and the matching runtime in the guide', () => {
    const text38 = wechatGuide('hero', '', '3.8');
    expect(text38).toContain('Spine 3.8 数据');
    expect(text38).toContain('Spine 3.8 格式纹理图集');
    expect(text38).toContain('Spine 3.8 运行时');
    expect(text38).not.toContain('4.3');
    const text43 = wechatGuide('hero');
    expect(text43).toContain('Spine 4.3 数据');
    expect(text43).toContain('Spine 4.3 运行时');
  });

  it('names the binary .skel file and SkeletonBinary loader when the export is binary', () => {
    const text = wechatGuide('hero', '', '3.8', 'binary');
    expect(text).toContain('Spine 3.8 数据（`hero.skel`）');
    expect(text).toContain('new spine.SkeletonBinary(atlas)');
    expect(text).toContain("readFileSync('assets/hero.skel')");
    expect(text).not.toContain('hero.json');
    expect(text).not.toContain('SkeletonJson');
    expect(wechatGuide('hero')).toContain('Spine 4.3 数据（`hero.json`）');
  });

  it('uses a unique file name when the name is taken', () => {
    const e1 = wechatGuideEntry('hero');
    expect(e1.name).toBe('README.wechat.md');
    const e2 = wechatGuideEntry('hero', ['README.txt', 'README.wechat.md']);
    expect(e2.name).toBe('README.wechat-2.md');
  });
});

describe('withWechatGuide', () => {
  it('appends the guide after the existing entries', () => {
    const entries: ZipEntry[] = [{ name: 'a.json', data: new Uint8Array([1]) }];
    const out = withWechatGuide(entries, 'hero');
    expect(out).toHaveLength(2);
    expect(out[0]).toBe(entries[0]);
    expect(out[1].name).toBe('README.wechat.md');
  });
});

describe('WECHAT_PRESET', () => {
  it('fits the WeChat mini game platform', () => {
    expect(WECHAT_PRESET).toEqual({ maxSize: 2048, padding: 2, pot: true, alias: true, pretty: false });
  });
});
