/**
 * WeChat mini game export: the recommended export settings for the platform, and a Chinese setup guide
 * (`README.wechat.md`) that goes into the export ZIP next to the Spine data.
 *
 * The guide points to the official Spine runtimes for playback: Skeletal Animation Cloud does not bundle them (see the
 * Spine Runtimes license), so the text tells the reader to check that license themselves.
 */
import type { ExportSettings } from './settings';
import type { ZipEntry } from './zip';

/** Settings that fit WeChat mini games: small devices, a 4 MB main package, fewer textures is better. */
export const WECHAT_PRESET: Partial<ExportSettings> = {
  maxSize: 2048,
  padding: 2,
  pot: true,
  alias: true,
  pretty: false,
};

const GUIDE_FILE = 'README.wechat.md';

/** The Chinese setup guide that goes into the export ZIP. `intro` is an optional first paragraph (used for multi-skeleton exports). */
export function wechatGuide(
  base: string,
  intro = '',
  spineVersion: '4.3' | '4.2' | '3.8' = '4.3',
  format: 'json' | 'binary' = 'json',
): string {
  const dataFile = `${base}.${format === 'binary' ? 'skel' : 'json'}`;
  const loadData =
    format === 'binary'
      ? `// 二进制骨架数据（Uint8Array）\nconst skeletonData = new spine.SkeletonBinary(atlas).readSkeletonData(\n  new Uint8Array(wx.getFileSystemManager().readFileSync('assets/${dataFile}'))\n);`
      : `// JSON 骨架数据\nconst skeletonData = new spine.SkeletonJson(atlas).readSkeletonData(\n  JSON.parse(wx.getFileSystemManager().readFileSync('assets/${dataFile}', 'utf8'))\n);`;
  return `${intro ? `${intro}\n\n` : ''}# 微信小游戏接入说明

这个压缩包/文件夹由 [Skeletal Animation Cloud](https://editor.skeletal.cloud/) 导出，包含 Spine ${spineVersion} 数据（\`${dataFile}\`）、${spineVersion === '3.8' ? 'Spine 3.8 格式纹理图集' : '纹理图集'}（\`${base}.atlas\` + PNG 页）和图片。

## 微信小游戏平台限制

- 主包（含代码和首屏资源）不超过 **4 MB**；小游戏代码包总大小不超过 **20 MB**（可配合分包加载更多资源）。
- 建议把动画资源放进**分包**：首屏只需要主包必需的内容，进入关卡/角色界面时再加载对应分包。
- 单张纹理建议不超过 **2048 × 2048**（低端机兼容性更好），且使用 2 的幂尺寸（导出时已默认开启 pot）。

## 怎么在游戏里播放

用官方 **spine-ts**（请使用与数据版本对应的 Spine ${spineVersion} 运行时）加载本包数据，在微信小游戏的 Canvas 上渲染：

\`\`\`js
// 示例：微信小游戏里用 spine-ts 加载本包
const atlas = new spine.TextureAtlas(
  wx.getFileSystemManager().readFileSync('assets/${base}.atlas', 'utf8'),
  (path) => new spine.Image(wx.createImage().onload ? {} : {})
);
${loadData}
\`\`\`

> **许可提示**：Spine Runtimes 是 Esoteric Software LLC 的软件，受其许可协议约束（esotericsoftware.com/spine-editor-license）。在商业游戏里使用官方运行时前，请自行确认你已满足其许可要求。Skeletal Animation Cloud 与 Esoteric Software LLC 无任何关联。

## 性能建议（针对小游戏）

1. **少而大的图集**：每多一页图集就多一次纹理切换（draw call）。优先合并图片、开启 alias（相同图片只存一份）来减少页数。
2. **按皮肤拆分图集**：多皮肤角色用「每个皮肤一个图集」导出，玩家选了哪套皮肤才下载哪套。
3. **预乘 alpha（pma）**：如果引擎渲染管线支持，开启 pma 可减少边缘黑边；注意微信 Canvas 的混合模式差异，先在真机验证。
4. **控制骨骼与顶点数**：低端机（尤其安卓中低端）对骨骼数、网格顶点数敏感，同一屏角色建议 ≤ 20 根骨骼、网格总顶点控制在合理范围。
5. **序列帧 vs 骨骼**：纯装饰的短动画可考虑导出序列帧，避免运行时的骨骼解算开销。

## 分包参考

\`\`\`json
{
  "subpackages": [{ "root": "assets/hero", "name": "hero" }]
}
\`\`\`

把不常用的角色/动画放进 \`assets/\` 下的分包目录，首屏仅引用主包资源。
`;
}

/** The same guide as a ZIP entry, added after the existing entries (name is made unique if needed). */
export function wechatGuideEntry(
  base: string,
  taken: Iterable<string> = [],
  intro = '',
  spineVersion: '4.3' | '4.2' | '3.8' = '4.3',
  format: 'json' | 'binary' = 'json',
): ZipEntry {
  const used = new Set(Array.from(taken, (n) => n.toLowerCase()));
  let name = GUIDE_FILE;
  for (let n = 2; used.has(name.toLowerCase()); n++) name = GUIDE_FILE.replace(/\.md$/, `-${n}.md`);
  return { name, data: new TextEncoder().encode(wechatGuide(base, intro, spineVersion, format)) };
}

/** Adds the WeChat guide to the entries of an export ZIP (after the other files). */
export function withWechatGuide(
  entries: ZipEntry[],
  base: string,
  intro = '',
  spineVersion: '4.3' | '4.2' | '3.8' = '4.3',
  format: 'json' | 'binary' = 'json',
): ZipEntry[] {
  return [
    ...entries,
    wechatGuideEntry(
      base,
      entries.map((e) => e.name),
      intro,
      spineVersion,
      format,
    ),
  ];
}
