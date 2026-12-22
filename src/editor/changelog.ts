/**
 * What changed, newest first. The Updates window shows it, and the dot on its button lights up when the newest entry has not been opened yet.
 * The lines of every language are here (the language runtime translates the interface, not data), so a new entry is one object.
 * Every entry carries both languages.
 */
export interface Release {
  /** Shown as the title; also what the "seen" mark remembers. */
  version: string;
  date: string;
  en: string[];
  zh?: string[];
}

export const CHANGELOG: Release[] = [
  {
    version: '1.8.1',
    date: '2026-12-21',
    en: [
      'A second built-in demo rig, the cartoon character pack: a cartoon character with walk, run, jump and idle animations. Load it from the Welcome window, the File menu or a link (?demo=stick-walk).',
    ],
    zh: [
      '新增第二个内置示例骨架——卡通小人动作包：带有走路、奔跑、跳跃和待机动画的卡通小人。可在欢迎窗口、文件菜单或通过链接（?demo=stick-walk）载入。',
    ],
  },
  {
    version: '1.8',
    date: '2026-12-18',
    en: [
      'Import of Spine 3.8 JSON and binary files, including files exported by Spine 3.8.75: constraints, colours, deform keys and curves are converted to the 4.3 structure. 3.8.75 files carry a note about their known export defects (fixed in 3.8.76).',
      'Spine 4.0, 4.1 and 4.2 binary (.skel) files are imported like their JSON: constraints, skins, every attachment kind, sequences, physics constraints and timelines are converted to the 4.3 structure.',
      'Export for older engines: Spine 3.8 as JSON or binary `.skel`, plus the 3.8 atlas format (Export → Spine version → 3.8, or `--version 3.8` on the command line). Physics, sliders, sequences, draw order folders, inherit timelines and per-channel curves are not part of 3.8; what had to be left out or approximated is listed in the export window and on the command line.',
      'Export for Spine 4.2 engines (such as Cocos2d-HTML5) as JSON or binary `.skel` (Export → Spine version → 4.2, or `--version 4.2` on the command line): physics constraints, sequences and inherit timelines are kept, while sliders, draw order folders, inverse clipping and transform-constraint mappings that 4.2 cannot express are left out or approximated with a note. A Spine 3.8 project can be imported and exported as 4.2.',
    ],
    zh: [
      '支持导入 Spine 3.8（含 3.8.75）的 JSON 和二进制文件：约束、颜色、网格变形关键帧与曲线都会转换为 4.3 结构；3.8.75 文件会提示其已知导出缺陷（3.8.76 已修复）。',
      '支持导入 Spine 4.0、4.1、4.2 的二进制（.skel）文件，导入效果与对应版本的 JSON 相同：约束、皮肤、各类附件、序列帧、物理约束及时间轴都会转换为 4.3 结构。',
      '支持导出面向较旧引擎的 Spine 3.8 JSON 或二进制 `.skel`，以及 3.8 格式图集（导出 → Spine 版本 → 3.8，或在命令行使用 `--version 3.8`）。物理、滑块、序列帧、绘制顺序文件夹、继承时间轴和逐通道曲线不属于 Spine 3.8；被省略或近似的部分会在导出窗口和命令行中列出。',
      '支持导出面向 Spine 4.2 引擎（如 Cocos2d-HTML5）的 JSON 或二进制 `.skel`（导出 → Spine 版本 → 4.2，或在命令行使用 `--version 4.2`）：保留物理约束、序列帧和继承时间轴；滑块、绘制顺序文件夹、反向剪裁和 4.2 无法表达的变换约束映射会省略或近似处理并给出提示。Spine 3.8 项目也可以导入后直接导出为 4.2。',
    ],
  },
  {
    version: '1.7.3',
    date: '2026-12-20',
    en: [
      'Atlas import and unpacking support 180-degree rotation. Pick a Spine skeleton alongside the atlas and page images to cut along mesh UV triangles and remove neighboring packed shapes; image dimensions and trim offsets stay intact.',
      'Importing weighted Spine meshes and paths preserves zero-weight influences and their deform keyframes; opening a skeleton no longer drops valid deformation timelines.',
    ],
    zh: [
      '图集导入和拆分支持 180 度旋转。将 Spine 骨骼与图集及页面图片一起选择，即可按网格的 UV 三角形裁切并移除相邻图块；原始尺寸和裁剪偏移保持不变。',
      '导入 Spine 的加权网格和路径时会保留零权重的骨骼影响及其变形关键帧，打开骨骼文件不再删除有效的变形时间轴。',
    ],
  },
  {
    version: '1.7.2',
    date: '2026-12-19',
    en: [
      'Events (the signals a game catches on a frame, like the events of Spine) are easier to find: the Events section with its plus button is in the tree even in an empty project, and Ctrl+K has New event and Fire the event: name (type "frame event" or "event"). The diamond next to an event in the tree puts it on the timeline at the playhead.',
    ],
    zh: [
      '事件（游戏在某一帧捕获的信号，类似 Spine 的 events）更容易找到：即使是空项目，树中也有带加号按钮的“事件”栏；Ctrl+K 里新增“新建事件”和“触发事件：名称”（可输入 frame event 或 event）。树中事件旁的菱形按钮会把它放到时间轴的播放头处。',
    ],
  },
  {
    version: '1.7.1',
    date: '2026-12-16',
    en: [
      'The demo character is now the cartoon adventurer template, with its editable image parts and idle / walk animations. Its artwork is CC0.',
      'The demo now has weighted limb meshes with elbow and knee bones, animated in its idle and walk cycles.',
    ],
    zh: [
      '示例角色已替换为卡通冒险小人模板，包含可编辑的图片部件以及待机、走路动画；素材采用 CC0 许可。',
      '示例角色的四肢现已使用加权网格和肘、膝骨骼，待机及走路动画中可以弯曲。',
    ],
  },
  {
    version: '1.7',
    date: '2026-11-27',
    en: [
      'The editor stays inside the window: opening many side windows, or a tall timeline on a low screen, no longer made the page longer than the screen. A column that cannot hold its panels now scrolls by itself.',
      'Panels are yours to arrange: drag the lower edge of a panel to make it taller or shorter, fold it to its title bar with the arrow, drag it by its name up, down or into the other column. Windows → Reset panel places and sizes brings everything back.',
      'The column of names in the timeline can be made wider or narrower, the columns can be dragged wider, and a taller Preview shows a bigger character. A double click on a divider returns the usual size.',
      'On a narrow screen the buttons of the timeline go onto a second line instead of being cut off, the viewport keeps room for its tools, and a column with only the Comments window open shows up.',
    ],
    zh: [
      '编辑器不再超出窗口：打开多个侧边窗口，或在较矮的屏幕上把时间轴调高时，页面不会再比屏幕长。放不下面板的栏会自行滚动。',
      '面板可以自由安排：拖动面板下边缘调整高度，点箭头收起为标题栏，按住名称把它拖到上方、下方或另一栏。“窗口 → 恢复面板的位置和大小”可还原一切。',
      '时间轴的名称列可以加宽或收窄，左右两栏可以拖得更宽，预览面板越高角色显示越大。双击分隔条恢复默认大小。',
      '在较窄的屏幕上，时间轴按钮会换到第二行而不是被裁掉，视口为工具保留空间，只打开“评论”窗口时侧栏也能正常显示。',
    ],
  },
  {
    version: '1.6',
    date: '2026-11-27',
    en: [
      'Spine export opens in the Spine editor (Import Data): before, the editor refused a character with several skins or with weighted meshes.',
      'Skins as in Spine (a switch of the export window, on by default): what another skin replaces moves from the default skin into a skin named base, so the editor shows it. A game then has to set that skin. Switch it off to keep the old layout for a game.',
      'The export ZIP holds the pictures one by one in an images folder: after Import Data, point the Images node at it.',
    ],
    zh: [
      'Spine 导出文件现在可以在 Spine 编辑器中打开（Import Data）：此前编辑器不接受带多个皮肤或带权重网格的角色。',
      '按 Spine 方式处理皮肤（导出窗口中的开关，默认开启）：被其他皮肤替换的内容从默认皮肤移到名为 base 的皮肤，这样编辑器才能显示。游戏随后需要启用该皮肤。如需为游戏保留原有结构，请关闭开关。',
      '导出的 ZIP 在 images 文件夹中逐个保存图片：导入后请将 Images 节点指向该文件夹。',
    ],
  },
  {
    version: '1.5',
    date: '2026-11-27',
    en: [
      'The English lines that were left in the Chinese interface are translated: pop-up messages, import errors and the notes of an import, hints under the pointer and a few short labels.',
    ],
    zh: ['翻译了俄语和中文界面中残留的英文：弹出消息、导入错误和导入说明、悬停提示以及几个简短标签。'],
  },
  {
    version: '1.4',
    date: '2026-11-27',
    en: [
      'Texts that stuck out of their place or were cut off are fixed, in all three languages: the Export window, the lesson card, the lists of the timeline and of the inspector, the menus (their entries broke into several lines), the panels and the floating windows.',
      'In a low window the tools stand in several columns, so that none of them is off the screen, and the trail of the selection no longer hides under them.',
    ],
    zh: [
      '修复了三种语言界面中超出位置或被截断的文字：导出窗口、课程卡片、时间轴和属性面板中的下拉列表、菜单（菜单项曾折成多行）、各面板和浮动窗口。',
      '窗口较矮时，工具会按多列排列，不会有工具超出屏幕，选择路径也不再被工具栏挡住。',
    ],
  },
  {
    version: '1.3',
    date: '2026-11-27',
    en: [
      'DragonBones projects open here: File → Import Spine or DragonBones data, then pick the *_ske.json, the *_tex.json and its picture together.',
      'Bones, slots, skins, meshes with weights, IK, events and the animations (moves, pictures, colours, draw order, deforms) come over. Checked against the official DragonBones runtime on its 50 sample characters.',
      'What cannot carry over is listed in a window: armatures shown inside a slot, surfaces, timelines of the 5.6 format, path constraints; a few ways of ignoring a parent bone come out slightly different. Binary .dbbin files are not read.',
    ],
    zh: [
      'DragonBones 项目可以在这里打开：“文件”→“导入 Spine 或 DragonBones 数据”，然后同时选择 *_ske.json、*_tex.json 及其图片。',
      '骨骼、插槽、皮肤、带权重的网格、IK、事件和动画（移动、图片、颜色、绘制顺序、变形）都会导入。已用官方 DragonBones 运行库在其 50 个示例角色上核对。',
      '无法转换的内容会在窗口中列出：插槽内嵌套的骨架、曲面（surface）、5.6 格式的时间轴、路径约束；少数不继承父骨骼的方式效果略有不同。不读取二进制 .dbbin 文件。',
    ],
  },
  {
    version: '1.2',
    date: '2026-11-27',
    en: [
      'PSD and ORA import takes hidden states with it: a hidden layer such as "mouth open", a closed eye or a fist becomes another picture in the slot of the visible one, ready to switch and key.',
      'They are recognised by name ("mouth" and "mouth open", or "open" and "closed" in a group "mouth") and by lying where the visible layer does. Other hidden layers are left out as before.',
      '"Update from PSD / ORA" repaints those pictures too.',
    ],
    zh: [
      'PSD 和 ORA 导入会带上隐藏状态：隐藏的“嘴张开”、闭眼或拳头图层，会成为可见图层插槽中的另一张图片，可直接切换和打关键帧。',
      '按名称识别（“嘴”和“嘴张开”，或“嘴”组中的“开”和“闭”），并要求与可见图层位置重叠。其他隐藏图层仍像以前一样忽略。',
      '“从 PSD / ORA 更新”也会更新这些图片。',
    ],
  },
  {
    version: '1.1',
    date: '2026-11-26',
    en: [
      'Auto-rig bends the body: the torso picture becomes a mesh on the hips and the chest, so its lower edge stays closer to the hips while the chest and shoulders turn as one.',
      'Auto-rig gives every piece of the face (eyes, mouth, hair, ears, hat) its own bone on the head; hair hangs from its top, ears and hats stand on their bottom. It can be switched off.',
      'Auto-rig puts a detail with an unknown name (a badge, a glint) on the part it is painted over, not just on the nearest bone.',
    ],
    zh: [
      '自动绑定可弯曲身体：躯干图片变为绑定在髋部和胸部的网格，下缘更贴近髋部，胸部和肩部整体转动。',
      '自动绑定为每个面部部件（眼睛、嘴、头发、耳朵、帽子）在头部创建单独的骨骼；头发从顶部垂挂，耳朵和帽子立于底部。可以关闭。',
      '自动绑定把名称无法识别的细节（徽章、高光）固定到它所覆盖的部件上，而不只是最近的骨骼。',
    ],
  },
  {
    version: '1.0',
    date: '2026-11-26',
    en: [
      'Web game export (Export → Web game): a ZIP with a free player in one JavaScript file, your character and an example page. No engine licence needed.',
      'In your game: play animations by name with a smooth mix and a queue, get their events, change skins and pictures in slots, read bone places and hold an IK target where you want it.',
      'The player poses and draws with the same code as the editor.',
    ],
    zh: [
      '网页游戏导出（“导出”→“网页游戏”）：一个 ZIP，包含单个 JavaScript 文件的免费播放器、你的角色和示例页面。无需引擎许可证。',
      '在游戏中：按名称播放动画（支持平滑过渡和队列）、接收事件、切换皮肤和插槽图片、读取骨骼位置，并把 IK 目标固定在指定处。',
      '播放器使用与编辑器相同的代码计算姿势和绘制。',
    ],
  },
  {
    version: '0.99',
    date: '2026-11-26',
    en: [
      'Sprite sheet export (Export → Animation): the frames of one or of all animations, trimmed and packed onto a picture, with a JSON file in the TexturePacker "hash" form. For games that play frames.',
      "Every frame of every animation has the same size and carries the place of the skeleton's origin (pivot), so switching animations does not make the character jump. Frames that look the same are stored once.",
      'Fixed: rendering an animation with physics a second time gave different frames than the first time.',
      'Fixed: Render pressed right after a setting was changed could use the old settings.',
    ],
    zh: [
      '精灵表导出（“导出”→“动画”）：一个或全部动画的帧经裁剪后打包到图片上，附带 TexturePacker “hash” 格式的 JSON，用于逐帧播放的游戏。',
      '所有动画的每一帧尺寸相同，并带有骨架原点位置（pivot），切换动画时角色不会跳动。相同的帧只保存一次。',
      '修复：带物理效果的动画第二次渲染时，帧与第一次不一致。',
      '修复：修改设置后立即点击渲染，可能仍使用旧设置。',
    ],
  },
  {
    version: '0.98',
    date: '2026-11-26',
    en: [
      'Auto-rig: a character painted in layers gets its skeleton. Bones, pictures put on them, meshes with weights for limbs painted in one piece, and IK for the legs come from the layer names (English and Chinese) and the shapes of the pictures.',
      'The dialog opens by itself when such a PSD or ORA file arrives in an empty project (also in the command palette and the Images menu). It shows the skeleton before building it, every guess can be corrected, and one Undo takes it all back.',
      'A mesh made by the auto-rig has rows of vertices at the elbow or knee, so it folds much less when bent.',
      'Fixed: moving a slot to a turned or scaled bone turned or resized its picture.',
    ],
    zh: [
      '自动绑定：分层绘制的角色可以直接生成骨架。根据图层名称（英文、俄文、中文）和图片形状创建骨骼、放置图片，为整块绘制的四肢生成带权重的网格，并为腿部添加 IK。',
      '当这类 PSD 或 ORA 文件导入空项目时，对话框会自动打开（命令面板和图片菜单中也可打开）。生成前可预览骨架，每个判断都能修改，撤销一次即可全部移除。',
      '自动绑定生成的网格在肘部或膝部有多排顶点，弯曲时折叠翻面明显减少。',
      '修复：将插槽移到旋转或缩放过的骨骼上时，图片会跟着旋转或改变大小。',
    ],
  },
  {
    version: '0.97',
    date: '2026-11-26',
    en: [
      'Re-trace works on a bound mesh: the weights and any reshaping carry over to the new vertices, so there is no need to unbind and paint again. Vertices you select stay exactly where they are.',
      'Mesh section: set how many vertices the mesh has, the padding and the alpha threshold, and see the result at once. A mesh with deform keys waits for the Re-trace button, because a new trace removes them.',
      'Fixed: Trace mesh could leave a vertex of the outline outside every triangle, so it moved nothing.',
    ],
    zh: [
      '“重新描边”现在可用于已绑定的网格：权重和形状调整会转到新顶点上，无需解绑后重新绘制。选中的顶点位置完全保持不变。',
      '网格部分：可设置顶点数、外扩距离和透明度阈值，结果立即可见。带变形关键帧的网格需按按钮应用，因为重新描边会删除这些关键帧。',
      '修复：“描边生成网格”可能让轮廓上的某个顶点不属于任何三角形，导致它不起作用。',
    ],
  },
  {
    version: '0.96',
    date: '2026-11-26',
    en: [
      'Test pose in the Weights tool: drag a bone and the mesh bends, then paint on it as it is. The setup pose does not change, and Esc or "Reset pose" puts the bones back. A bone held by IK is moved by its target; Alt-drag poses a bone that does not move the mesh.',
      'Swing (Weights section): the brush bone swings back and forth while you paint, so every stroke shows its effect.',
      'The vertex under the brush shows how much each bone moves it, in percent.',
    ],
    zh: [
      '权重工具中的试摆姿势：拖动骨骼，网格随之弯曲，可以直接在该姿势上绘制。装配姿势不变，按 Esc 或“重置姿势”让骨骼复位。受 IK 控制的骨骼通过其目标移动；按住 Alt 拖动可摆动不影响网格的骨骼。',
      '“摆动”（权重部分）：绘制时笔刷骨骼来回摆动，每一笔的效果立即可见。',
      '笔刷下的顶点会以百分比显示每根骨骼对它的影响。',
    ],
  },
  {
    version: '0.95',
    date: '2026-11-26',
    en: [
      'Fixed: Trace mesh covered only the biggest piece of a picture, so a second eye, a loose strand or a button drawn apart was cut off. The outline now runs round every piece.',
      'OpenRaster (.ora) files, saved by Krita, GIMP and MyPaint, come in like Photoshop files: every layer becomes a picture and a slot, groups are folders, and "Update from PSD / ORA" takes a repainted file.',
      'Bone tool: Ctrl-click (Cmd on a Mac) makes a bone without length, for a pivot or an anchor.',
    ],
    zh: [
      '修复：“描边生成网格”只覆盖图片中最大的一块，分开绘制的另一只眼睛、一缕头发或纽扣会被裁掉。现在轮廓会包住每一块。',
      '支持导入 Krita、GIMP 和 MyPaint 保存的 OpenRaster（.ora）文件，方式与 Photoshop 文件相同：每个图层生成图片和插槽，图层组成为文件夹，重新绘制后可用“从 PSD / ORA 更新”。',
      '骨骼工具：按住 Ctrl 单击（Mac 上用 Cmd）创建无长度骨骼，用作轴心或锚点。',
    ],
  },
  {
    version: '0.94',
    date: '2026-11-26',
    en: [
      'Chinese interface (Simplified): switch EN / 中文 in the top bar. A browser set to Chinese opens the editor in Chinese by itself; the lessons and the exported player page are translated too.',
    ],
    zh: ['新增简体中文界面：在顶部栏切换 EN / 中文。浏览器语言为中文时，编辑器会自动以中文打开；课程和导出的播放器页面也已翻译。'],
  },
  {
    version: '0.93',
    date: '2026-11-26',
    en: [
      'Fixed: a mesh or a path could not be bound to any bone but its own (reported as issue #7). Selecting a bone dropped the picture, and selecting the picture dropped the bone. Now Shift-click (or Ctrl-click in the hierarchy) adds bones to the selected picture, in the viewport and in the hierarchy; it also works the other way round, bones first and then Shift-click on the picture. The added bones are highlighted. A plain click still selects just one thing.',
      'Fixed: with a picture selected, the Delete key and the trash button of the hierarchy removed the bone the picture sits on, together with everything on that bone. They now remove the picture: the selected image when its slot holds several, else the slot. With points of a mesh or a polygon selected, Delete only ever removes points.',
    ],
    zh: [
      '修复：网格或路径只能绑定到它自身所在的骨骼（issue #7）。选择骨骼会取消图片的选择，选择图片又会丢掉骨骼。现在按住 Shift 单击（层级树中也可用 Ctrl 单击）即可在保持图片选中的同时添加骨骼，反过来的顺序也可以。',
      '修复：选中图片时，Delete 键和层级树的垃圾桶按钮会删除图片所在的骨骼以及该骨骼上的全部内容。现在只删除图片。',
    ],
  },
  {
    version: '0.92',
    date: '2026-11-21',
    en: [
      'The Metrics window has a "Rig test": it turns every bone that carries a weighted mesh through 20, 35 and 50 degrees (both ways), poses the meshes, and lists the ones whose triangles fold back over themselves, with the bone, the first angle at which it happens and how much of the mesh folds. A click selects the bone and the mesh. It runs on request, only on the bones (constraints and animation are left out), and says nothing about a rig that holds up. The demo fox holds up at 20 degrees; its lone tail, scarf and arm bones do fold at 35 to 50, which is true to the rig and shown as a hint, not as an error.',
    ],
    zh: [
      '统计窗口新增“绑定测试”：把承载加权网格的每根骨骼向左右各旋转 20、35、50 度，摆出网格姿态，列出三角形发生折叠的网格，并显示对应骨骼、首次出现折叠的角度以及网格折叠的比例。单击可选中该骨骼和网格。它按需运行，只测试骨骼（不包含约束和动画），对通过测试的绑定不做评价。示例狐狸在 20 度时正常；尾部、围巾和手臂的单根骨骼在 35 到 50 度时确实会折叠，这是绑定本身的特点，只作为提示显示，不算错误。',
    ],
  },
  {
    version: '0.91',
    date: '2026-11-21',
    en: [
      'The track filter of the timeline can keep only the bones of a selection set: pick a set in the filter window (it shows when the project has any), and a big rig lists just the tail or just the left arm. Deleting the set stops the filtering by itself.',
      'A single selected mesh vertex has two number fields in the inspector, Vertex X and Vertex Y (world, setup pose), for the exact placing that a mouse cannot do. A weighted mesh is moved the same way.',
    ],
    zh: [
      '时间轴的轨道筛选可以只保留某个选择集中的骨骼：在筛选窗口中选择选择集（项目中有选择集时才会显示），大型绑定就可以只看尾部或只左臂。删除该选择集后，筛选会自动停止。',
      '单独选中一个网格顶点时，属性面板中会出现“顶点 X”和“顶点 Y”两个数值框（世界坐标，装配姿势），用于鼠标无法完成的精确定位。加权网格也以同样方式移动。',
    ],
  },
  {
    version: '0.90',
    date: '2026-11-21',
    en: [
      'The Metrics window got an "Animation check": it finds a cycle whose end does not match its start (a jump when it repeats), a bone that turns more than half a circle between two keys, keys after the end of the animation, two keys at one time, and animations that have a key on nearly every frame. It also finds names with a side but no pair (Swap sides and Mirror skip those bones) and sides written in different ways. A click goes to the animation, the moment and the bone; a broken cycle has a Fix button. These are hints, never errors: nothing blocks an export, and the demo fox gets none.',
    ],
    zh: [
      '统计窗口新增“动画检查”：可以发现首尾不衔接的循环（重复播放时会跳变）、两根关键帧之间旋转超过半圈的骨骼、超出动画结尾的关键帧、同一时刻的两个关键帧，以及几乎每一帧都有关键帧的动画。它还会找出带左右标记但没有配对（“交换左右”和“镜像”会跳过这些骨骼）以及左右写法不一致的名称。单击即可跳到对应动画、时刻和骨骼；首尾不衔接的循环会带“修复”按钮。这些都只是提示，从不算错误：不会阻止导出，示例狐狸也不会触发任何提示。',
    ],
  },
  {
    version: '0.89',
    date: '2026-11-21',
    en: [
      'Under the hood, after a review of the project: the lesson counters live in one object that every lesson start renews, the lesson buttons of Help carry their own marks (the tests no longer count buttons by position), and the inspectors of clipping, bounding box, path, point and region attachments moved out of the big inspector file. Nothing changes on the screen.',
    ],
    zh: [
      '内部重构（一次项目代码审查之后）：课程计数集中到一个对象中，每次开始课程都会重置；帮助中的课程按钮带有自己的标记（测试不再按位置数按钮）；裁剪、包围盒、路径、点和区域附件的属性面板从庞大的属性面板文件中拆分出来。界面上没有任何变化。',
    ],
  },
  {
    version: '0.88',
    date: '2026-11-21',
    en: [
      'Lesson 7, "Out to the game": open Export, download the Spine 4.3 ZIP and save the one-file player page. The lesson counts the files the window really gives out, so a closed window or a cancelled build is not a step. It is the last of the seven lessons: the sixth one offers it when it is over, and the Learn menu lists all seven.',
    ],
    zh: [
      '第 7 课“导出到游戏”：打开导出窗口，下载 Spine 4.3 ZIP，并保存单文件播放器页面。课程统计的是窗口实际给出的文件，所以关闭窗口或取消生成都不算完成步骤。这是七节课中的最后一节：第 6 课结束后会推荐它，学习菜单会列出全部七节课。',
    ],
  },
  {
    version: '0.87',
    date: '2026-11-21',
    en: [
      'Lesson 6, "Another look and a signal": add a skin, switch between skins, add an event, switch to Animate, fire the event on the timeline with the diamond and play. Nothing is hidden behind a menu: both plus buttons and the diamond are in the tree on the left, and the card frames it. It works on the demo fox, which already has two skins and events, and counts only what you add. The fifth lesson now offers it when it is over.',
    ],
    zh: [
      '第 6 课“换个造型，发个信号”：添加皮肤、切换皮肤、添加事件、切到动画模式，在时间轴上用菱形触发事件并播放。所有入口都不藏在菜单里：两个加号按钮和菱形都在左侧的层级树中，课程卡片会标出它们。课程在已有两套皮肤和事件的示例狐狸上进行，只统计你自己新增的内容。第 5 课结束后会推荐这一课。',
    ],
  },
  {
    version: '0.86',
    date: '2026-11-20',
    en: [
      'Lesson 5, "The feel of a motion": switch to Animate, select a key, change its interpolation, open the curve graph, pull a curve handle and play. The lesson tells a change of interpolation from a drag of a handle, so each step asks for the right thing. The fourth lesson offers it when it is over.',
    ],
    zh: [
      '第 5 课“动作的手感”：切到动画模式，选中一个关键帧，修改插值方式，打开曲线图，拖动曲线手柄并播放。课程能区分“修改插值”和“拖动手柄”，每一步只要求对应的操作。第 4 课结束后会推荐这一课。',
    ],
  },
  {
    version: '0.85',
    date: '2026-11-20',
    en: [
      'Lesson 4, "A leg that follows": pick the end of a limb, press I and drag out an IK target, pull it, switch to Animate, key the target and play. The limb follows the target, so you animate one thing instead of every bone. The third lesson offers it when it is over. The IK tool button is framed when the step asks for it.',
    ],
    zh: [
      '第 4 课“会跟随的腿”：选中肢体末端，按 I 拖出一个 IK 目标，拖动它，切到动画模式，为目标打关键帧并播放。肢体跟着目标走，只需给一个对象做动画，不必逐根骨骼调整。第 3 课结束后会推荐这一课。步骤需要时会框出 IK 工具按钮。',
    ],
  },
  {
    version: '0.84',
    date: '2026-11-20',
    en: [
      'A "Learn" button in the top bar, next to Export: a menu with every lesson (a tick on the ones you finished) and a dot on it until you finish the first one. In a narrow window it keeps only its icon. An empty project also offers "Take the 2-minute tutorial" next to the demo button.',
    ],
    zh: [
      '顶栏导出按钮旁新增“学习”按钮：菜单中列出全部课程（已完成的带对勾），完成第一课前按钮上会显示小圆点。窗口较窄时只保留图标。空项目在示例按钮旁还会提供“开始 2 分钟教程”。',
    ],
  },
  {
    version: '0.83',
    date: '2026-11-20',
    en: [
      'Lesson 3, "A picture that bends": pick a picture, make it a mesh (Quad or Trace mesh), bind it to bones, look at the weights with the brush (W), then switch to Animate and bend it with a turn of a bone. The second lesson offers it when it is over, and Help lists it.',
      'In a lesson, a step that was done stays done: selecting a bone drops the selected picture, and the card used to jump back to the first step.',
    ],
    zh: [
      '第 3 课“会弯曲的图片”：选中一张图片，生成网格（四边形或描边生成网格），绑定到骨骼，用画笔（W）查看权重，然后切到动画模式，转动骨骼让它弯曲。第 2 课结束后会推荐这一课，帮助菜单中也会列出。',
      '课程中已完成的步骤会保持完成状态：以前选中骨骼会取消图片选择，卡片就会跳回第一步，现已修复。',
    ],
  },
  {
    version: '0.82',
    date: '2026-11-20',
    en: [
      'Lesson 2, "Your own rig": from a picture to a moving bone in six steps (bring pictures, draw a bone with B, put a picture on it, switch to Animate, turn the bone, play). No pictures at hand: a button in the first step adds two sample ones. It works on any project, new or not. The first lesson now offers it when it is over, and Help lists all the lessons.',
    ],
    zh: [
      '第 2 课“搭建自己的绑定”：用六个步骤从一张图片做到会动的骨骼（放入图片、用 B 画骨骼、把图片放到骨骼上、切到动画模式、转动骨骼、播放）。手头没有图片也没关系：第一步的按钮会添加两张示例图片。新项目或已有项目都可以使用。第 1 课结束后会推荐这一课，帮助菜单会列出所有课程。',
    ],
  },
  {
    version: '0.81',
    date: '2026-11-20',
    en: [
      'An interactive lesson: "Bring the fox to life". A small card in the corner of the viewport leads you through six steps on the demo rig: pick a bone, change it, switch to Animate, play, make your own key, open Export. The editor itself checks each step (it is done when the editor is in the state the step asks for), so you can do the steps in any order and skip what you know. A soft frame shows where to look. It starts by itself the first time you open the demo (also from a demo link) and never again on its own; Help, the welcome window and the command palette start it whenever you want.',
    ],
    zh: [
      '新增互动课程“让狐狸活起来”。视口角落的小卡片会带你在示例绑定上完成六个步骤：选中骨骼、修改它、切到动画模式、播放、自己打一个关键帧、打开导出。编辑器会自行检查每一步（达到该步骤要求的状态即算完成），所以可以按任意顺序操作，也可以跳过已经会的内容。柔和的边框会提示该看哪里。第一次打开示例时（包括通过示例链接打开）会自动开始，之后不再自动弹出；帮助、欢迎窗口和命令面板都可以随时启动它。',
    ],
  },
  {
    version: '0.80',
    date: '2026-11-20',
    en: [
      'Exporting an animation no longer freezes the editor: the GIF, APNG and PNG/JPEG-sequence files are put together in a background worker, so you can keep working while a long animation is encoded. Cancel stops it at once (before, it could only stop between frames and the final step could not be stopped at all). Package Project uses the worker too.',
    ],
    zh: [
      '导出动画不再卡住编辑器：GIF、APNG 以及 PNG/JPEG 序列帧都在后台工作线程中生成，编码长动画时仍可继续工作。取消会立即停止（以前只能在帧与帧之间停止，最后一步根本无法取消）。打包项目也使用该工作线程。',
    ],
  },
  {
    version: '0.79',
    date: '2026-11-20',
    en: [
      'No more flashing while a panel is dragged: the viewport, the dopesheet, the graph and the rulers used to show one empty frame at every step (a resized canvas is wiped, and it was painted again only in the next frame); they are painted at once now.',
      'Opening a rig is much faster: the pictures of a project file are read directly instead of through the network stack (a rig with twenty large pictures froze the editor for about two seconds) and decoded all at once.',
      'Loading the demo rig while another rig is open no longer turns the open one white: the new pictures are made first and swapped in together with the rig.',
    ],
    zh: [
      '拖动面板时不再闪烁：以前视口、摄影表、曲线图和标尺每拖动一步都会闪出一帧空白（画布尺寸变化会被清空，下一帧才重新绘制），现在会立即重绘。',
      '打开绑定快了很多：项目文件中的图片直接读取，不再经过网络栈（含二十张大图的项目以前会卡住编辑约两秒），并且一次性批量解码。',
      '在打开其他绑定时载入示例绑定，不会再让当前绑定变白：新图片会先生成好，再连同绑定一起替换。',
    ],
  },
  {
    version: '0.78',
    date: '2026-11-20',
    en: [
      'The welcome window has the EN / 中文 switch, so the very first screen can be read in your language.',
      'Menus and windows no longer stretch the page: a menu that is taller than the room below it scrolls inside itself, and one that would run past an edge is moved back into the window (the Windows menu, the timeline menus, the track filter).',
      'Screen readers: every field and list now has a name (for example "Position X"), the page has a header, a main area and named side panels, dialog titles are headings, and the dopesheet can be reached with the keyboard. Checked with axe-core on the welcome window, the editor, an animated bone, a weighted mesh and the Export, Settings and Help windows, in English and Chinese.',
      'Narrow panels, round two: a deep chain in the hierarchy no longer pushes names and buttons out (the indent flattens after five levels, the hover buttons float over the end of the row), and a button with a long label wraps instead of sticking out of the Inspector.',
    ],
    zh: [
      '欢迎窗口也有 EN / 中文 切换按钮，第一屏就能用你的语言阅读。',
      '菜单和窗口不再把页面撑开：高度超过下方可用空间的菜单会在内部滚动，超出窗口边缘的菜单会移回窗口内（包括窗口菜单、时间轴菜单和轨道筛选）。',
      '无障碍支持：现在每个输入框和列表都有名称（例如“位置 X”），页面有页眉、主区域和带名称的侧栏，对话框标题使用标题语义，也可以用键盘到达摄影表。已用 axe-core 在中英文下检查欢迎窗口、编辑器、带动画的骨骼、加权网格，以及导出、设置和帮助窗口。',
      '窄面板修复（第二轮）：层级树中层级很深的骨骼链不再把名称和按钮挤出面板（超过五层后缩进不再增加，悬停按钮浮在行尾），标签较长的按钮会换行，不再撑出属性面板。',
    ],
  },
  {
    version: '0.77',
    date: '2026-11-20',
    en: [
      'Narrow panels: with a panel dragged to its smallest width, nothing is cut off any more. A row of fields puts its label above the fields (they wrap onto a second line), long labels of a field end with "…", and a section title with long buttons moves them to a second line. The window itself has a smallest size of 1100 × 560, below that the page scrolls.',
    ],
    zh: [
      '窄面板：把面板拖到最小宽度时，内容不再被裁掉。一排输入框的标签会移到输入框上方（输入框换到第二行），过长的字段标签以“…”结尾，带长按钮的分区标题会把按钮移到第二行。窗口最小尺寸为 1100 × 560，比这更小时页面出现滚动条。',
    ],
  },
  {
    version: '0.76',
    date: '2026-11-20',
    en: [
      'Links that open the demo: ?demo opens the fox, ?demo=wave opens it playing the wave animation (also walk, jump, idle). If you worked here before, your earlier work is copied to the History window first.',
    ],
    zh: [
      '新增直接打开示例的链接：?demo 打开狐狸，?demo=wave 打开并播放挥手动画（也支持 walk、jump、idle）。如果之前在这里工作过，会先把原来的工作内容备份到历史记录窗口。',
    ],
  },
  {
    version: '0.75',
    date: '2026-11-20',
    en: [
      'Demo fox: in the wave the far (left) arm no longer comes out in front of the body and sticks forward. It stays behind the body and only lifts a little, as it must for an arm on the other side of the fox.',
    ],
    zh: ['示例狐狸：挥手时，另一侧（左侧）的手臂不再穿到身体前方伸出去，而是保持在身体后面微微抬起，符合狐狸另一侧手臂应有的样子。'],
  },
  {
    version: '0.73',
    date: '2026-11-20',
    en: [
      'The Export window is in groups: Skeleton data (file, size, editor data, clean-up, mix table, preview page), the animations to export, then Atlas (page size, padding, filter) with the rarely needed options folded under Advanced atlas options.',
      'Long explanations in the inspector show two lines and open on a click, so a bone with many tools no longer needs a long scroll. With nothing selected the inspector shows what the skeleton holds (bones, slots, animations, skins, pictures) and how many warnings the project check has.',
      'In Setup mode the note about switching to Animate is a strip above the timeline instead of a card over the keys. Names cut off in the hierarchy show in full on hover. The five small icons of the Images panel are one button and a menu.',
    ],
    zh: [
      '导出窗口重新分组：先是骨架数据（文件、缩放、编辑器数据、清理、混合表、预览页面），接着是要导出的动画，最后是图集（页面尺寸、内边距、过滤方式），不常用的选项折叠在“高级图集选项”中。',
      '属性面板中的长说明默认显示两行，单击即可展开，工具较多的骨骼不再需要长距离滚动。没有选中任何对象时，属性面板会显示骨架包含的内容（骨骼、插槽、动画、皮肤、图片）以及项目检查的警告数量。',
      '装配模式下，提示切到动画模式的说明改为时间轴上方的横条，不再是盖住关键帧的卡片。层级树中被截断的名称悬停可看全称。图片面板的五个小图标合并为一个按钮加菜单。',
    ],
  },
  {
    version: '0.71',
    date: '2026-11-20',
    en: [
      "Layout fixes: the icons of the buttons are in the middle of their buttons now (every icon button had the browser's default padding and the icon sat 1 to 3 pixels to the right), the fields and buttons of the timeline bar have one height, the bars of the Constraints, Skins and Events sections and the zoom chip are centred.",
      'A narrower window no longer cuts things off: the timeline bar gives up its least needed controls in order (the labels of Insert time and Delete time, then that group, the options, the tail) instead of hiding the buttons on its right, and the top bar drops the feedback, help, updates and search buttons so Export stays in view down to 1100 pixels.',
      'The buttons of a long dialog (Export) stay at the bottom while the form scrolls, and the tip of the chosen tool fades out after a few seconds instead of covering the picture for good.',
    ],
    zh: [
      '布局修复：按钮图标现在居中显示（以前每个图标按钮都带着浏览器的默认内边距，图标偏右 1 到 3 像素）；时间轴栏的输入框和按钮统一高度；约束、皮肤和事件分区的横条以及缩放标签居中。',
      '窗口变窄不再裁掉内容：时间轴栏会按顺序舍弃最不需要的控件（先隐藏“插入时间”和“删除时间”的文字，再整个隐藏该组、选项、尾部），而不是藏掉右侧按钮；顶栏会依次收起反馈、帮助、更新和搜索按钮，让导出按钮在 1100 像素宽度下仍然可见。',
      '较长的对话框（导出）滚动时按钮固定在底部；所选工具的提示在几秒后淡出，不再一直挡住画面。',
    ],
  },
  {
    version: '0.70',
    date: '2026-11-20',
    en: [
      'The demo rig Kit looks better: the far ear has a picture of its own that stands along its bone (before, it was a copy of the near ear and leaned the same way), and the tail is drawn between the two arms (in front of the far arm, behind the body and the near arm) instead of behind everything.',
      'The repository is tidied up for newcomers: a README with a picture and highlights, CONTRIBUTING, a code of conduct, issue and pull request templates, a CI check, docs/ARCHITECTURE.md.',
    ],
    zh: [
      '示例绑定 Kit 更好看了：另一侧的耳朵有了自己的图片，沿骨骼方向立起（以前是近侧耳朵的复制品，倾斜方向也相同）；尾巴画在两条手臂之间（在远侧手臂前面、身体和近侧手臂后面），不再放到所有内容的最底下。',
      '仓库为新手做了整理：带图片和亮点介绍的 README、CONTRIBUTING、行为准则、issue 和 pull request 模板、CI 检查，以及 docs/ARCHITECTURE.md。',
    ],
  },
  {
    version: '0.69',
    date: '2026-11-20',
    en: [
      'Fixed: the keyboard shortcuts did nothing with a non-Latin keyboard layout. Ctrl+Z, Ctrl+Y, Ctrl+S, Ctrl+C and the others, and the tool letters, read the character that the layout put on the key; now a letter or a punctuation key that is not Latin is read from the position of the key, the way it is on a US keyboard. Layouts that have Latin letters (German, French) still use the typed letter. Remapping a tool letter in Settings works on any layout too.',
    ],
    zh: [
      '修复：使用非拉丁键盘布局时快捷键无效。Ctrl+Z、Ctrl+Y、Ctrl+S、Ctrl+C 等组合键以及工具字母键以前读取的是布局印在按键上的字符；现在非拉丁的字母或标点键按键位读取，和 US 键盘一致。有拉丁字母的布局（德语、法语）仍使用输入的字母。在设置中重映射工具字母也支持任意布局。',
    ],
  },
  {
    version: '0.68',
    date: '2026-11-19',
    en: [
      'Compare, take the parts you want: every difference that is gone here or differs now has a tick box in the Checkpoints list, and Take brings the ticked ones from the checkpoint or from the compared project file into the skeleton as one step (Undo takes it back). A bone that comes back brings the bones it hangs on, a slot its attachments in the skins, a constraint what it works on, a skin or animation the whole thing; the pictures a taken skin needs are read from the file. Nothing the open skeleton has and the other version lacks is ever deleted, and a bone is never hung under its own child.',
      'A compared project file can be gone back to as a whole now (the button was greyed out): the skeleton becomes the one in the file and the pictures it has that the project lacks are read from it. One step of the history.',
    ],
    zh: [
      '对比并取回想要的部分：检查点列表中，每一项“现在没有了”或“现在不同”的差异前都有复选框，单击“取回”即可把勾选项从检查点或对比的项目文件带回骨架，整体只算一步（撤销即可退回）。带回骨骼时会带上它的父级骨骼，带回插槽时带上各皮肤中的附件，带回约束时带上它作用的对象，带回皮肤或动画时带回整个内容；带回的皮肤需要的图片也会从文件中读取。当前骨架拥有而对比版本没有的内容绝不会被删除，骨骼也不会挂到自己的子级之下。',
      '现在可以整体回到对比的项目文件（以前该按钮是灰色的）：骨架变为文件中的骨架，项目中缺少而文件里有的图片也会从文件中读取。算历史记录中的一步。',
    ],
  },
  {
    version: '0.67',
    date: '2026-11-19',
    en: [
      'Player page: a reviewer can now click a bone in the picture to point the comment at it (the bone is lit up, shown in the comment box and written into the file; a click on nothing lets go, a drag still pans). The comment box is a small card in the corner now, so the picture stays clickable while the note is written.',
      'Player page language: the page picks Chinese or English by the language of the browser that opens it (Chinese for zh, English for everything else), so a reviewer who never saw the editor gets the buttons in their own language.',
      "Comments window (Windows → Comments): every review comment of the project in one list, open ones first. A click goes to the animation, the moment and the bone; a button marks a comment resolved or opens it again; Mark every open comment resolved does all at once; the list can hide the resolved ones and imports a reviewer's file.",
    ],
    zh: [
      '播放器页面：评审者现在可以在画面上单击骨骼，把评论指向它（骨骼会高亮，显示在评论框中并写入文件；单击空白处取消，拖动仍可平移视图）。评论框改为角落里的小卡片，写评论时画面仍可点击。',
      '播放器页面语言：页面根据打开它的浏览器语言选择中文或英文（zh 开头用中文，其余用英文），没用过编辑器的评审者也能看到自己语言的按钮。',
      '评论窗口（窗口 → 评论）：把项目的全部评审评论集中在一个列表中，未解决的排在前面。单击可跳到对应动画、时刻和骨骼；按钮可以把评论标为已解决或重新打开；“全部标记为已解决”一次处理所有未解决评论；列表可以隐藏已解决的评论，也可以导入评审者发回的文件。',
    ],
  },
  {
    version: '0.66',
    date: '2026-11-19',
    en: [
      'Insert time / Delete time: next to the animation length the timeline has a number of frames and two buttons. Insert time pushes every key, marker and the play range from the playhead on later by that many frames (a pause in the middle of a walk) and makes the animation longer; Delete time cuts the frames after the playhead out (the keys inside go, the later keys move earlier, the animation gets shorter). One undo step each; also in the command palette.',
      'Saved curves: right-click a key with a bezier curve → Save this curve… keeps it under a name; the same menu then puts it on other keys. Settings → Saved curves lists them and forgets them (up to twelve, kept in the browser).',
      'Select next to the hierarchy filter: a button selects every bone and slot that matches what was typed (several slots are selected together, so the weight tools work on all their meshes).',
      'The Dopesheet of a looping animation draws faint copies of the keys before 0 and after the end, so the seam of a loop can be checked on the timeline.',
    ],
    zh: [
      '插入时间／删除时间：时间轴的动画长度旁新增了帧数输入框和两个按钮。插入时间从播放头开始，把之后的所有关键帧、标记和播放范围向后推指定帧数（例如在走路中间加一段停顿），动画随之变长；删除时间会剪掉播放头之后的指定帧数（其中的关键帧被删除，后面的关键帧前移，动画变短）。各算一步撤销，命令面板中也可使用。',
      '已保存的曲线：在带贝塞尔曲线的关键帧上右键 →“保存此曲线…”，即可命名保存；同一菜单随后可把曲线应用到其他关键帧。设置 → 已保存的曲线可以查看和删除（最多十二条，保存在浏览器中）。',
      '层级树筛选框旁新增“选择”按钮：单击即可选中所有匹配当前输入内容的骨骼和插槽（多个插槽可同时选中，权重工具会作用于它们的全部网格）。',
      '循环动画的摄影表会在 0 之前和结尾之后画出关键帧的淡色副本，便于在时间轴上检查循环接缝。',
    ],
  },
  {
    version: '0.65',
    date: '2026-11-19',
    en: [
      'Paste Keys - Hold (Spine 4.3): Ctrl+Shift+V (also in the timeline menu and the command palette) pastes the copied keys and makes every segment between two keys of the same value linear, so a copied curve cannot swing away from a value it starts and ends on. Plain Ctrl+V keeps the curves as they were copied.',
      'Flip Viewport (Spine 4.3): Ctrl+Shift+F (View menu, command palette) mirrors the view left to right and back. The picture, the bones, the handles, picking, panning and zooming all follow; only the way the scene is looked at changes, nothing in the file.',
      "Atlas per skin (Spine 4.3): the export dialog has an Atlas per skin switch. The default skin keeps the plain atlas name, and each other skin gets its own atlas (name-skin.atlas and its pages) with the pictures the default skin does not use, so a game loads a skin's pictures when it needs them. The preview page plays all of them, and What the engine needs says which atlases to load.",
    ],
    zh: [
      '粘贴关键帧并保持（Spine 4.3）：Ctrl+Shift+V（时间轴菜单和命令面板中也有）粘贴关键帧，并把首尾数值相同的两个关键帧之间的区段改为线性，这样复制来的曲线不会从起止相同的值上甩出去。普通的 Ctrl+V 会原样保留复制时的曲线。',
      '水平翻转视口（Spine 4.3）：Ctrl+Shift+F（视图菜单、命令面板）把视图左右镜像，再按一次还原。画面、骨骼、手柄、点选、平移和缩放都会同步；只改变查看场景的方式，不改动文件内容。',
      '每个皮肤单独图集（Spine 4.3）：导出窗口中新增“每个皮肤单独图集”开关。默认皮肤保留原来的图集名，其他皮肤各自生成图集（name-skin.atlas 及其页面），只包含默认皮肤未使用的图片，游戏可以在需要时才加载某个皮肤的图片。预览页面会播放全部图集，“引擎需要什么”会说明需要加载哪些图集。',
    ],
  },
  {
    version: '0.64',
    date: '2026-11-19',
    en: [
      'Weights of several meshes at once (Spine 4.3): Ctrl-click more slots in the tree next to the selected one. The Weights section then says how many meshes work together, and Bind, Add bones, Auto, Smooth, Prune, Swap, Unbind and removing a bone from the list act on all of them in one undo step. The weight brush paints every mesh of the group that follows its bone (the meshes the bone does not move are left alone). Selected vertices still limit the tools on the mesh they belong to; the others work on the whole mesh.',
      'Trace several meshes at once (Spine 4.3): with several image slots selected, Trace mesh and Quad turn all their images into meshes in one step, and Re-trace does the same for the unweighted meshes of the group. The group stays selected afterwards.',
    ],
    zh: [
      '同时编辑多个网格的权重（Spine 4.3）：在层级树中按住 Ctrl 单击，选中的插槽旁可再选多个插槽。权重分区会显示一起工作的网格数量，绑定、添加骨骼、自动权重、平滑、清理、交换、解除绑定以及从列表中移除骨骼都会一步作用于全部网格，算一步撤销。权重画笔会绘制组内跟随当前骨骼的每个网格（骨骼不影响的网格保持不动）。选中的顶点仍只限定其所属网格的工具作用范围；其他网格按整张网格处理。',
      '同时描边多个网格（Spine 4.3）：选中多个图片插槽时，“描边生成网格”和“四边形”会一步把它们的图片都变成网格，“重新描边”则对组内未加权的网格执行同样操作。操作完成后该组保持选中。',
    ],
  },
  {
    version: '0.63',
    date: '2026-11-19',
    en: [
      'Copy keys from several bones and paste them onto other bones (Spine 4.3): select the keys of two or more bones, copy, select as many other bones and paste: the bones are matched one for one in the order of the document (the first copied bone to the first selected one, and so on), like pasting bone transforms. With a different number of bones selected, or the same bones, the keys stay where they were.',
      'Dopesheet-centric sync of the Graph (Spine 4.3): a key selected in the Dopesheet shows its own timeline in the Graph (the selected bones when no key is selected). Settings → Graph shows (or the link button next to the graph button) switches to "Selected bones": the Graph then always shows the timelines of the selected bones, whatever keys are selected.',
    ],
    zh: [
      '复制多根骨骼的关键帧并粘贴到其他骨骼（Spine 4.3）：选中两根或更多骨骼的关键帧并复制，再选中同样数量的其他骨骼并粘贴：骨骼按文档顺序一一对应（复制的第一根骨骼对应选中的第一根，依此类推），与粘贴骨骼变换相同。如果选中的骨骼数量不同，或仍是原来的骨骼，关键帧保持原位。',
      '曲线图与摄影表同步（Spine 4.3）：在摄影表中选中关键帧时，曲线图显示该关键帧所在的时间轴（未选关键帧时显示选中骨骼的时间轴）。设置 → 曲线图显示（或曲线图按钮旁的联动按钮）可切换为“选中的骨骼”：此时无论选中了哪些关键帧，曲线图始终显示选中骨骼的时间轴。',
    ],
  },
  {
    version: '0.62',
    date: '2026-11-19',
    en: [
      'Reset on a path (Spine 4.3): the Path section of the inspector has a Reset path button that puts the path back to a straight line of two nodes around its bone (weights and deform keys of the old path go, one undo step).',
      'Breadcrumbs of the selection (Spine 4.3): a trail over the viewport shows skeleton › parent bones › bone › slot › attachment; a click on a bone or a slot selects it. Settings → Breadcrumb parents sets how many parent bones it lists (0 to 10).',
      'Bone size is a slider now (25 to 300 percent), and a bone without length is drawn as a small arrow along its x axis; Settings → Bone icon rotation turns that arrow (only how it looks in the editor).',
    ],
    zh: [
      '重置路径（Spine 4.3）：属性面板的路径分区新增“重置路径”按钮，把路径恢复为绕其骨骼的两个节点组成的直线（旧路径的权重和变形关键帧会被移除，算一步撤销）。',
      '选择路径面包屑（Spine 4.3）：视口上方的一条路径显示 骨架 › 父骨骼 › 骨骼 › 插槽 › 附件；单击骨骼或插槽即可选中它。设置 → 面包屑父级数可设置显示多少级父骨骼（0 到 10）。',
      '骨骼大小改为滑块（25% 到 300%），没有长度的骨骼画成沿其 x 轴的小箭头；设置 → 骨骼图标旋转可旋转该箭头（只影响编辑器内的显示）。',
    ],
  },
  {
    version: '0.61',
    date: '2026-11-19',
    en: [
      'Metrics → Before export is now a list of problems with a fix: each warning that can be put right has a Fix button (remove an unused image, keep the 4 strongest bones of a vertex that has more, delete deform keys on a linked mesh that the export ignores, delete an empty animation or an empty slot), and a click on the name takes you to the slot or animation.',
      'Fix all that are safe does the first three kinds at once in one undo step; the ones that delete something a person may have made on purpose (an empty animation or slot) are only done one at a time. Deform keys follow the changed weights, and a linked mesh is fixed through its source.',
      'An image that another skeleton of the project shows is no longer reported as unused.',
    ],
    zh: [
      '统计 → 导出前检查改为带修复按钮的问题列表：每条可以修正的警告都配有“修复”按钮（移除未使用的图片、顶点影响骨骼超过 4 根时保留权重最大的 4 根、删除导出会忽略的链接网格变形关键帧、删除空动画或空插槽），单击名称可跳到对应插槽或动画。',
      '“修复所有安全项”会一步处理前三类问题（算一步撤销）；可能是有意创建的删除项（空动画或空插槽）只能逐条处理。变形关键帧会跟随权重变化，链接网格通过其源网格修复。',
      '被项目内其他骨架显示的图片不再被报告为未使用。',
    ],
  },
  {
    version: '0.60',
    date: '2026-11-19',
    en: [
      'Export → What the engine needs: before the file is sent off, the dialog lists what this skeleton and these settings ask of the game: the features the engine has to support (two colour tint, blend modes, clipping, physics, sliders, sequences, draw order folders, a linked mesh in another slot) and what to match on the engine side (the 4.3 runtime version, binary loader, premultiplied alpha, Nearest filter, rotated pictures, scale, event audio).',
      'Why: the most common reason an animation looks different in the game than in the editor, in the Spine forum threads, is a mismatch of runtime version, alpha mode or an unsupported feature. The list is read from the data only (nothing guesses what a particular engine does).',
    ],
    zh: [
      '导出 → 引擎需要什么：在发出文件之前，对话框会列出当前骨架和这些设置对游戏端的要求：引擎必须支持的特性（双色着色、混合模式、裁剪、物理、滑块、序列帧、绘制顺序文件夹、跨插槽链接网格）以及引擎端需要匹配的设置（4.3 运行时版本、二进制加载器、预乘 Alpha、Nearest 过滤、图片旋转、缩放、事件音频）。',
      '原因：Spine 论坛上“动画在游戏里和编辑器里不一样”的最常见原因，都是运行时版本、Alpha 模式不匹配或使用了引擎不支持的特性。这份清单只从数据本身读取（不猜测某个引擎的具体行为）。',
    ],
  },
  {
    version: '0.59',
    date: '2026-11-19',
    en: [
      "Compare with a project file (Checkpoints → the file-diff button, or the command palette): another version of the project, such as a teammate's copy or an older save, is read without opening it, shown as a pose under the current one and listed as what was added, removed and changed (bones, slots, skins, constraints, events, animations with their key counts). Things are matched by id, so it fits copies of the same project. Copy changes puts the list on the clipboard as plain text for a message or a review.",
      'Why: in the Spine community teams report that sharing and merging project files is hard because the format is noisy; a readable list of what really changed between two files is the part that does not need a server. The checkpoint of a file cannot be restored (its pictures are not loaded); open the file as a project to work on it.',
    ],
    zh: [
      '与项目文件对比（检查点 → 文件对比按钮，或命令面板）：无需打开文件即可读取项目的另一个版本（例如同事的副本或旧存档），在场景中叠加显示其姿势，并列出新增、删除和修改的内容（骨骼、插槽、皮肤、约束、事件、动画及其关键帧数量）。各项按 id 匹配，因此适用于同一项目的副本。“复制差异”会把列表作为纯文本复制到剪贴板，方便发消息或评审。',
      '原因：Spine 社区里团队经常反馈，项目文件格式噪音太大，分享和合并都很困难；一份能读懂、说明两个文件真正改了什么的变化清单，是不需要服务器就能做到的部分。文件检查点不能恢复（不会加载其图片）；要编辑请把文件作为项目打开。',
    ],
  },
  {
    version: '0.58',
    date: '2026-11-19',
    en: [
      'Review comments, with no server and no account: the player page (Export → Save player page) now has a Comment button. A reviewer puts a note on a moment of an animation, with their name, and downloads a small file; File → Import review comments turns the notes into timeline markers with the author, the bone they point at and a Resolved mark (resolved ones fade). Importing the same file twice changes nothing; the file is read strictly (a limited number of notes, plain text only).',
      'Why: collaboration and feedback are among the most asked for things in the Spine and Rive communities, and neither has comments in the editor yet.',
    ],
    zh: [
      '无需服务器和账号的评审评论：播放器页面（导出 → 保存播放器页面）新增“评论”按钮。评审者可以在动画的某个时刻写评论、署上名字，并下载一个小文件；“文件 → 导入评审评论”会把评论变成时间轴标记，带有作者、所指骨骼和已解决标记（已解决的会变淡）。同一个文件导入两次不会有变化；文件会被严格校验（限制评论数量，只接受纯文本）。',
      '原因：协作与反馈是 Spine 和 Rive 社区呼声最高的需求之一，而两者的编辑器都还没有评论功能。',
    ],
  },
  {
    version: '0.57',
    date: '2026-11-19',
    en: [
      'Duplicate and Mirror now bring the constraints that act on the copied bones (IK, transform, path, physics): a constraint whose constrained bones are all copied is copied onto the copies. Its target stays the original bone unless that was copied too, and a mirrored IK flips its bend direction.',
      'Clipping and bounding box: a Reset shape button puts the polygon back to a square around its bone (weights and deform keys of the old shape go).',
      "Commands: Flip scale X / Y of the selected bones, and Move the bone up / down among its siblings (Spine's Bone Order Up / Down; the descendants go along).",
      'Fixes: deform keys of a skin no longer go stale when a skin picture replaces an attachment, or when the source of a linked mesh that takes its deform changes shape.',
    ],
    zh: [
      '复制和镜像现在会带上作用于被复制骨骼的约束（IK、变换、路径、物理）：如果某个约束作用的骨骼全部被复制，该约束也会复制到副本上。目标仍是原来的骨骼，除非目标也被一起复制；镜像后的 IK 会翻转弯曲方向。',
      '裁剪与包围盒：新增“重置形状”按钮，把多边形恢复为绕其骨骼的正方形（旧形状的权重和变形关键帧会被移除）。',
      '新增命令：翻转选中骨骼的 X／Y 缩放，以及在同级骨骼中上移／下移骨骼（对应 Spine 的骨骼顺序上移／下移，子级一起移动）。',
      '修复：当皮肤图片替换附件，或继承变形的链接网格的源网格改变形状时，皮肤的变形关键帧不再失效。',
    ],
  },
  {
    version: '0.56',
    date: '2026-11-19',
    en: [
      'From the Spine 4.3 changelog: Key Constrained (the Key constrained button in the Inspector, or the command palette) keys the pose a bone has after its constraints, IK or physics included, so that motion can be baked into ordinary keys at the playhead.',
      'Settings: New keys use the last chosen interpolation (smooth, linear or stepped, whichever you set last on a key).',
      'Skins: Merge into (the merge button of the Skins panel) copies the attachments of a skin into another one, with a say in replacing the ones that exist and in bringing the bones, constraints and animation keys along.',
      'File: Package project (ZIP) makes one archive with the project file and the pictures as files of their own.',
    ],
    zh: [
      '来自 Spine 4.3 更新日志：为受约束姿势打关键帧（属性面板中的“为受约束姿势打关键帧”按钮或命令面板）会为骨骼经过约束（包括 IK 和物理）之后的姿势打关键帧，从而在播放头处把这段运动烘焙为普通关键帧。',
      '设置：新关键帧使用上次选择的插值方式（平滑、线性或阶梯，取你上次在关键帧上设置的方式）。',
      '皮肤：“合并到”（皮肤面板中的合并按钮）可以把一个皮肤的附件复制到另一个皮肤中，可选择是否替换已有附件，以及是否一并带入骨骼、约束和动画关键帧。',
      '文件：打包项目（ZIP）会把项目文件和图片作为独立文件打成一个压缩包。',
    ],
  },
  {
    version: '0.55',
    date: '2026-11-19',
    en: [
      'Mesh: Triangle order (pick a triangle in the viewport, then move it first, earlier, later or last in the drawing order; where triangles overlap, the later one is on top, and the export keeps the order) and Outline only (only the hull is drawn and picked, the inner vertices and edges are out of the way).',
      'Timeline: a track filter (the funnel button): the kinds of tracks that show, a name to look for (words, * ?, or /regular expression/), and the selected bones and slots only. Keys between frames: Settings → Key time step sets the step the keys and the playhead snap to (whole frames, halves, quarters, tenths); the file stores seconds, so they export as they are.',
      "Metrics: what this pose costs to draw (draw calls by texture page, blend mode and clipping; pictures and triangles drawn; the triangles a clipping polygon cuts). Ghosting: motion arrows along the path of the selected bones' tips through the ghosts.",
      'Skins: Duplicate with options can point the copy at other pictures (this text in the picture names becomes that one, where such a picture exists).',
      'Export: Split colour keys writes an alpha or rgb timeline for a slot whose colour keys only change that part, as Spine does (JSON and binary). Import reads separate rgb and alpha timelines together, curves included, and a missing alpha value is 0 as in Spine.',
    ],
    zh: [
      '网格：三角形顺序（在视口中点选一个三角形，然后在绘制顺序中把它移到最前、提前、延后或最后；三角形重叠时后面的显示在上层，导出会保留该顺序）和“仅轮廓”（只绘制和拾取外轮廓顶点，内部顶点和边不再干扰操作）。',
      '时间轴：轨道筛选（漏斗按钮）：可按轨道类型、名称（单词、* ? 或 /正则表达式/）以及仅显示选中的骨骼和插槽来过滤。帧间关键帧：设置 → 关键帧时间步长可设置关键帧和播放头吸附的步长（整帧、半帧、四分之一帧、十分之一帧）；文件以秒存储，因此导出时保持原样。',
      '统计：当前姿势的绘制开销（按纹理页、混合模式和裁剪统计绘制调用；绘制的图片和三角形数量；被裁剪多边形裁掉的三角形）。残影：沿选中骨骼末端穿过各残影的路径绘制运动箭头。',
      '皮肤：“带选项复制”可以让副本改用其他图片（把图片名中的这段文字替换为那段文字，前提是存在对应图片）。',
      '导出：拆分颜色关键帧会像 Spine 一样，为颜色关键帧只改变某一部分的插槽写出 alpha 或 rgb 时间轴（JSON 和二进制）。导入会把分离的 rgb 和 alpha 时间轴（含曲线）合并读取，缺少的 alpha 值按 Spine 的规则视为 0。',
    ],
  },
  {
    version: '0.54',
    date: '2026-11-19',
    en: [
      'Ghosting (Settings → Viewport): ghosts at the keys around the playhead (of the selected bones, when some are selected) as well as every few frames; pictures, flat silhouettes or an x-ray drawn over the pose; a shift per ghost along X and Y that turns them into a trail; your own colours for before and after.',
      'Preview: layers. Play another animation over the main one with its own strength, additive or looping; a layer moves only what it keys. Hold previous keeps what the new animation does not key where the old one had it while the Preview crossfades.',
      'Animation tools: Block to previous / next (the selected keys of a timeline move together, their differences kept) and Store / Swap (set the values of some keys aside, trade them with the keys, trade back). Ctrl+Shift-drag a selected key in the dopesheet scales the time of the whole selection.',
      'Skins: Pin keeps a skin shown while you choose another one, and Duplicate with options takes a name and chooses what comes along (bones and constraints, animation keys, linked meshes). PgUp / PgDn go back and forward through the selections you made.',
      'Find and replace also renames pictures (the attachments that show them follow) and can be limited to the selection or the chosen skin.',
      'View: Snap to whole pixels, an Outline map (the whole skeleton in a corner with a frame round what the viewport shows; click or drag to move there), Pixel grid and Show FPS in Settings, and a Name on screen switch for a single bone. Numeric fields also read × ÷ and the true minus.',
    ],
    zh: [
      '残影（设置 → 视口）：可以按播放头前后的关键帧（选中骨骼时只取所选骨骼）或每隔几帧显示残影；残影可画成图片、纯色剪影或透视轮廓，叠在姿势上方；可按残影设置 X 和 Y 偏移形成拖尾；前后的残影颜色也可自定义。',
      '预览：图层。可以在主动画上叠放另一个动画，设置自己的强度、叠加或循环；图层只改变它有动画的属性。“保持上一动画”会在预览交叉淡入淡出时，让新动画没有关键帧的属性留在旧动画的位置。',
      '动画工具：“整体移到上一个／下一个”（同一条时间轴上选中的关键帧一起移动并保持彼此差值）和“暂存／交换”（把部分关键帧的数值存起来，与关键帧交换，再换回来）。在摄影表中按住 Ctrl+Shift 拖动选中的关键帧，可缩放整个选区的时间。',
      '皮肤：“固定”可在切换到其他皮肤时仍显示该皮肤；“带选项复制”可指定名称并选择要一并复制的内容（骨骼和约束、动画关键帧、链接网格）。PgUp / PgDn 可在做过的选择之间前后切换。',
      '查找和替换也可以重命名图片（使用这些图片的附件会跟着改名），并可限定在选中对象或当前皮肤内。',
      '视图：吸附到整像素、缩略总览图（角落显示整个骨架，并用方框标出视口当前区域，单击或拖动即可移动过去）、设置中的像素网格和显示 FPS，以及单根骨骼的“屏幕上显示名称”开关。数值框还可以输入 × ÷ 和真正的减号。',
    ],
  },
  {
    version: '0.53',
    date: '2026-11-19',
    en: [
      "A table of Spine's features against ours (docs/SPINE_PARITY.md), made from Spine's own user guide, and the gaps it showed that were worth closing.",
      'Find and replace in names (the arrows button next to the Hierarchy filter): bones, slots, skins, events, constraints and animations, with regular expressions, match case and a count of what would change; one step of the history. The filter itself takes * ? wildcards and /regex/.',
      "Graph: an Automatic curve (smooth through the neighbours, never past a key's value) and a Flat one in the interpolation menu. Animation tools: Favor (move the selected keys toward the key before, after, the mean of both, or the setup pose) and Scale time (stretch the selected keys in time).",
      "Transform constraint: Match to current pose sets the offsets so the constraint changes nothing in the Setup pose. Setup mode: Keep children and Keep images (Spine's Compensation) in the bone's Transform section. Playback: By frames shows the pose at the start of each frame.",
      'Export: premultiplied alpha pages, square pages, sizes in multiples of four, identical pictures sharing one place (alias), clean up animations on export. Animation tab: APNG and JPEG frames. The atlas options work in the command line too.',
      'Import: Import Spine data as a new skeleton (into the open project), Unpack an atlas into pictures (trimmed borders and turned regions restored), and the command line gets import, unpack and clean. Metrics: timelines, clipping polygons and the area of the textures.',
    ],
    zh: [
      '新增一份 Spine 功能与我们的逐项对照表（docs/SPINE_PARITY.md），依据 Spine 官方用户指南整理，并补齐了其中值得补上的差距。',
      '按名称查找和替换（层级树筛选框旁的箭头按钮）：支持骨骼、插槽、皮肤、事件、约束和动画，支持正则表达式、区分大小写，并统计将修改的数量；算一步历史记录。筛选框本身也支持 * ? 通配符和 /regex/。',
      '曲线图：插值菜单中新增“自动”曲线（平滑经过相邻关键帧，且不超过关键帧的数值）和“平坦”曲线。动画工具：“倾向”（把选中的关键帧移向前一个、后一个、两者平均值或装配姿势）和“缩放时间”（在时间上拉伸选中的关键帧）。',
      '变换约束：“匹配当前姿势”会设置偏移量，使约束在装配姿势下不产生任何变化。装配模式：骨骼的变换分区中新增“保持子级”和“保持图片”（对应 Spine 的补偿）。播放：“按帧”会在每帧开始时显示姿势。',
      '导出：预乘 Alpha 页面、正方形页面、四的倍数尺寸、相同图片共用一个位置（别名）、导出时清理动画。动画标签页：APNG 和 JPEG 序列帧。这些图集选项在命令行中也可用。',
      '导入：可以把 Spine 数据作为新骨架导入已打开的项目；把图集解包成图片（恢复被裁掉的边框和旋转过的区域）；命令行新增 import、unpack 和 clean。统计：时间轴数量、裁剪多边形和纹理面积。',
    ],
  },
  {
    version: '0.52',
    date: '2026-11-19',
    en: [
      "Layer on top (Animation tools window): pick a second animation, a strength and whether it repeats, and the sum (a breath over a walk) is baked into a new animation, the way a second track with additive blending adds on in a game runtime. The layer moves its own bones, the rest of the first animation stays. Checked against the official runtime's additive track.",
      'Fade pictures (Animation tools window): where an animation changes the picture of the selected slot (a mouth, an eye), the new picture fades in while the old one fades out instead of a hard cut. No runtime fades one attachment into another, so a second slot ("<slot> fade"), drawn right above, carries the old pictures and fades out; both are keyed in the animation and export like any slot.',
      'Save player page (Export window): one HTML file with the skeleton, its pictures and a small player inside. It opens offline in any browser, with animation and skin pickers, play and pause, a time slider, zoom and pan, and a light or dark background. For sending a result to a client.',
    ],
    zh: [
      '叠加图层（动画工具窗口）：选择第二个动画、强度和是否循环，就会把叠加结果（例如走路时叠加呼吸）烘焙成新动画，效果相当于游戏运行时中叠加混合的第二条轨道。图层只改变它自己有动画的骨骼，主动画的其余部分保持不变。已与官方运行时的叠加轨道做过核对。',
      '图片淡入淡出（动画工具窗口）：当动画切换选中插槽的图片（如嘴、眼睛）时，新图片淡入、旧图片淡出，而不是硬切。由于没有运行时支持两个附件之间淡入淡出，系统会在其正上方增加一个辅助插槽（“<插槽名> fade”）承载旧图片并淡出；两者都会在动画中打关键帧，并像普通插槽一样导出。',
      '保存播放器页面（导出窗口）：生成一个 HTML 文件，内置骨架、图片和一个小型播放器。在任何浏览器中离线都能打开，带有动画和皮肤选择、播放暂停、时间滑块、缩放平移以及浅色／深色背景。适合把成果发给客户。',
    ],
  },
  {
    version: '0.51',
    date: '2026-11-19',
    en: [
      "Temporary pivot for the rotate tool: with the rotate tool chosen, the Pivot section of the bone inspector sets a point the selected bones turn about instead of their own origin (pick it in the viewport, type it, or put it on the bone's origin or tip). The bone's origin goes round the point, so a turn about a wrist or a neck is one drag; in Animate mode it keys the rotation and the position together. A ring with a cross marks the pivot while the rotate tool is on.",
      'Reference video (Animation tools window): load a filmed take and it is drawn over the scene, faded (opacity, size, position, and an offset against the animation time, or Start at playhead), kept in step with the playhead: moved to the frame when paused, played along while the animation plays. For tracing the motion. The video stays in the tab: nothing is saved or exported.',
    ],
    zh: [
      '旋转工具的临时轴心：选中旋转工具后，骨骼属性面板的“轴心”分区可以设置选中骨骼围绕的另一个点，代替骨骼自身原点（可在视口中拾取、输入数值，或放到骨骼的原点／末端）。骨骼原点会绕该点旋转，绕手腕或脖子转身一拖即可完成；在动画模式下会同时给旋转和位置打关键帧。开启旋转工具时，轴心以带十字的圆环标出。',
      '参考视频（动画工具窗口）：载入一段实拍视频并半透明地叠在场景上（可调不透明度、大小、位置，以及与动画时间的偏移，或“从播放头开始”），并与播放头保持同步：暂停时停在对应帧，播放时跟着一起播。用于对照描摹动作。视频只保留在当前标签页中，不会被保存或导出。',
    ],
  },
  {
    version: '0.50',
    date: '2026-11-19',
    en: [
      'Sprite sheets: the grid button on a picture in the Images window cuts it into numbered pictures (Cut by columns and rows or by cell size, with a margin and spacing, numbered along the rows or down the columns). The cells at the end of the sheet that are empty are left out, a preview shows the grid, and the frames can go on the scene as one slot that plays them, looped at the frame rate you give from the start of the open animation. All of it is one step of the history.',
      'Animated GIF import (the film button in the Images window; needs a browser that can read GIF frames, such as Chrome or Edge): every frame becomes a picture, the sequence loops at the average delay of the frames.',
      'Sequence thumbnails on the dopesheet: between the keys of a sequence row the pictures that play are drawn in the frame cells (with the frame number when there is room), so you can see which frame is where. It follows the same rules as the player, modes and delays included.',
    ],
    zh: [
      '雪碧图：图片窗口中图片上的网格按钮可以把一张图切成带编号的多张图片（可按行列数或单元格大小切分，可设边距和间距，按行或按列编号）。序列末尾的空白单元格会被跳过，预览会显示网格；这些帧可以作为单个插槽放到场景中按你设定的帧率循环播放，并在当前动画开始时播放。全部操作算一步历史记录。',
      '导入动态 GIF（图片窗口中的胶片按钮；需要能读取 GIF 帧的浏览器，如 Chrome 或 Edge）：每一帧变成一张图片，序列按各帧的平均延迟循环播放。',
      '摄影表中的序列帧缩略图：序列行的关键帧之间会在帧格中画出会播放的图片（空间足够时带帧号），一眼看出哪一帧在什么时候出现。显示规则与播放器一致，包括模式和延迟。',
    ],
  },
  {
    version: '0.49',
    date: '2026-11-19',
    en: [
      "Skin from pictures (Skins window → the folder button): pictures named like an attachment with a prefix in front (arctic/head, arctic-head, arctic_head) become the pictures of that attachment in the skin arctic. A region gets a region with the picture's size, a mesh gets a linked mesh that keeps its shape, weights and deform. The window suggests the prefixes your pictures make up, or type one and see how many attachments get a picture. A skin of that name that already exists gets the new pictures added; it is one step of the history. A mesh whose new picture has another size is reported.",
    ],
    zh: [
      '从图片生成皮肤（皮肤窗口 → 文件夹按钮）：名称是一个附件名加上前缀的图片（arctic/head、arctic-head、arctic_head）会成为皮肤 arctic 中该附件的图片。区域附件会得到按新图片尺寸的区域，网格会得到保留形状、权重和变形的链接网格。窗口会列出图片中出现的前缀供选择，也可以输入前缀并预览有多少附件会得到图片。同名皮肤已存在时会追加新图片；算一步历史记录。新图片尺寸不同的网格会给出提示。',
    ],
  },
  {
    version: '0.48',
    date: '2026-11-19',
    en: [
      'Undo now brings back the old pixels of a replaced picture (Replace image, Update from PSD), not only its size; Redo puts the new ones back, and the History window jumps through such steps the same way. A same-size repaint is a step of its own.',
      'Weight brush Strength curve: Even (the slider as before), Fine (10% paints 1%, for careful touch-ups) or Bold (10% paints about 32%, for quick strong strokes).',
    ],
    zh: [
      '撤销现在会恢复被替换图片（替换图片、从 PSD 更新）的旧像素，而不仅仅是尺寸；重做会换回新像素，历史记录窗口也可以同样地在这些步骤间跳转。同尺寸的重绘也算单独一步。',
      '权重画笔的强度曲线：均匀（与原来的滑块一致）、细腻（10% 只涂 1%，适合精细修补）或粗犷（10% 约涂 32%，适合快速大幅涂抹）。',
    ],
  },
  {
    version: '0.47',
    date: '2026-11-19',
    en: [
      "Checkpoints (History window → Checkpoints): mark the skeleton as it is now, then compare. A violet ghost of the checkpoint's pose (the same animation at the same time) is drawn under the current one, and the list shows what changed since: bones, slots, skins, constraints, events and animations added, removed or changed, with the number of keys. One click goes back to a checkpoint (one step of the history, so Undo brings the work back). They are kept until the project is closed.",
      'Constraint effects (Inspector, for a bone that a constraint moves): the pose the animation gives the bone, what each IK, transform or path constraint adds to it in the order they run (turn, move, scale, shear), and the result. Physics is left out: it depends on the time before.',
    ],
    zh: [
      '检查点（历史记录窗口 → 检查点）：把骨架当前状态标记为检查点，之后可以对比。当前姿势下方会画一个紫色残影表示检查点的姿势（同一动画、同一时刻），列表显示自此以来的变化：新增、删除或修改的骨骼、插槽、皮肤、约束、事件和动画，以及关键帧数量。单击即可回到某个检查点（算一步历史记录，所以撤销可以找回工作内容）。检查点保留到项目关闭。',
      '约束效果（属性面板，针对被约束移动的骨骼）：显示动画给骨骼的姿势、每个 IK、变换或路径约束按执行顺序叠加到它上面的变化（旋转、位移、缩放、斜切）以及最终结果。物理不包含在内，因为它取决于之前的时间。',
    ],
  },
  {
    version: '0.46',
    date: '2026-11-19',
    en: [
      "Constraint arrows (View → Constraint arrows): an arrow from what drives each constraint (an IK target, a transform source, a slider's bone) to every bone it moves, labelled with the name and strength; paths and physics get a ring on their bones. Select a bone or a constraint and only the ones that touch it stay bright, the rest fade.",
      'Weight brush Fade: soft (as before), linear, smooth or sharp falloff inside the feather zone, for a gentler or harder paint.',
      'Soft selection also works for the vertices of clipping polygons and bounding boxes; the Soft controls moved into one place that both inspectors share.',
    ],
    zh: [
      '约束指示箭头（视图 → 约束指示箭头）：从每个约束的驱动对象（IK 目标、变换源、滑块的骨骼）指向它影响的每根骨骼画箭头，并标注名称和强度；路径和物理约束在影响的骨骼上画圆环。选中某根骨骼或某个约束时，只有与它相关的箭头保持高亮，其余变淡。',
      '权重画笔的衰减：羽毛区内可选择柔和（与原来一致）、线性、平滑或锐利的衰减，让涂抹更轻柔或更硬朗。',
      '柔和选择也支持裁剪多边形和包围盒的顶点；“柔和”控件合并到两处属性面板共用的一组控件中。',
    ],
  },
  {
    version: '0.45',
    date: '2026-11-19',
    en: [
      'Soft selection (Mesh tool → Soft): dragging the selected vertices also pulls the ones near them, less and less with the distance. Radius and falloff (smooth, linear, sharp) are in the Inspector; the vertices that follow are tinted by how much. It works in Setup and for deform keys in Animate; one drag is one undo step.',
      "Skins together: the layers button on a skin row of the Skins window shows that skin together with the chosen one, as the runtime does with several skins worn at once (a later skin replaces the earlier one's attachment, the bones and constraints of all of them are active). A preview only: the export does not change. Deform keys go to the skin the mesh comes from.",
      'Bake: when a path constraint has no path on some frames (the slot shows a mesh, nothing, or an attachment key turns it off), the bake says which one: its bones keep the pose of the last frame that solved, the same as in the official runtime, and a local pose cannot carry that.',
    ],
    zh: [
      '柔和选择（网格工具 → 柔和）：拖动选中的顶点时会带动附近的顶点，距离越远影响越小。半径和衰减方式（平滑、线性、锐利）在属性面板中设置；受影响的顶点按影响程度着色。在装配模式下作用于形状，在动画模式下作用于变形关键帧；一次拖动算一步撤销。',
      '同时显示多个皮肤：皮肤窗口中皮肤行上的图层按钮会让该皮肤与当前皮肤一起显示，与运行时同时穿戴多个皮肤的效果一致（后面的皮肤会替换前面皮肤的同名附件，所有皮肤的骨骼和约束都生效）。仅用于预览，不影响导出。变形关键帧归网格所在的皮肤。',
      '烘焙：当路径约束在某些帧没有路径（插槽显示网格、不显示内容，或附件关键帧关闭了路径）时，烘焙会指出具体原因：其骨骼保持最后一个能求解的帧的姿势，与官方运行时一致，而局部姿势无法保存这一状态。',
    ],
  },
  {
    version: '0.44',
    date: '2026-11-19',
    en: [
      'Constraint presets: the Presets menu at the top of every constraint keeps its settings under a name (the spring of a physics constraint, the stiffness of an IK, the modes of a path) and puts them on another constraint of the same kind in one undo step. What the constraint points at is not kept, so a preset fits any rig. The library is yours, in the browser, for every project.',
      'Selection sets: under the Hierarchy filter, + keeps the selected bones under a name; one click selects them again, Shift+click adds them or takes them out. They are saved with the skeleton and are not exported. A rename does not break a set.',
      'Micro-move: Alt + the arrow keys move the selected bones by a unit in the scene (Shift: ten); with keys selected in the timeline, ← → move the keys by a frame and ↑ ↓ change their values.',
      'Saved layouts: Windows → Save layout as… keeps the open windows and their sizes under a name; the saved layouts are in the Windows menu and the command palette.',
      'Reference (Animation tools): another animation, or the setup pose, drawn faded green under the pose you edit, at the same time, to compare a frame with it. Nothing of it is saved or exported.',
    ],
    zh: [
      '约束预设：每个约束顶部的预设菜单可以把它当前的设置（物理约束的弹簧参数、IK 的刚度、路径的模式等）以名称保存，并可一步应用到另一个同类约束（算一步撤销）。约束指向的对象不会被保存，因此预设适用于任意绑定。预设库保存在浏览器中，适用于所有项目。',
      '选择集：层级树筛选框下方的 + 按钮可以把选中的骨骼按名称保存；单击即可重新选中，Shift+单击可加入或移出。选择集会随骨架保存，但不会导出。重命名不会破坏选择集。',
      '微移：Alt + 方向键把选中的骨骼按场景单位移动一格（加 Shift 为十格）；在时间轴中选中关键帧时，← → 按帧移动关键帧，↑ ↓ 修改其数值。',
      '保存布局：窗口 → 另存布局… 可以把当前打开的窗口及其大小按名称保存；保存的布局会出现在窗口菜单和命令面板中。',
      '参考（动画工具）：把另一个动画或装配姿势以半透明绿色画在正在编辑的姿势下方，按同一时刻对齐，便于逐帧对比。参考内容不会被保存或导出。',
    ],
  },
  {
    version: '0.43',
    date: '2026-11-19',
    en: [
      'Rotation limit: a bone can be kept inside a sector of angles (Inspector → Rotation limit). The sector is drawn in the scene; the bone follows a control bone and stops at the ends of the sector. It is a Spine 4.3 transform constraint with a clamp, so it exports and plays in every runtime. Rotating or keying the limited bone goes to the control bone, so dragging past the sector keeps turning the control and the bone follows as soon as it is back.',
      'Chain curve (Inspector, for a tail or a spine): spread one physics value (strength, damping, inertia, mass, mix, wind, gravity) over the bones of a chain along a curve instead of typing it bone by bone. Missing physics constraints are created.',
      'Tween (Animation tools): a slider that puts the selected bones between the keys before and after the playhead (0% previous key, 100% next, beyond that overshoots) and keys them there; one drag is one undo step.',
      'Mute: a speaker button on a bone, slot or constraint row of the timeline plays the animation without those keys, to compare with and without. The keys stay and the export does not change. The zoom button falls back to the loop range when no keys are selected. Pasting a key that repeats the value already there keeps the curve that was drawn on it.',
    ],
    zh: [
      '旋转限制：可以把骨骼限制在一个角度扇区内（属性面板 → 旋转限制）。扇区会画在场景中；骨骼跟随控制骨骼移动，到达扇区边界就停住。它本质上是一个带限制的 Spine 4.3 变换约束，因此能正常导出并在所有运行时中播放。旋转或给受限骨骼打关键帧会作用于控制骨骼，所以拖动超出扇区时会继续转动控制骨骼，一旦回到扇区内骨骼就跟着回来。',
      '链曲线（属性面板，适用于尾巴或脊柱）：沿一条曲线把一个物理参数（强度、阻尼、惯性、质量、混合、风力、重力）分配到整条骨骼链上，不用逐根输入。缺少的物理约束会自动创建。',
      '补间（动画工具）：用滑块把选中的骨骼放到播放头前后两个关键帧之间的位置（0% 为前一个关键帧，100% 为后一个，超过 100% 会过冲）并在该处打关键帧；一次拖动算一步撤销。',
      '静音：时间轴中骨骼、插槽或约束行上的喇叭按钮可以在播放时忽略这些关键帧，方便对比有无它们的效果。关键帧保留，导出不受影响。没有选中关键帧时，缩放按钮会退回到循环范围。粘贴数值与已有值相同的关键帧时，会保留该处已画好的曲线。',
    ],
  },
  {
    version: '0.42',
    date: '2026-11-19',
    en: [
      'Timeline markers: flags with a name, a colour and a note (Animation tools → Markers, or the command palette). They show on the ruler and as a faint line down the keys; double-click one to edit it. Split at markers cuts the animation into one clip per stretch, each clip moving exactly like the original did there.',
      "Animation tools: Wiggle (random noise on the selected keys' timelines, with a seed so it is repeatable), Mirror a half cycle (animate one step, get the whole cycle with left and right swapped, as a new animation), Foot slide (finds where a planted foot drags along the ground), Hide bones without keys.",
      'Split bone can now share the weights of the meshes that follow the bone: each vertex goes to the part it lies on, or blends smoothly around each cut, and the deform keys follow. Splitting the first bone of an IK chain nested is refused with a note (the second bone would leave the first one).',
      'Export: the mix table (crossfade times between animations) is written as <name>.mixes.json next to the skeleton, in the editor and with the command line (--no-mixes leaves it out). The export dialog can copy its settings as text.',
      "Draw order list: slots of a draw order folder that sit next to each other are grouped under the folder's name and can be folded. Dropping a folder of numbered pictures (frame01 …) on the scene makes one slot with a sequence for each series. Update from PSD ignores the shift a bigger canvas gives every layer. The event waveform shows on the events row of the dopesheet when the sound is loaded. The Preview can open in a window of its own.",
    ],
    zh: [
      '时间轴标记：带名称、颜色和备注的旗标（动画工具 → 标记，或命令面板）。它们显示在标尺上，并在关键帧区域拉出一条淡淡的竖线；双击可以编辑。按标记拆分会把动画按各段切成多个片段，每个片段的动作与原动画对应时间段完全一致。',
      '动画工具：抖动（给选中关键帧所在的时间轴加入随机噪声，带种子以便重复）、镜像半个循环（做一步动画，得到左右互换的完整循环新动画）、脚底打滑（找出着地的脚在地面上滑动的区段）、隐藏没有关键帧的骨骼。',
      '拆分骨骼现在可以共享跟随该骨骼的网格权重：每个顶点归到它所在的部分，或在切口附近平滑混合，变形关键帧也会跟着调整。对 IK 链的第一根骨骼进行嵌套拆分会被拒绝并给出提示（第二根骨骼会离开第一根）。',
      '导出：混合表（动画之间的交叉淡入时间）会在骨架旁写出为 <name>.mixes.json，编辑器和命令行都会生成（--no-mixes 可省略）。导出窗口还可以把当前设置复制为文本。',
      '绘制顺序列表：同一绘制顺序文件夹中相邻的插槽会归到文件夹名称下，可以折叠。把装有编号图片（frame01 …）的文件夹拖到场景中，每一组序列会生成一个带序列的插槽。从 PSD 更新会忽略画布变大给各图层带来的偏移。载入声音后，事件波形会显示在摄影表的事件行上。预览可以打开为独立窗口。',
    ],
  },
  {
    version: '0.41',
    date: '2026-11-18',
    en: [
      "Split X / Y keys (Spine's translateX / translateY, scaleX / scaleY, shearX / shearY): in Animate mode the Inspector has a Split X / Y switch for position, scale and shear (also in the timeline menu and the command palette). A split channel keeps its keys but has one timeline per axis, each with its own key times and curves; auto-key and the Key buttons then key only the axis you change. Merging joins the axes again. The solver, JSON and binary export and import all handle them and are checked against the official runtime; before, a Spine file with split timelines lost the second axis on import.",
      'Key dialog: double-click a key in the dopesheet (or right-click → Edit key…, or the command palette) to type its frame, its values, its interpolation and the bezier handles of its curve.',
    ],
    zh: [
      '拆分 X／Y 关键帧（对应 Spine 的 translateX / translateY、scaleX / scaleY、shearX / shearY）：动画模式下，属性面板的位置、缩放和斜切都有“拆分 X／Y”开关（时间轴菜单和命令面板中也有）。拆分后的通道保留原有键，但每个轴各有一条时间轴，各自拥有不同的关键帧时间和曲线；自动打帧和打帧按钮随后只作用于你修改的那个轴。合并会把两个轴重新合在一起。求解器以及 JSON、二进制导出和导入都支持拆分时间轴，并已与官方运行时核对；以前导入带拆分时间轴的 Spine 文件会丢掉第二个轴。',
      '关键帧对话框：在摄影表中双击关键帧（或右键 → 编辑关键帧…，或使用命令面板）可以直接输入帧号、数值、插值方式以及曲线的贝塞尔手柄。',
    ],
  },
  {
    version: '0.40',
    date: '2026-11-18',
    en: [
      'Several skeletons in one project: at the top of the Hierarchy pick the skeleton to edit, add an empty one, duplicate or delete the edited one. The pictures are shared (an image another skeleton shows counts as used, a rename follows into all of them); the pose library and the mix table belong to each skeleton. Export has a Skeleton choice (the edited one, any, or all in one ZIP, a folder each); the command line writes a file for every skeleton (--skeleton picks one).',
      'Key Edited (K): keys only the channels you changed since the last key, for example only the rotation after you turned a bone; with nothing pending it keys everything of the selected bones. Ctrl+Shift+L always keys all channels (Key Shown in Spine).',
      'Floating windows (Windows → Floating: Slot color, Mesh tools, Weights): the same controls as in the Inspector in windows that hover over the viewport, can be dragged and stay where you leave them. While one is open the Inspector does not repeat its controls.',
      'Backups (History window, Backups): the editor keeps copies of the project in the browser, every five minutes of work, before you open another file or start a new project, and when you press Back up now. Restore brings one back (what was open is backed up first), the trash button deletes one.',
      'Command line: export --atlas packs the pictures into the atlas and PNG pages with the same packer as the editor (--max-size, --padding, --no-pot, --trim, --rotate, --filter, and --scale for smaller pictures). PNG only; other picture formats are left out with a note.',
      'Fixed: the atlas packer could make a page bigger than the page size limit when there were many pictures; the deform keys of a linked mesh that has its own deform no longer break when the weights of its source change.',
    ],
    zh: [
      '一个项目支持多个骨架：在层级树顶部可以选择要编辑的骨架，添加空骨架，复制或删除当前编辑的骨架。图片是共享的（被其他骨架显示的图片算作已使用，重命名会同步到所有骨架）；姿势库和混合表属于各个骨架。导出新增“骨架”选项（当前编辑的、任意一个，或全部打成一个 ZIP，每个骨架一个文件夹）；命令行会为每个骨架写出文件（--skeleton 可指定其中一个）。',
      '为改动项打关键帧（K）：只给自上一个关键帧以来改动过的通道打关键帧，例如转动骨骼后只给旋转打帧；没有待打的改动时，则给选中骨骼的所有通道打帧。Ctrl+Shift+L 始终给全部通道打帧（对应 Spine 的“为显示项打关键帧”）。',
      '浮动窗口（窗口 → 浮动：插槽颜色、网格工具、权重）：把属性面板中相同的控件做成悬浮在视口上的窗口，可以拖动并停在任意位置。打开浮动窗口时，属性面板不再重复显示这些控件。',
      '备份（历史记录窗口，备份页）：编辑器会在浏览器中保存项目副本：每工作五分钟保存一次，在打开其他文件或新建项目之前也保存，按“立即备份”也会保存。“恢复”会还原某个备份（当前打开的内容会先备份），垃圾桶按钮删除备份。',
      '命令行：export --atlas 使用与编辑器相同的打包器把图片打包成图集和 PNG 页面（支持 --max-size、--padding、--no-pot、--trim、--rotate、--filter，以及用于缩小图片的 --scale）。仅支持 PNG；其他图片格式会被跳过并给出提示。',
      '修复：图片较多时，图集打包器可能生成超过页面尺寸上限的页面；自身带有变形的链接网格，在源网格权重变化时其变形关键帧不再损坏。',
    ],
  },
  {
    version: '0.39',
    date: '2026-11-17',
    en: [
      'Draw order folders (new in Spine 4.3): put slots into a folder (Inspector, slot, Folder) and the draw order of the folder is keyed on its own. In Animate mode, dragging a slot of a folder in the Hierarchy keys the folder only: its slots swap places among the seats they hold, the other slots stay where they are. Every folder with keys gets its own row in the dopesheet. Export (JSON and binary) and import of Spine files with draw order folders work and are checked against the official runtime; before, imported folder timelines were dropped.',
    ],
    zh: [
      '绘制顺序文件夹（Spine 4.3 新增）：把插槽放进文件夹（属性面板 → 插槽 → 文件夹）后，文件夹的绘制顺序可以单独打关键帧。在动画模式下，在层级树中拖动文件夹内的插槽只会给文件夹打关键帧：文件夹内的插槽在它们占据的位置之间互换，其他插槽保持不动。每个有关键帧的文件夹在摄影表中都有自己的行。带绘制顺序文件夹的 Spine 文件可以正常导出（JSON 和二进制）和导入，并已与官方运行时核对；以前导入时文件夹时间轴会被丢弃。',
    ],
  },
  {
    version: '0.38',
    date: '2026-11-17',
    en: [
      'Command line: `npm run cli -- export project.bone2d out/` writes the Spine 4.3 skeleton data (JSON or binary, scale, pretty, without editor-only data) and the pictures of the project without opening the editor, for a build step or CI; `info` counts what a project holds, `check` lists what is damaged (exit code 1). The atlas is still packed by the editor.',
    ],
    zh: [
      '命令行：`npm run cli -- export project.bone2d out/` 无需打开编辑器即可写出项目的 Spine 4.3 骨架数据（JSON 或二进制，可设缩放、格式化，不含编辑器专用数据）和图片，适合构建步骤或 CI；`info` 统计项目包含的内容，`check` 列出损坏之处（退出码 1）。图集仍由编辑器打包。',
    ],
  },
  {
    version: '0.37',
    date: '2026-11-17',
    en: [
      'Preview window (Windows → Preview): a small view of its own that plays an animation the way a game would. Choose an animation, loop, speed, pause; when you change to another animation the bones crossfade over the mix time. The mix table sits right there: a default time and times for single pairs of animations (saved in the project, not part of the Spine export, because Spine keeps it in the runtime code). Events that fire show up as chips; load sound files with the speaker button and an event plays the file with the name of its sound.',
      'Mesh view buttons (Inspector, Mesh, with the Edit mesh or Weights tool on): Wireframe hides the triangle edges, Dim darkens everything outside the mesh, Isolate hides it, Freeze lets you select vertices without dragging them.',
    ],
    zh: [
      '预览窗口（窗口 → 预览）：一个独立的小视图，按游戏中的方式播放动画。可以选择动画、循环、速度、暂停；切换到另一个动画时，骨骼会按混合时间交叉淡入。混合表就在窗口里：可以设置默认时间和单个动画对之间的时间（保存在项目中，不属于 Spine 导出，因为 Spine 把它放在运行时代码里）。触发的事件会以标签显示；用喇叭按钮载入声音文件后，事件会播放与其声音名称对应的文件。',
      '网格显示按钮（属性面板 → 网格，在使用编辑网格或权重工具时）：线框会隐藏三角形边，变暗会把网格外的内容压暗，隔离会隐藏网格外的内容，冻结后可以选择顶点但不会拖动它们。',
    ],
  },
  {
    version: '0.36',
    date: '2026-11-17',
    en: [
      'Mesh edges like in Spine: draw an edge between two vertices (Ctrl+drag from one vertex to another with the mesh tool, or select two vertices and press Edge in the Mesh section; do it again to remove it) and the triangulation never crosses it, so you decide how the mesh bends. Manual edges are orange, the outline is cyan. The outline itself is now always kept as edges, so a concave outline (an L, a tail) no longer gets triangles that cut across it. The edges are saved with the project and written to the JSON and binary export as nonessential data (edges of imported Spine files are not used: the format does not say how their indices count). Vertex edits renumber the edges; Retriangulate and Clear edges rebuild the triangles.',
    ],
    zh: [
      '与 Spine 一致的网格边：可以在两个顶点之间画边（使用网格工具时从一个顶点按住 Ctrl 拖到另一个顶点，或选中两个顶点后按网格分区中的“边”按钮；重复操作即可删除），三角剖分不会穿过这些边，从而由你决定网格如何弯曲。手动边为橙色，轮廓为青色。轮廓本身现在始终作为边保留，因此凹形轮廓（L 形、尾巴）不会再被三角形横穿。边随项目保存，并作为非必要数据写入 JSON 和二进制导出（导入的 Spine 文件中的边不会被采用：该格式没有说明其索引如何计数）。编辑顶点会重新编号边；重新三角剖分和清除边会重建三角形。',
    ],
  },
  {
    version: '0.35',
    date: '2026-11-17',
    en: [
      'Weights: the list of the bones a mesh follows (Inspector, Weights) shows each bone with its colour, the Lock toggle and a new Remove button. Remove makes the mesh stop following that bone: its weight goes to the other bones of each vertex in proportion, a vertex that followed only that bone goes to the parent bone, the vertices stay where they are. One step in the history.',
    ],
    zh: [
      '权重：网格跟随的骨骼列表（属性面板 → 权重）现在显示每根骨骼的颜色、锁定开关以及新增的“移除”按钮。移除后网格不再跟随该骨骼：它的权重按比例分配给每个顶点的其他骨骼，只跟随该骨骼的顶点改由父骨骼影响，顶点位置保持不变。算一步历史记录。',
    ],
  },
  {
    version: '0.34',
    date: '2026-11-17',
    en: [
      'Weights view like in Spine: Pies draws a pie chart of the weights on every vertex while the Weights tool is on (the selected vertices larger), Overlay fills the mesh with the colours of its bones instead of the brush-bone heat map, Selected limits the pies to the selected vertices and the vertices weighted to selected bones and shows the other bones black in the overlay. Every bone keeps its own colour.',
    ],
    zh: [
      '与 Spine 一致的权重视图：开启权重工具时，“饼图”会在每个顶点上绘制权重饼图（选中的顶点更大）；“叠加”用骨骼颜色填充网格，代替画笔骨骼的热力图；“已选”把饼图限制在选中的顶点以及权重落在选中骨骼上的顶点，并在叠加视图中把其他骨骼显示为黑色。每根骨骼保留自己的颜色。',
    ],
  },
  {
    version: '0.33',
    date: '2026-11-17',
    en: [
      'Weights: Update bindings (after you moved bones in the setup pose, the stored bind positions are stale and weight edits shift the vertices; this makes the bind pose the pose the bones have now, the mesh does not move) and Weld (this mesh takes the weights of another weighted mesh where it lies over it, blended by position; both need the same two or more bones; Overlapping limits it to the vertices over the other mesh, All gives the vertices outside the weights of the nearest triangle). Both work on the selected vertices when some are selected, each is one step in the history.',
    ],
    zh: [
      '权重：“更新绑定”（在装配姿势下移动骨骼后，保存的绑定位置会过时，编辑权重会导致顶点偏移；此操作把当前骨骼姿势设为绑定姿势，网格不会移动）和“焊接”（网格在覆盖另一张加权网格的区域继承其权重，按位置混合；两者都需要相同的两根或更多骨骼；“重叠”只作用于位于另一网格上的顶点，“全部”会让网格外的顶点取最近三角形的权重）。选中部分顶点时，两者都只作用于选中的顶点，各算一步历史记录。',
    ],
  },
  {
    version: '0.32',
    date: '2026-11-17',
    en: [
      'Weights: Lock (a locked bone keeps its weights while you paint, the others share what is left), Feather on the brush (how much of its size fades out: 100% from the centre, 0% a hard edge), Copy weights and Paste weights between the same number of selected vertices.',
      'Fixed: pasting two-colour (dark colour) keys onto a slot without a dark colour left the curve of the dark channels in the plain colour key; the document then needed repair. Found by the fuzz test.',
    ],
    zh: [
      '权重：锁定（锁定后的骨骼在涂抹时保持权重，其余骨骼分配剩余权重）、画笔的羽化（画笔尺寸内衰减的比例：100% 从中心开始衰减，0% 为硬边）、在相同数量的选中顶点之间复制权重和粘贴权重。',
      '修复：把双色（暗色）关键帧粘贴到没有暗色的插槽上时，暗色通道的曲线会残留在普通颜色关键帧中，导致文档之后需要修复。由模糊测试发现。',
    ],
  },
  {
    version: '0.31',
    date: '2026-11-17',
    en: [
      'Weights, closer to Spine: Auto, Smooth and Prune now work only on the selected vertices when some are selected (select them with the mesh tool, M; with none selected they work on the whole mesh). Prune has its own settings: the most bones a vertex may keep and the weight below which an influence is removed. New Swap: two bones exchange their weights on the selected vertices or the whole mesh, the vertices stay where they are. Each is one step in the history.',
    ],
    zh: [
      '权重更接近 Spine：选中部分顶点时，“自动”“平滑”和“清理”只作用于选中的顶点（用网格工具 M 选择顶点；未选中时作用于整张网格）。“清理”有独立设置：每个顶点最多保留的骨骼数以及移除影响的最低权重。新增“交换”：两根骨骼在选中顶点或整张网格上互换权重，顶点位置保持不变。每项操作各算一步历史记录。',
    ],
  },
  {
    version: '0.30',
    date: '2026-11-17',
    en: [
      'Split bone (Inspector, Split section, in Setup mode): cuts the selected bone into 2 to 32 shorter bones along its length. Nested makes a chain (every new bone is a child of the one before: tails, spines, tentacles), without it the parts stand side by side under the parent of the bone. Fibonacci makes each part shorter than the one before (5 3 2 1 1), otherwise the lengths are equal. The original keeps its name, slots, weights and keys and becomes the first part. In a chain the children of the bone move to the part they sit on, so a hand at the end of a forearm follows the last part. One step in the history.',
    ],
    zh: [
      '拆分骨骼（属性面板 → 拆分分区，装配模式下）：把选中的骨骼沿长度切成 2 到 32 根较短的骨骼。“嵌套”会形成一条链（每根新骨骼是前一根的子级，适用于尾巴、脊柱、触手），不勾选时各段并排挂在原骨骼的父级下。“斐波那契”让每一段都比前一段短（5 3 2 1 1），否则各段等长。原骨骼保留名称、插槽、权重和关键帧，成为第一段。形成链时，原骨骼的子级会移到它们所在的那一段上，所以前臂末端的手会跟随最后一段。算一步历史记录。',
    ],
  },
  {
    version: '0.29',
    date: '2026-11-17',
    en: [
      'Set Parent (Shift+P, Edit menu, command palette): select bones (or a slot), start it, then click the new parent bone in the viewport or in the tree. The bones stay where they are, a selected slot moves to the clicked bone, the whole change is one step in the history, Esc or a click on nothing cancels. In Spine it is the P key; here P is the Point tool, so the key is Shift+P (and can be moved in Settings).',
    ],
    zh: [
      '设置父级（Shift+P、编辑菜单、命令面板）：选中骨骼（或插槽）后启动该命令，再在视口或层级树中单击新的父骨骼。骨骼位置保持不变，选中的插槽会移到所单击的骨骼上，整个修改算一步历史记录，按 Esc 或单击空白处取消。Spine 中使用 P 键；这里 P 是点工具，所以改为 Shift+P（可在设置中修改）。',
    ],
  },
  {
    version: '0.28',
    date: '2026-11-17',
    en: [
      'Folders of images: drop a folder onto the Images window or the viewport (or use the new folder button of the Images window) and every picture in it is imported, subfolders included. The folders stay: "hero/arm/upper.png" is the picture "hero/arm/upper", shown in a folder of the Images window. Numbered files come in the natural order (frame2 before frame10). A whole folder is one step in the history. A folder dropped on the viewport only fills the Images window, it does not put a hundred slots on the scene.',
    ],
    zh: [
      '图片文件夹：把文件夹拖到图片窗口或视口（或使用图片窗口新增的文件夹按钮），其中的所有图片（包括子文件夹）都会导入。文件夹结构会保留：`hero/arm/upper.png` 成为图片 `hero/arm/upper`，显示在图片窗口的文件夹中。编号文件按自然顺序排列（frame2 在 frame10 之前）。整个文件夹算一步历史记录。拖到视口的文件夹只会导入图片窗口，不会在场景里生成上百个插槽。',
    ],
  },
  {
    version: '0.27',
    date: '2026-11-17',
    en: [
      'Update from PSD: the artist repaints the Photoshop file, the rig stays. The new button in the Images window reads a .psd and matches its layers to the pictures by name ("group/layer"): the matched pictures get the new pixels, a region attachment follows the new size and the way the layer moved (and keeps the scale you gave it), meshes keep their shape, a layer the project has not got yet becomes a new slot right above the layer under it in the file, and nothing is removed. One step in the history (the old pixels do not come back with Undo, as with Replace image).',
    ],
    zh: [
      '从 PSD 更新：美术重画了 Photoshop 文件，绑定保持不变。图片窗口中的新按钮会读取 .psd，并按名称（“组/图层”）把图层与图片匹配：匹配到的图片换上新像素，区域附件跟随新的尺寸和图层移动方式（同时保留你设置的缩放），网格保持原有形状，项目中还没有的图层会在文件中它下方的图层之上新建插槽，不会删除任何内容。算一步历史记录（与替换图片一样，撤销不会恢复旧像素）。',
    ],
  },
  {
    version: '0.26',
    date: '2026-11-17',
    en: [
      'Photoshop import: drop a .psd file into the window (or the Images window) and every visible layer becomes a picture and a slot with a region, bottom layer first, so the layer stack is the draw order. Groups become folders ("arm/upper"), layer opacity becomes the slot alpha, multiply / screen / linear dodge become Spine blend modes, hidden layers are skipped. The origin is the middle of the bottom edge of the document. One Undo removes the whole import.',
    ],
    zh: [
      '导入 Photoshop：把 .psd 文件拖到窗口（或图片窗口）中，每个可见图层都会变成一张图片和一个带区域附件的插槽，按从底层到顶层的顺序排列，使图层堆叠顺序就是绘制顺序。组会变成文件夹（“arm/upper”），图层不透明度变成插槽的 alpha，正片叠底、滤色和线性减淡变成 Spine 的混合模式，隐藏图层会被跳过。原点位于文档底边中点。一次撤销即可移除整个导入结果。',
    ],
  },
  {
    version: '0.25',
    date: '2026-11-17',
    en: [
      'Every animation now has its own playback settings: Loop, Ping-pong and the play range (Playback window and the loop button of the timeline). They are saved with the project and not exported, so a walk can loop while a jump plays once, and the range you set on one animation no longer leaks into the others.',
    ],
    zh: [
      '每个动画现在都有自己的播放设置：循环、往返和播放范围（播放窗口及时间轴的循环按钮）。这些设置随项目保存，不会导出，因此走路可以循环而跳跃只播一次，在一个动画上设置的范围也不会再影响其他动画。',
    ],
  },
  {
    version: '0.24',
    date: '2026-11-17',
    en: [
      'Linked meshes: a skin can dress a mesh in another picture and keep its shape, weights and deform. Pick a picture for a mesh in the "In skin" field of the Inspector (with a skin selected) and the skin gets a linked mesh of the same name that follows the mesh of the default skin. The shape of a linked mesh is always the shape of its source (edit the source, every linked mesh follows; the Unlink button cuts one loose), the deform animation of the source moves it too (Share deform), and the file carries the link: Spine JSON and binary files write and read real linkedmesh attachments, also from another slot or skin. Before, a linked mesh of an imported file became an independent copy.',
      'View: Shift+F frames the selected bones (or the bone of the selected slot), Shift+Z sets the zoom to 100% (one scene unit per screen pixel). Both are in the View menu and the command palette, and can be moved in Settings.',
      'Deform: in Animate mode the vertices that the current pose has moved are drawn in orange in the Mesh tool, so it is clear where a deform already is.',
    ],
    zh: [
      '链接网格：皮肤可以给网格换上另一张图片，同时保留形状、权重和变形。选中皮肤后，在属性面板的“皮肤中”字段为网格选择图片，该皮肤就会得到一个同名链接网格，跟随默认皮肤的该网格。链接网格的形状始终取自源网格（编辑源网格，所有链接网格都会跟随；“取消链接”按钮可断开其中一个），源网格的变形动画也会带动它（“共享变形”），并且文件会保留链接关系：Spine JSON 和二进制文件可读写真正的 linkedmesh 附件，包括位于其他插槽或皮肤中的链接网格。以前导入文件中的链接网格会变成独立副本。',
      '视图：Shift+F 聚焦选中的骨骼（或选中插槽所在的骨骼），Shift+Z 把缩放设为 100%（一个场景单位对应一个屏幕像素）。两者都在视图菜单和命令面板中，并可在设置中改键。',
      '变形：动画模式下，使用网格工具时当前姿势移动过的顶点会画成橙色，一眼就能看出哪里已有变形。',
    ],
  },
  {
    version: '0.23',
    date: '2026-11-17',
    en: [
      'Events: click an event in the Hierarchy to open it and set its default Int, Float and Text, and its Sound (the path of the sound file for the engine) with Volume and Balance. A key of the event in an animation can override the volume and balance. Sounds are kept in the Spine export (JSON and binary) and in the import, so Spine projects with sounds no longer lose them; the editor does not play them. Every event key of a sound is written with both numbers, because the official 4.3.13 JSON loader takes the volume of the definition as the default balance.',
      'Pasting colour keys onto another slot: two-colour keys become plain colour keys when the slot has no dark colour.',
    ],
    zh: [
      '事件：在层级树中单击事件即可打开，设置它的默认整数、浮点数和文本，以及声音（引擎用的声音文件路径）、音量和平衡。动画中的事件关键帧可以覆盖音量和平衡。声音会保留在 Spine 导出（JSON 和二进制）和导入中，带声音的 Spine 项目不再丢失它们；编辑器不播放声音。带声音的事件关键帧会同时写出两个数值，因为官方 4.3.13 JSON 加载器会把定义中的音量当作默认平衡值。',
      '把颜色关键帧粘贴到另一个插槽时：如果目标插槽没有暗色，双色关键帧会变成普通颜色关键帧。',
    ],
  },
  {
    version: '0.22',
    date: '2026-11-17',
    en: [
      'Rulers, guides and snapping (View menu, and two buttons in the viewport): rulers along the top and left show the scene units. Drag a guide out of a ruler (from the top one a horizontal line, from the left one a vertical line), drag a guide to move it, drag it back onto its ruler to take it away; Clear guides removes them all. Guides are saved with the project and are not part of the export. Snap puts new bones and moved bones on the grid, and on a guide when one is close.',
    ],
    zh: [
      '标尺、参考线与吸附（视图菜单以及视口中的两个按钮）：顶部和左侧的标尺显示场景单位。可以从标尺拖出参考线（顶部标尺拖出水平线，左侧标尺拖出垂直线），拖动参考线可移动，拖回标尺即可移除，“清除参考线”会移除全部。参考线随项目保存，不参与导出。吸附会让新建和移动的骨骼对齐到网格，靠近参考线时也会对齐到参考线。',
    ],
  },
  {
    version: '0.21',
    date: '2026-11-17',
    en: [
      'Pasting keys: keys copied from one bone go onto the bone that is selected now, so the swing of one arm can be pasted onto the other (select the other bone and press Ctrl+V; several selected bones each get a copy). The same for the keys of one slot. With the same bone selected the keys stay where they were.',
      'Settings: Bone size (50 to 200 percent) and Hints (switch the pop-up hints off).',
    ],
    zh: [
      '粘贴关键帧：从一根骨骼复制的关键帧会粘贴到当前选中的骨骼上，因此可以轻松把一只手臂的摆动粘贴到另一只手臂（选中另一根骨骼按 Ctrl+V；选中多根骨骼时每根都会得到一份副本）。插槽的关键帧同理。选中的仍是原骨骼时，关键帧保持原位。',
      '设置：骨骼大小（50% 到 200%）和提示（关闭弹出提示）。',
    ],
  },
  {
    version: '0.20',
    date: '2026-11-17',
    en: [
      'Sequences: a region or a mesh can show a different picture over time (smoke, fire, a blink drawn frame by frame). Number the pictures (flame01, flame02…), select the image and press Make a sequence in the Inspector: the numbered series is found and the frames are set. In Animate mode key the Mode (hold, once, loop, ping-pong and the backwards versions), the Frame and the Delay; the keys have their own Sequences rows in the dopesheet and move, copy and delete like any key. The Spine export (JSON and binary) and the import (JSON and binary) carry sequences, every frame goes into the atlas, and the tests compare the frame shown at every time with the official Spine 4.3 runtime. The Metrics window warns about missing frames.',
    ],
    zh: [
      '序列帧：区域或网格可以随时间显示不同的图片（烟雾、火焰、逐帧画出的眨眼）。给图片编号（flame01、flame02…），选中图片后在属性面板按“创建序列”，会自动识别编号系列并设置帧。在动画模式下可以为“模式”（保持、一次、循环、往返及各自的反向模式）、“帧”和“延迟”打关键帧；关键帧在摄影表中独占序列行，像普通关键帧一样移动、复制和删除。Spine 导出（JSON 和二进制）与导入（JSON 和二进制）都支持序列帧，每一帧都会打进图集，测试会逐时刻对比显示帧与官方 Spine 4.3 运行时。缺少帧时统计窗口会给出警告。',
    ],
  },
  {
    version: '0.19',
    date: '2026-11-17',
    en: [
      'Close the loop (Animation tools window and the command palette): makes the end of the animation the same as its start, so a walk or an idle repeats without a jump. Every number timeline gets the value of its first key on its last key (or the other way round), and one that ends early gets a key at the end. Works on the selected bones or on the whole animation.',
    ],
    zh: [
      '闭合循环（动画工具窗口和命令面板）：让动画结尾与开头一致，走路或待机动画循环播放时不再跳变。每条数值时间轴都会把最后一个关键帧的数值设为第一个关键帧的数值（也可以反向），提前结束的时间轴会在结尾补一个关键帧。可以作用于选中的骨骼或整个动画。',
    ],
  },
  {
    version: '0.18',
    date: '2026-11-17',
    en: [
      'Texture packer options in the Export window: Strip whitespace (cuts the empty border off pictures, the atlas file records where it was; pictures a mesh uses stay whole), Rotate pictures (a quarter turn on the page when that saves room) and Texture filter (Linear, or Nearest for pixel art). The atlas is read back by the official Spine runtime in the tests, and every point of every region has to land on the right pixel. Export settings are remembered, and Save settings / Load settings keep them in a small JSON file to share with a team.',
    ],
    zh: [
      '导出窗口新增纹理打包选项：去除空白（裁掉图片的空边框，图集文件记录原位置；网格使用的图片保持完整）、旋转图片（能节省空间时在页面中旋转 90 度）和纹理过滤（线性，像素画可选 Nearest）。测试中会用官方 Spine 运行时读回图集，每个区域的每个点都必须落在正确的像素上。导出设置会被记住，“保存设置／载入设置”可把它们保存为一个小 JSON 文件，方便团队共享。',
    ],
  },
  {
    version: '0.17',
    date: '2026-11-17',
    en: [
      'Hierarchy filter: type part of a name to see only the matching bones, slots (also by the name of their images), constraints, skins and events, with the bones above them. Ctrl+H shows everything that was hidden in the viewport, Ctrl+Shift+H hides everything except the selection (a slot, or the bones with their children and slots). Both are in the Edit menu and the command palette, and their keys can be moved in Settings.',
    ],
    zh: [
      '层级树筛选：输入名称的一部分，只显示匹配的骨骼、插槽（也可按图片名称匹配）、约束、皮肤和事件，以及它们上方的骨骼。Ctrl+H 显示视口中所有被隐藏的内容，Ctrl+Shift+H 隐藏除选中项以外的所有内容（一个插槽，或选中的骨骼连同其子级和插槽）。两者都在编辑菜单和命令面板中，并可在设置中改键。',
    ],
  },
  {
    version: '0.16',
    date: '2026-11-17',
    en: [
      'Poses window (Windows menu): a library of poses kept by name (a guard stance, a wave, a hand shape). Press + to keep the pose of the selected bones (all when none is selected); click a pose to put it on the bones. In Setup mode it sets the setup pose, in Animate mode it keys the bones at the playhead. A Blend percentage puts a pose on only part of the way, angles turning the short way round. Rename, replace with the current pose, delete. The library is saved in the project file and is not part of the Spine export.',
    ],
    zh: [
      '姿势窗口（窗口菜单）：按名称保存姿势的姿势库（防御站姿、挥手、手型等）。按 + 保存选中骨骼的姿势（未选中时保存全部）；单击某个姿势即可应用到骨骼上。在装配模式下会设置装配姿势，在动画模式下会在播放头处给骨骼打关键帧。“混合”百分比可以只应用一部分姿势，角度走较短的方向。可以重命名、用当前姿势替换、删除。姿势库保存在项目文件中，不参与 Spine 导出。',
    ],
  },
  {
    version: '0.15',
    date: '2026-11-17',
    en: [
      'Every key of the editor can be moved: Settings → Hotkeys now has a button for each command (Undo, Save, Frame skeleton, Play…), not only the tool letters. Press it, then the new combination (Ctrl, Alt, Shift and a key, F-keys, Tab, Space). A combination that another command, a tool letter or the browser already has is refused with the name of the owner; Reset puts the default back. The tooltips, menus, shortcuts window and command palette show the keys as you set them.',
    ],
    zh: [
      '编辑器中的每个快捷键都可以修改：设置 → 快捷键现在为每条命令（撤销、保存、聚焦骨架、播放…）都提供了按钮，不再局限于工具字母键。按下按钮后再按新的组合键（Ctrl、Alt、Shift 加一个键，或功能键、Tab、空格）。如果组合键已被其他命令、工具字母或浏览器占用，会拒绝并说明占用者；重置可恢复默认值。悬停提示、菜单、快捷键窗口和命令面板都会显示你设置的按键。',
    ],
  },
  {
    version: '0.14',
    date: '2026-11-17',
    en: [
      'Animation tools window (Windows menu). Simplify keys takes out the keys a curve does not need, within a tolerance you scale; it shows how many can go before you press the button. Bake constraints writes what IK, transform, path, physics and sliders do into plain bone keys of a new animation (every frame or every N-th, optionally simplified, constraints switched off in the copy), so the motion plays the same where a game runtime has no such constraint. Checked frame by frame in the random-session tests.',
      'The one difference from the official runtime that the random-session tests could not explain turned out to be the test reading a bone on the 0/360 wrap before a slider moved it; the test now knows about that, the editor needed no change.',
    ],
    zh: [
      '动画工具窗口（窗口菜单）。“简化关键帧”会在可调的容差范围内去掉曲线不需要的关键帧，按按钮前会先显示可去掉的数量。“烘焙约束”会把 IK、变换、路径、物理和滑块的效果写成新动画里的普通骨骼关键帧（可每帧或每隔 N 帧，可选简化，副本中关闭约束），这样在没有这些约束的游戏运行时中也能播放同样的动作。已在随机会话测试中逐帧核对。',
      '随机会话测试曾有一处与官方运行时的差异无法解释，最后发现是测试在滑块移动之前读取了处于 0／360 度环绕点上的骨骼；测试已修正，编辑器无需改动。',
    ],
  },
  {
    version: '0.13',
    date: '2026-11-17',
    en: [
      'Motion trails (View menu, or the route button in the top bar): the path that the selected bones travel in the animation, cool before the playhead and warm after it, with the keys marked on it. Spine has nothing like it.',
    ],
    zh: [
      '运动轨迹（视图菜单，或顶栏的轨迹按钮）：显示选中骨骼在动画中走过的路径，播放头之前为冷色、之后为暖色，并在路径上标出关键帧位置。Spine 没有类似功能。',
    ],
  },
  {
    version: '0.12',
    date: '2026-11-17',
    en: [
      'Playback window (Windows menu): speed, loop, ping-pong and a play range that you set from the playhead; the range is shown on the ruler and what is outside it is dimmed.',
      'Save now writes to the file the project came from (Ctrl+S, no dialog); Save as… (Ctrl+Shift+S) asks where. The Welcome window lists recent projects (Chrome, Edge and other browsers with file handles).',
      'Export size: 100% / 75% / 50% / 25% / 200%. The pictures of the atlas and the skeleton (bones, meshes, translations, constraints) are scaled together, the way the official loader scales; checked against it.',
      'Images window: folders (a / in the name), rename (attachments follow), replace the picture under the same name, unused images marked and a button that removes them.',
      'Weights: Prune (drops influences under 5% and keeps at most 4 bones per vertex) and Mirror L→R / R→L (copies the weights of one half to the other, bones swapped for their mirror twins).',
      'Timeline: Ctrl+Alt-drag a key to offset keys round the loop (what leaves the end comes back at the start), and a Zoom to keys button.',
      'A slider without an animation no longer changes the update order of the bones, which could make a path constraint differ from the exported file (found by the random-session tests).',
    ],
    zh: [
      '播放窗口（窗口菜单）：速度、循环、往返，以及从播放头设置的播放范围；范围会显示在标尺上，范围外的部分变暗。',
      '“保存”现在直接写回项目原来的文件（Ctrl+S，无对话框）；“另存为…”（Ctrl+Shift+S）会询问保存位置。欢迎窗口会列出最近的项目（Chrome、Edge 等支持文件句柄的浏览器）。',
      '导出缩放：100% / 75% / 50% / 25% / 200%。图集中的图片以及骨架（骨骼、网格、位移、约束）会一起缩放，与官方加载器的缩放方式一致；已对照验证。',
      '图片窗口：文件夹（名称中含 /）、重命名（附件会跟随）、以同名替换图片、标出未使用的图片，并提供一键移除按钮。',
      '权重：“清理”（移除低于 5% 的影响，每个顶点最多保留 4 根骨骼）和“镜像 L→R / R→L”（把一侧的权重复制到另一侧，骨骼替换为对应的镜像骨骼）。',
      '时间轴：按住 Ctrl+Alt 拖动关键帧可以按循环长度整体偏移关键帧（移出结尾的会从开头绕回来），并新增“缩放到关键帧”按钮。',
      '没有动画的滑块不再改变骨骼的更新顺序，此前这可能导致路径约束与导出文件不一致（由随机会话测试发现）。',
    ],
  },
  {
    version: '0.11',
    date: '2026-11-17',
    en: [
      'Binary .skel: Export → Skeleton file → Binary (about half the size of the JSON), and File → Import Spine data opens .skel files of Spine 4.3. Both are checked against the official SkeletonBinary loader, including files written the way Spine writes them (split timelines, separate rgb and alpha, linked meshes, sequences, audio events).',
    ],
    zh: [
      '二进制 .skel：导出 → 骨架文件 → 二进制（体积约为 JSON 的一半），文件 → 导入 Spine 数据可以打开 Spine 4.3 的 .skel 文件。两者都已对照官方 SkeletonBinary 加载器验证，包括按 Spine 写法生成的文件（拆分时间轴、分离的 rgb 和 alpha、链接网格、序列帧、音频事件）。',
    ],
  },
  {
    version: '0.10',
    date: '2026-11-17',
    en: [
      "Skins window (Windows menu): the skins with their own attachments, a copy of a skin, and the skin scope: lock a bone or a constraint so it exists only in the skins you tick (a hat, a second tail), like Spine's skin bones and skin constraints.",
      'Fixed against the official runtime: bones, slots and constraints that a skin does not activate are now skipped by animations exactly as in Spine, and a bone below a skin-required bone is required too.',
    ],
    zh: [
      '皮肤窗口（窗口菜单）：列出各皮肤及其附件，可复制皮肤，并可设置皮肤范围：把骨骼或约束锁定为只在你勾选的皮肤中存在（例如帽子、第二条尾巴），类似 Spine 的皮肤骨骼和皮肤约束。',
      '对照官方运行时修复：皮肤未激活的骨骼、插槽和约束现在会被动画像 Spine 一样跳过，位于皮肤必需骨骼下方的骨骼也会被视为必需。',
    ],
  },
  {
    version: '0.9',
    date: '2026-11-17',
    en: [
      'New demo rig "Kit": a fox with weighted meshes, IK legs, a physics tail, ears and scarf, two skins (red and arctic) and four animations (idle, walk, wave, jump) with blinking, a draw-order change and events. Try it from the Welcome window.',
    ],
    zh: [
      '新示例绑定“Kit”：一只狐狸，包含加权网格、IK 腿、带物理的尾巴、耳朵和围巾，两套皮肤（红色和北极白）以及四个动画（待机、走路、挥手、跳跃），带有眨眼、绘制顺序变化和事件。可在欢迎窗口中试用。',
    ],
  },
  {
    version: '0.8',
    date: '2026-11-17',
    en: [
      'Export an animation to a transparent GIF, a PNG sequence (ZIP) or a WebM video: Export, Animation tab. In the data export you can choose which animations go in, power-of-two pages and the preview page.',
      'Command palette (Ctrl+K): any command, tool, window or animation by name. History window: every step, click to go back or forward to it.',
      'Welcome window with the ways to start (demo, new, open, import from Spine), first steps and links.',
    ],
    zh: [
      '可以把动画导出为透明 GIF、PNG 序列帧（ZIP）或 WebM 视频：导出 → 动画标签页。数据导出中可以选择包含哪些动画、二的幂次尺寸页面以及预览页面。',
      '命令面板（Ctrl+K）：按名称查找任意命令、工具、窗口或动画。历史记录窗口：列出每一步，单击即可回到或前进到该步。',
      '欢迎窗口提供各种开始方式（示例、新建、打开、从 Spine 导入）、入门步骤和相关链接。',
    ],
  },
  {
    version: '0.7',
    date: '2026-11-17',
    en: [
      'Windows menu: open and close Hierarchy, Images, Animations, Metrics, Inspector and Timeline, ready layouts, F9 hides everything. The choice is remembered.',
      'New windows: Animations (folders by "/" in the name, duplicate, rename, clean up) and Metrics (bones, meshes, vertices, keys and what looks forgotten before an export).',
      'Settings (F12): language, autosave, viewport background, smoothing, zoom to mouse, onion skin frames, and tool letters you can change.',
      'Shear tool (H); Edit menu with Duplicate and Mirror bones (Ctrl+D, Ctrl+Shift+D), Reset / Copy / Paste pose.',
      'Animation: onion skin (faded poses before and after the playhead), Clean Up removes keys that change nothing, Alt-drag a key to shift the keys after it too.',
    ],
    zh: [
      '窗口菜单：打开和关闭层级树、图片、动画、统计、属性面板和时间轴，提供预设布局，F9 隐藏全部界面。选择会被记住。',
      '新窗口：动画窗口（按名称中的“/”分文件夹，可复制、重命名、清理）和统计窗口（骨骼、网格、顶点、关键帧，以及导出前看起来被遗忘的内容）。',
      '设置（F12）：语言、自动保存、视口背景、平滑、缩放跟随鼠标、洋葱皮帧数，以及可修改的工具字母键。',
      '斜切工具（H）；编辑菜单支持复制和镜像骨骼（Ctrl+D、Ctrl+Shift+D），以及重置／复制／粘贴姿势。',
      '动画：洋葱皮（播放头前后的半透明姿势）、清理会移除不产生变化的关键帧、按住 Alt 拖动关键帧会连同其后的关键帧一起移动。',
    ],
  },
  {
    version: '0.6',
    date: '2026-11-17',
    en: [
      'New: Updates window with this list and the live activity of the project, and a Feedback window for bug reports, ideas and missing features.',
      'Interface round: design tokens, tooltips with hotkeys, one shared set of controls and inspectors, a grouped shortcuts window, keyboard navigation in menus and dialogs.',
      'Physics constraints (Spine 4.2+): swing, push, stretch and shear of a bone with inertia, strength, damping, mass, wind and gravity; keyable, exported and imported.',
    ],
    zh: [
      '新增更新窗口，显示本更新日志和项目的实时动态；新增反馈窗口，用于提交 bug、建议和缺失功能。',
      '界面统一：设计变量、带快捷键的悬停提示、共用的一套控件和属性面板、分组的快捷键窗口、菜单和对话框中的键盘导航。',
      '物理约束（Spine 4.2+）：骨骼的摆动、推动、拉伸和斜切，支持惯性、强度、阻尼、质量、风力和重力；可打关键帧、可导出和导入。',
    ],
  },
  {
    version: '0.5',
    date: '2026-11-17',
    en: [
      'Import of Spine 4.0, 4.1 and 4.2 JSON: converted to the 4.3 structure on the way in.',
      'Random-session tests now judge ill-conditioned poses by how far the official runtime moves on its own.',
    ],
    zh: ['支持导入 Spine 4.0、4.1 和 4.2 的 JSON：导入时转换为 4.3 结构。', '随机会话测试改为根据官方运行时自身移动的距离来判定病态姿势。'],
  },
  {
    version: '0.4',
    date: '2026-11-16',
    en: [
      'Path attachments and path constraints (Spine 4.3): tool N, bezier nodes and handles, every rotate / position / spacing mode, weights and deform.',
      'Transform-constraint mixes can be keyed in the timeline.',
    ],
    zh: [
      '路径附件与路径约束（Spine 4.3）：工具 N、贝塞尔节点和手柄、所有旋转／位置／间距模式、权重和变形。',
      '变换约束的混合值可以在时间轴上打关键帧。',
    ],
  },
  {
    version: '0.3',
    date: '2026-11-16',
    en: ['Two-color tint (light and dark color): shader, inspector, dopesheet and graph, export and import.'],
    zh: ['双色着色（亮色与暗色）：着色器、属性面板、摄影表和曲线图、导出和导入。'],
  },
  {
    version: '0.1',
    date: '2026-11-16',
    en: [
      'First public version: bones, meshes, weights, IK, transform constraints, sliders, clipping, bounding boxes, points, skins, events, dopesheet and graph, Spine 4.3 export checked against the official runtime.',
    ],
    zh: [
      '首个公开版本：骨骼、网格、权重、IK、变换约束、滑块、裁剪、包围盒、点、皮肤、事件、摄影表和曲线图，Spine 4.3 导出已与官方运行时核对。',
    ],
  },
];

export const LATEST = CHANGELOG[0].version;

export const REPO = 'skeletal-animation/Bone-2D';
export const SITE = 'https://editor.skeletal.cloud/';
