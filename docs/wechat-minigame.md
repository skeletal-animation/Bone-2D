# 微信小游戏 + Skeletal Animation Cloud / Spine 动画接入指南

用 Skeletal Animation Cloud 做好的骨骼动画，怎么放进微信小游戏？本文覆盖导出设置、运行时加载、包体积与性能。

## 1. 导出

在 Skeletal Animation Cloud 的导出窗口勾选 **微信小游戏（WeChat mini game）**，会：

- 套用适合小游戏的图集设置：单页 ≤ 2048 px、2 的幂（pot）、相同图片合并（alias）、内边距 2 px
- 在 ZIP 里附一份中文 `README.wechat.md`（平台限制 + 接入说明）

命令行等价用法：

```bash
npm run cli -- export project.bone2d out/ --atlas --wechat
```

## 2. 平台限制（微信官方口径，随时可能调整，以官方文档为准）

- 小游戏**主包**（代码 + 首屏资源）≤ **4 MB**
- 小游戏代码包**总大小** ≤ **20 MB**；用**分包**可以加载更多
- 纹理建议 ≤ 2048 × 2048 且为 2 的幂，低端安卓兼容性更好

## 3. 运行时加载

用官方 spine-ts（或引擎对应的 Spine 运行时）在 Canvas 上加载：

```js
const atlasText = fs.readFileSync('assets/hero.atlas', 'utf8');
const atlas = new spine.TextureAtlas(atlasText, (path) => {
  // 把 assets/hero.png 加载成 spine.Image
});
const json = JSON.parse(fs.readFileSync('assets/hero.json', 'utf8'));
const skeletonData = new spine.SkeletonJson(atlas).readSkeletonData(json);
const state = new spine.AnimationState(new spine.AnimationStateData(skeletonData));
// 每帧: state.update(dt); state.apply(skeleton); skeleton.updateWorldTransform(); renderer.draw(skeleton);
```

> **许可提示**：Spine Runtimes 是 Esoteric Software LLC 的软件，受其许可协议约束。商用游戏使用官方运行时前，请自行确认满足许可要求。Skeletal Animation Cloud 与 Esoteric Software LLC 无任何关联。

## 4. 性能与包体积（Cocos 论坛高频痛点）

1. **图集页数决定 draw call**：每多一页图集就多一次纹理切换。合并图片、开启 alias、把同屏角色打进同一页图集。
2. **多皮肤按需加载**：用「每个皮肤一个图集」（atlasPerSkin）导出，玩家选了哪套皮肤才下载哪套。
3. **首包瘦身**：把非首屏角色/动画放**分包**（`subpackages`），进场景再 `wx.loadSubpackage`。
4. **预乘 alpha（pma）**：渲染管线支持就开启，可减少边缘黑边；注意真机上验证混合模式。
5. **骨骼/顶点数**：低端机上同屏角色建议控制骨骼数（约 ≤ 20 根/角色），网格顶点数同样敏感。
6. **序列帧 vs 骨骼**：纯装饰短动画可导出序列帧，省去运行时解算。

## 5. 微信小游戏里的常见坑

- `RuntimeError: function signature mismatch`（Cocos 3.8.7 报过）：多为引擎版本与 Spine 数据/插件版本不匹配，先对齐版本再排查。
- 图集切换卡顿：优先排查是否每个角色用了独立小图集（多纹理合批失效）。
- 图片透明边缘发黑：检查 pma 设置与 Canvas 的混合模式。

## 6. 相关链接

- Skeletal Animation Cloud 在线编辑器：<https://editor.skeletal.cloud/>
- Spine 官方运行时：<https://github.com/esotericsoftware/spine-runtimes>
- 微信小游戏官方文档（包大小/分包）：<https://developers.weixin.qq.com/minigame/dev/guide/>
