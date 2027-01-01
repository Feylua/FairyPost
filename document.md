# FairyPost 工程文档

> 面向维护者和二次开发者的技术文档。用户安装与操作说明见 [README.md](README.md)。

> **模块化迁移说明**：本版本已完成两阶段模块化。`src/app.js` 现在只保留组合根、生命周期、Hook 和事件分发；UI 外壳迁至 `src/app/ui-shell.js`，分享菜单和缓存弹窗迁至 `src/feature/share.js` 与 `src/feature/cache.js`；`bubble/*` 和 `gift/*` 已拆分为子模块并由各自的 `bubble.js`、`gift.js` facade 导出；`styles.css` 已按功能拆分到 `src/ui/styles/` 并由 `index.js` 聚合。核心状态归属见 [ARCHITECTURE.md](ARCHITECTURE.md) 第 5 节。本文部分历史章节（如第 18、24 节）的函数位置仍按迁移前布局描述，但协议、界面和行为说明仍然适用；结构与状态归属以 [ARCHITECTURE.md](ARCHITECTURE.md) 为准。

## 1. 项目概览

FairyPost 是运行在 Bondage Club 聊天室的用户脚本，当前版本 `1.6.13`。项目分为两个用户脚本产物：

1. `FairyPost-Loader.user.js`：安装入口，负责从多个 CDN 依次加载最新构建；
2. `dist/FairyPost.user.js`：由 `src/` 打包得到的完整插件。

运行时依赖：

- Bondage Club 的全局 `bcModSdk`；
- Bondage Club 原生函数 Hook 和聊天室消息处理；
- 浏览器 Canvas、File API、Clipboard API、MediaRecorder 等标准能力；
- 可选的 `File System Access API`（画板导出时使用）。

核心模块关系：

```text
FairyPost-Loader.user.js
  └─ 加载 dist/FairyPost.user.js
       └─ src/main.js
       └─ src/app.js
            ├─ app/ui-shell.js
            ├─ app/packet-router.js
            ├─ app/panel-manager.js
            ├─ constants.js
            ├─ protocol.js
            ├─ core/state.js
            ├─ core/settings.js
            ├─ core/transfer-store.js
            ├─ core/utils.js
            ├─ core/image.js
            ├─ feature/*
            ├─ peer/*
            ├─ bubble/*
            ├─ gift/*
            └─ ui/*
```

## 2. 目录结构

```text
FairyPost/v1.6.13/
├─ build.mjs
├─ package.json
├─ pnpm-lock.yaml
├─ README.md                 # 用户手册
├─ document.md               # 本工程文档
├─ ARCHITECTURE.md           # 当前模块架构与迁移状态
├─ userscript.meta.js        # Userscript 元数据模板
├─ FairyPost-Loader.user.js  # 安装/加载器
├─ FairyPost-beta-Loader.user.js # Beta 安装/加载器
├─ dist/
│  └─ FairyPost.user.js      # 构建产物
├─ emoji/
│  ├─ 001_Welcome.png
│  ├─ 002_Sleepy.png
│  ├─ 003_Like.png
│  ├─ 004_Scare.png
│  ├─ 005_Wronged.png
│  ├─ 101_Moran.png
│  ├─ 102_Catzia.png
│  └─ 103_Rain.png
├─ icon/
│  └─ bubble.png
└─ src/
   ├─ main.js
   ├─ app.js
   ├─ app/
   │  ├─ packet-router.js
   │  ├─ panel-manager.js
   │  └─ ui-shell.js
   ├─ constants.js
   ├─ protocol.js
   ├─ core/
   │  ├─ account.js
   │  ├─ state.js
   │  ├─ settings.js
   │  ├─ history.js
   │  ├─ function-icons.js
   │  ├─ transfer-store.js
   │  ├─ utils.js
   │  └─ image.js
   ├─ feature/
   │  ├─ doodle.js
   │  ├─ board-context-menu.js
   │  ├─ transfer.js
   │  ├─ reactions.js
   │  ├─ red-packet.js
   │  ├─ scratch-card.js
   │  ├─ emoji.js
   │  ├─ file.js
   │  ├─ voice.js
   │  ├─ share.js
   │  ├─ cache.js
   │  └─ preference-settings.js
   ├─ generated/
   │  └─ emoji-manifest.js    # 构建生成的预制表情包文件名清单
   ├─ peer/
   │  ├─ presence.js
   │  └─ icon.js
   ├─ bubble/
   │  ├─ bubble.js
   │  ├─ index.js
   │  ├─ base.js
   │  ├─ background.js
   │  ├─ protocol.js
   │  ├─ remote.js
   │  ├─ render.js
   │  ├─ ui.js
   │  ├─ text.js
   │  ├─ tools.js
   │  ├─ placement.js
   │  ├─ actions.js
   │  ├─ panel.js
   │  ├─ hooks.js
   │  └─ bubble-mask.js
   ├─ gift/
   │  ├─ gift.js
   │  ├─ index.js
   │  ├─ base.js
   │  ├─ transport.js
   │  ├─ payload.js
   │  ├─ preview.js
   │  ├─ ui.js
   │  ├─ pickers.js
   │  ├─ send.js
   │  └─ receive.js
   └─ ui/
      ├─ media.js
      ├─ voice.js
      ├─ size-controls.js
      ├─ color-palette.js
      └─ styles/
         ├─ index.js
         ├─ base.css
         ├─ doodle-panel.css
         ├─ file-panel.css
         ├─ doodle-board.css
         ├─ file-cards.css
         ├─ media.css
         ├─ voice.css
         ├─ redpacket.css
         ├─ scratchcard.css
         ├─ cache.css
         ├─ presence.css
         ├─ share.css
         ├─ more.css
         ├─ transfer.css
         ├─ doodle-placement.css
         ├─ toolbar.css
         ├─ gift.css
         ├─ emoji.css
         ├─ bubble.css
         ├─ reactions.css
         └─ shared.css
```

## 3. 文件与模块职责

| 文件 | 职责 |
|---|---|
| `FairyPost-Loader.user.js` | 通过 CDN 加载 `dist/FairyPost.user.js`，失败时依次尝试下一个源 |
| `userscript.meta.js` | 最终 Userscript 的元数据模板，`__VERSION__` 由构建替换 |
| `build.mjs` | 从 `emoji/` 生成文件名清单，使用 esbuild 打包源码、内联 CSS、生成最终用户脚本 |
| `package.json` | 版本和构建脚本，当前开发依赖为 esbuild |
| `pnpm-lock.yaml` | pnpm 依赖锁定 |
| `dist/FairyPost.user.js` | 可安装的最终脚本，包含元数据和全部打包代码 |
| `src/main.js` | 入口，只调用 `startApp()` |
| `src/app.js` | 组合根：创建服务、装配功能、管理生命周期/Hook 和文档级事件；通过 `features` 注册表协调 UI 外壳与功能 |
| `src/app/ui-shell.js` | 嵌入式/浮动 UI 外壳、启动时默认 UI 模式、启动器、v2 工具栏、功能图标显隐、更多功能菜单、拖拽、定位、模式切换和外壳状态 |
| `src/app/packet-router.js` | 隐藏消息 `Content -> handler` 路由表 |
| `src/app/panel-manager.js` | 面板注册、互斥关闭、定位、定时刷新和点击目标判断 |
| `src/feature/doodle.js` | 涂鸦画板、文字、图片放置、绘制、导入导出和发送 |
| `src/feature/red-packet.js` | 红包面板与红包协议 |
| `src/feature/scratch-card.js` | 刮刮卡面板与协议 |
| `src/feature/emoji.js` | 使用构建清单加载表情包、压缩、面板和发送 |
| `src/feature/file.js` | 文件选择、分片发送和文件面板 |
| `src/feature/voice.js` | 录音、语音预览、发送和面板 |
| `src/feature/transfer.js` | 分片接收、重试、重发请求和失败卡片 |
| `src/feature/reactions.js` | 消息反应状态、右键菜单和聊天消息反应 DOM |
| `src/feature/board-context-menu.js` | 涂鸦/气泡画板右键菜单插件注册、“复制”和“粘贴”菜单项 |
| `src/feature/share.js` | 分享菜单、复制链接和分享 Toast |
| `src/feature/cache.js` | 清除缓存弹窗；清理动作由创建时注入的回调执行 |
| `src/feature/preference-settings.js` | 游戏扩展设置页面注册、Canvas 设置界面、界面与显示/画板设置标签、默认UI样式、标签页内容纵向滚动与可拖动滚动条、重置所有设置按钮与二次确认、表情包显示高度、涂鸦显示大小、功能图标显隐、笔尖与字号功能模式、调色板功能、撤销功能和清空功能选项 |
| `src/generated/emoji-manifest.js` | 由 `build.mjs` 从 `emoji/` 目录生成；不要手动编辑 |
| `src/constants.js` | 版本、协议标识、限制、UI ID、工具与颜色等常量 |
| `src/protocol.js` | 二进制内容的拆分、发送、解析和校验 |
| `src/core/account.js` | 当前玩家金额读取与变更服务 |
| `src/core/state.js` | 仅应用生命周期状态（`active`、Mod 句柄、`sending`、`lastTick` 和事件处理器引用） |
| `src/core/settings.js` | `Player.ExtensionSettings.FairyPost` 读写、默认值、校验、变更通知、重置和账号同步 |
| `src/core/history.js` | 撤销按钮文字格式化和历史步数裁剪 |
| `src/core/function-icons.js` | 聊天快捷栏功能图标的键、显示名称和默认显隐状态 |
| `src/core/transfer-store.js` | 传输表、传输统计和旧传输清理 |
| `src/core/utils.js` | 通用工具函数、DOM UI 缩放换算与聊天卡片滚动辅助 |
| `src/core/image.js` | 图片解码、Canvas 图片导出和画板复制到剪贴板 |
| `src/peer/presence.js` | 房间内 FairyPost 版本识别、头顶图标和 Tooltip |
| `src/peer/icon.js` | 生成文件夹图标及不兼容图标 |
| `src/bubble/*` | 气泡协议、后台图片、远端缓存、角色绘制、画板、文本、工具、图片放置和面板；`bubble.js` 为 facade |
| `src/bubble/bubble-mask.js` | 气泡轮廓 SVG Path |
| `src/gift/*` | 礼物状态、传输确认、payload、预览、选择器、接收/发送和 UI；`gift.js` 为 facade |
| `src/ui/media.js` | 涂鸦、表情包和文件聊天卡片 |
| `src/ui/voice.js` | 语音聊天卡片 |
| `src/ui/size-controls.js` | 笔尖与字号的平方分布映射、高级模式纵向拖动条和输入框绑定 |
| `src/ui/color-palette.js` | 高级调色板的色相板/亮度条/十六进制输入/白色按钮渲染、颜色换算和双向同步 |
| `src/ui/styles/*` | 按功能拆分的插件样式；`index.js` 按原顺序聚合为单一 CSS 字符串 |
| `emoji/` | 预制表情包资源；文件名清单由构建生成，图片运行时从 GitHub / jsDelivr 获取 |
| `icon/bubble.png` | 气泡背景资源，运行时从 GitHub/ jsDelivr 获取 |
| `README.md` | 面向用户的安装、功能和使用说明 |
| `document.md` | 面向工程师的架构、协议和维护说明 |
| `ARCHITECTURE.md` | 当前模块架构、依赖规则和迁移状态 |

## 4. 构建与运行入口

### 4.1 `package.json`

- `name`: `fairy-post`
- `version`: `1.6.13`
- `type`: `module`
- `scripts.build`: `node build.mjs`
- `scripts.watch`: `node build.mjs --watch`
- `devDependencies.esbuild`: 构建工具

### 4.2 `build.mjs`

流程：

1. 扫描 `emoji/`，生成 `src/generated/emoji-manifest.js`；
2. 读取 `package.json` 版本；
3. 读取 `userscript.meta.js`，替换全部 `__VERSION__`；
4. 以 `src/main.js` 为入口，使用 esbuild 打包；
5. `format: "iife"`；
6. `target: "es2022"`；
7. `.css` 文件通过 `loader: { ".css": "text" }` 内联为字符串；
8. 输出到 `dist/FairyPost.user.js`；
9. 正常情况下不生成 source map，不压缩代码；
10. 元数据通过 `banner` 写到文件开头；
11. `--watch` 模式使用 esbuild context、监听 `emoji/` 并重新生成清单，同时启用 inline source map。

### 4.3 `userscript.meta.js`

包含：

- 名称 `FairyPost`；
- 命名空间 `fairy-post`；
- `@version __VERSION__`；
- 匹配 Bondage Club 各域名；
- `@run-at document-idle`；
- `@grant none`；
- MIT 许可证。

### 4.4 `FairyPost-Loader.user.js`

- 匹配 Bondage Club 的 `/R*/*` 路径和 `localhost`；
- `@run-at document-start`；
- 使用 `__FAIRY_POST_LOADER_STARTED__` 防止重复加载；
- 目标文件固定为 `dist/FairyPost.user.js`；
- 按顺序尝试：
  1. `cdn.jsdelivr.net`
  2. `fastly.jsdelivr.net`
  3. `cdn.statically.io`
  4. `raw.githack.com`
  5. `raw.githubusercontent.com`
- 每个地址追加时间戳参数避免缓存；
- 加载失败自动尝试下一个源；
- 使用 `<script async>` 动态插入脚本。

### 4.5 运行时入口

`src/main.js`：

```js
import { startApp } from "./app.js";
startApp();
```

`startApp()` 只执行 `void boot()`。

`boot()` 执行顺序：

1. 最多等待 30 秒，直到 `window.bcModSdk` 可用；
2. 等待 `window.GameReadyState?.load`，最多 15 秒；
3. 最多等待 10 秒，直到 `ChatRoomRegisterMessageHandler` 可用；
4. 调用 `init()`。

`init()` 执行：

- `bcModSdk.registerMod()`；
- 注入样式；
- 安装 Bondage Club Hook；
- 注册 Hidden 消息处理器；
- 注册右键菜单；
- 安装全局监听器；
- 延迟执行 `ensureLauncher()`；
- 暴露调试对象 `window.__FairyPost`。

`bcModSdk.registerMod()` 的注册信息：

```js
{
    name: MOD_NAME,
    fullName: MOD_FULL_NAME,
    version: MOD_VERSION,
    repository: SHARE_GITHUB_TEXT,
}
```

同时使用 `{ allowReplace: true }`，便于热重载。

## 5. `src/constants.js`

### 5.1 版本、协议与数据包标识

| 常量 | 值/用途 |
|---|---|
| `MOD_NAME` | `FairyPost` |
| `MOD_FULL_NAME` | `Fairy Post` |
| `MOD_VERSION` | `1.6.13` |
| `PROTO` | `1` |
| `CONTENT` | `FairyPost`，分块传输主内容 |
| `REQUEST_CONTENT` | `FairyPostRequest`，补发分块请求 |
| `MESSAGE_LIKE_CONTENT` | `FairyPostMessageLike` |
| `MESSAGE_UNLIKE_CONTENT` | `FairyPostMessageUnlike` |
| `MESSAGE_QUESTION_CONTENT` | `FairyPostMessageQuestion` |
| `MESSAGE_UNQUESTION_CONTENT` | `FairyPostMessageUnquestion` |
| `MESSAGE_STRIKE_CONTENT` | `FairyPostMessageStrike` |
| `PRESENCE_CONTENT` | 在 `peer/presence.js` 中定义，值为 `FairyPostPresence` |
| `BUBBLE_CONTENT` | `FairyPostBubble` |
| `BUBBLE_SETTINGS_CONTENT` | `FairyPostBubbleSettings` |
| `GIFT_CONTENT` | `FairyPostGift` |
| `GIFT_ACK_CONTENT` | `FairyPostGiftAck` |
| `GIFT_BEEP_TYPE` | `FairyPostGiftBeep` |
| `GIFT_ACK_BEEP_TYPE` | `FairyPostGiftAckBeep` |
| `RED_PACKET_CONTENT` | `FairyPostRedPacket` |
| `RED_PACKET_CLAIM_CONTENT` | `FairyPostRedPacketClaim` |
| `RED_PACKET_RESULT_CONTENT` | `FairyPostRedPacketResult` |
| `RED_PACKET_REJECT_CONTENT` | `FairyPostRedPacketReject` |
| `SCRATCH_CARD_CONTENT` | `FairyPostScratchCard` |
| `SCRATCH_CARD_REQUEST_CONTENT` | `FairyPostScratchCardRequest` |
| `SCRATCH_CARD_RESULT_CONTENT` | `FairyPostScratchCardResult` |
| `SCRATCH_CARD_REJECT_CONTENT` | `FairyPostScratchCardReject` |

### 5.2 数据与界面限制

- 画布：宽 64–600，高 64–360，默认 600×360；
- 涂鸦 Base64：960K 字符；
- 文件：1MB；
- 语音：1MB；
- 表情包：120KB；
- 气泡内容：120KB；
- 单包阈值：150K Base64 字符；
- 分块大小：120K Base64 字符；
- 发送时每包最多分块数：`MAX_CHUNKS`；
- 接收时允许声明的最大分块数：`MAX_DECLARED_CHUNKS`（50，为后续协议扩展预留）；
- 接收中的传输记录最多 16 个；
- 传输超时 10 秒，记录保留 5 分钟；
- 分块发送间隔 120ms；
- 图片文件最大 20MB；
- 图片像素上限 3000 万；
- 红包最多 20 个；
- 刮刮卡最多 8 行，每行文字最多 20 字，每行数量 1–99；
- 礼物最多保留 50 条，过期清理时间 2 分钟；
- 表情包在本地聊天框中的最大显示高度默认为大(256px)，可在游戏扩展设置中改为无限制、小(64px)、中(128px)、大(256px)或自定义像素值。
- 涂鸦在本地聊天框中的显示大小默认为原始(100%)，可在游戏扩展设置中改为一半(50%)或自定义百分比。
- 聊天快捷栏的 10 个功能图标默认全部显示，可在游戏扩展设置中逐项取消显示；至少隐藏一项时显示“更多功能”按钮。
- 扩展设置页面使用“界面与显示”和“画板设置”两个标签；默认UI样式、表情包高度、涂鸦显示大小和功能图标显隐位于“界面与显示”。
- “界面与显示”第一项为“默认UI样式”，可选“嵌入UI”或“悬浮UI”，默认嵌入；该设置只决定登录/刷新后的初始界面，修改后需要刷新页面并在登录后生效，运行期切换按钮不会改写该默认设置。
- 扩展设置的每个标签页正文区域使用独立滚动视口，可视区域从标签行下方延伸到页面底部上方约 50px；内容超出时可用鼠标滚轮纵向滚动，并在设置面板右侧内部显示可拖动滚动条（支持拖动滑块和点击轨道），标签列、重置按钮和右上角返回按钮保持固定。
- 扩展设置标签行最右侧提供红色“重置所有设置”按钮；点击后弹出“是否重置FairyPost的所有偏好设置？”二次确认，取消不改变设置，确定后通过 `resetFairyPostSettings()` 将 `Player.ExtensionSettings.FairyPost` 置为空对象并同步，所有 FairyPost 偏好恢复默认。
- “画板设置”中的“笔尖与字号功能”默认简易，简易模式沿用现有预设；高级模式把粗细/字号菜单替换为纵向拖动条和 3 字符宽的数字输入框（不显示 px 后缀），笔尖范围 1–25（4 等分点：1,4,9,16,25），字号范围 1–100（9 等分点：1,4,9,16,25,36,49,64,81,100），采用平方分布，并同时作用于涂鸦和气泡的所有工具；切换模式后当前工具立即生效。
- “画板设置”中的“调色板功能”默认简易，可选简易/高级，同时作用于涂鸦和气泡画板；颜色按钮的悬停提示统一为“调色板”。
- 调色板高级模式包含正方形色相板、与色相板同高的竖向亮度条、第二行左侧的 `#` 十六进制输入框以及右侧与亮度条同列的白色圆形按钮；色相板固定显示最大亮度采样，亮度条顶部显示该采样并由顶部到底部过渡到 0，输入框与两个控件位置实时同步。
- “画板设置”中的“撤销功能”默认 3 次，可选无限制、10 次、3 次，同时作用于涂鸦和气泡画板；无限模式按钮显示当前步数（超过 99 显示 99+），有限模式显示当前步数/上限。
- “画板设置”中的“清空功能”默认为“清空历史”，对涂鸦和气泡画板同时生效；选择“清空历史”时清空会同时清除历史，选择“只清空画板”时清空操作会记录为一步历史并可撤销。

### 5.3 画板工具与颜色

`BRUSH_COLORS` 顺序：

```text
黑 #000000
白 #ffffff
红 #e53935
橙 #fb8c00
黄 #fdd835
绿 #43a047
青 #00acc1
蓝 #1e88e5
紫 #8e24aa
粉 #ec407a
棕 #795548
灰 #757575
```

高级调色板（`src/ui/color-palette.js`）：

- 色相板坐标 x、y 取 0–1（左上角为 0,0，右下角为 1,1），令 D = x + y + 1 - max(x,y)，原始比例为 R = x/D、G = y/D、B = (1 - max(x,y))/D；
- 亮度条顶部定义为 MAX(R,G,B) = 255，因此色相板按当前点的最大原始分量归一化到 255；中心 (0.5, 0.5) 为白色，四角分别对应蓝、红、绿、黄；
- 当前亮度系数 t 在顶部为 1、底部为 0，实际通道值为色相板最大亮度颜色乘以 t，顶部到底部线性过渡到 0；
- 输入 `#RRGGBB` 或 `RRGGBB` 时按通道最大值反推色相坐标与亮度；黑色没有唯一色相位置，保持当前色相并将亮度置 0；
- 白色按钮将色相置于 (0.5, 0.5)、亮度置顶并得到 #FFFFFF；输入框与色相板、亮度条双向同步。

画板右键菜单与快捷键：

- 涂鸦和气泡画板右键菜单分别通过 `src/feature/board-context-menu.js` 注册自定义上下文，菜单项为“复制”“粘贴”，图标使用 `FOLDER_MENU_ICON`（不可用时回退 `FOLDER_ICON`）；
- “复制”使用 `src/core/image.js` 的 `copyCanvasToClipboard()` 将当前画板导出为 PNG 图片并写入剪贴板；
- “粘贴”分别复用涂鸦的 `importClipboardImage()` 和气泡的 `insertBubbleImageFromClipboard()`，流程与“导入剪贴板”一致；
- 画板快捷键在 `src/app.js` 的 `onDocumentKeyDown` 中处理：`Ctrl+C` 复制、`Ctrl+V` 粘贴、`Ctrl+Z` 撤销，macOS 同时支持 `Command` 键；
- 当键盘事件目标位于 `input`、`textarea`、`select` 或可编辑内容中时不拦截快捷键，继续用于文字编辑。

`TOOL_DEFS`：

```text
brush   画笔
line    直线
ellipse 椭圆
rect    矩形
bucket  油漆桶
text    文字
```

`ellipse` 在 v1.6.5 中替换了原来的 `circle`。

### 5.4 界面 ID 与分享文本

DOM ID 常量按用途分组：

- 启动器：`*_LAUNCHER_ID`、`LAUNCHER_ID`；
- 面板：`*_PANEL_ID`、`CACHE_MODAL_ID`；
- 工具栏和画板：`TOOLBAR_ID`、`BOARD_ID`、`CANVAS_ID`、`STAGE_ID`、`TEXT_*_ID`、`RESIZE_HANDLE_ID`；
- 输入和状态：`IMAGE_INPUT_ID`、`IMAGE_URL_ID`、`FILE_*_ID`、`VOICE_*_ID`、`SIZE_*_ID`、`STATUS_ID`；
- 分享：`SHARE_LAUNCHER_ID`、`SHARE_MENU_ID`。

分享文本常量：

```text
SHARE_GITHUB_TEXT        = https://github.com/Feylua/FairyPost
SHARE_TAMPERMONKEY_TEXT  = FairyPost安装链接(Tampermonkey): https://...
SHARE_USERSCRIPTS_TEXT   = https://raw.githubusercontent.com/Feylua/FairyPost/main/FairyPost-Loader.user.js
```

## 6. 状态归属

`src/core/state.js` 现在只导出应用生命周期状态：`active`、`mod`、`api`、`sending`、`lastTick` 以及 `docPointerHandler`、`keyHandler`、`focusHandler`、`resizeHandler` 引用。功能数据和 UI 外壳状态已经迁出，具体归属如下：

- 涂鸦、红包、刮刮卡、表情包、文件、语音、分享、缓存：各 feature factory 内部状态；
- 礼物：`src/gift/base.js` 的 `giftState`；
- 气泡：`src/bubble/base.js` 的 `bubble` 对象及 `layerEnabled` 字段；
- 在线状态：`src/peer/presence.js` 内部状态；
- 传输表：`src/core/transfer-store.js`；
- 媒体卡片集合：`src/ui/media.js`；
- UI 外壳：`src/app/ui-shell.js` 的 `shellState`；
- 消息反应：`src/feature/reactions.js` 内部状态；
- 账号扩展设置：`Player.ExtensionSettings.FairyPost`，由 `src/core/settings.js` 读写并通过 `ServerPlayerExtensionSettingsSync("FairyPost")` 同步；功能图标显隐保存在同一对象的 `functionIcons` 字段，清空历史选项保存在 `clearHistoryOnClear` 字段（默认 true），笔尖与字号模式保存在 `sizeControlMode` 字段（默认 `"simple"`），调色板模式保存在 `paletteMode` 字段（默认 `"simple"`），撤销历史步数模式保存在 `historyLimitMode` 字段（默认 `"3"`），默认 UI 样式保存在 `defaultUiMode` 字段（默认 `"embedded"`）。

`src/feature/transfer.js` 仍读取 `state.active` 作为运行期活性检查，这属于当前有意保留的应用生命周期依赖。完整说明见 [ARCHITECTURE.md](ARCHITECTURE.md) 第 5 节。

## 7. `src/core/utils.js`

全部为纯工具函数：

| 函数 | 作用 |
|---|---|
| `sleep(ms)` | 延时 Promise |
| `clamp(value,min,max)` | 数值夹取 |
| `getUiScale()` | 根据游戏根字体计算当前 UI 缩放比例 |
| `uiRem(value)` | 将旧设计 px 换算为缩放后的 rem 字符串 |
| `uiPx(value)` | 将旧设计 px 换算为当前视觉像素数值 |
| `getNickname(C)` | 读取角色昵称 |
| `getChatTime()` | 当前聊天时间字符串 |
| `isChatLogScrolledToEnd(log?)` | 判断指定聊天框（默认 `TextAreaChatLog`）是否位于底部 |
| `scrollChatLogToEnd(log?)` | 将指定聊天框（默认 `TextAreaChatLog`）滚动到新的底部 |
| `appendChatCard(card)` | 向聊天区追加卡片；追加前记录是否位于底部，原先在底部时追加后滚动到底部 |
| `runWithChatScrollAtEnd(callback)` | 执行聊天区 DOM 变更，并在变更前位于底部时把滚动位置保持到新的底部 |
| `formatFileSize(bytes)` | 格式化文件大小 |
| `getFileExtension(name)` | 获取小写扩展名 |
| `sanitizeDownloadName(name)` | 清理下载文件名 |
| `base64ToBytes(base64)` | Base64 转 `Uint8Array` |
| `arrayBufferToBase64(buffer)` | `ArrayBuffer` 转 Base64 |
| `getPngSize(bytes)` | 读取 PNG 宽高 |

## 8. `src/core/image.js`

### 8.1 变量

- `CANVAS_EXPORT_TYPES`：三种导出格式；
- 内部函数：`getCanvasExportMime`, `canvasToBlob`, `downloadCanvasFallback`。

### 8.2 导出函数

- `decodeImageSource(blob)`：

  1. 优先使用 `createImageBitmap(blob, { imageOrientation: "from-image" })`；
  2. 失败后尝试不带方向选项的 `createImageBitmap(blob)`；
  3. 再失败则使用 `HTMLImageElement` 和 object URL；
  4. 返回 `{ source, cleanup }`。

- `saveCanvasImage(canvas, options)`：

  1. 检测 `window.showSaveFilePicker`；
  2. 存在时打开保存窗口，提供 PNG/JPEG/WebP 三种类型；
  3. 根据返回文件名扩展名决定实际编码格式；
  4. JPEG 会先绘制白色底板再编码；
  5. 通过 `FileSystemWritableFileStream` 写入；
  6. 用户取消时返回 `{ cancelled: true }`；
  7. 不支持保存窗口时回退为 PNG 下载。

## 9. `src/protocol.js`

### 9.1 导出函数

- `makeTransferId()`：生成 1–24 位安全传输 ID；
- `splitBase64(base64)`：决定单包或分块；
- `buildChunkPayload(record, index)`：构造主数据包；
- `sendChunkedTransfer(record, actionText)`：发送 Action 提示并逐块发送；
- `sendSingleTransfer(record, actionText)`：单包发送；
- `isTransferId(value)`：校验 `/^[A-Za-z0-9_-]{1,32}$/`；
- `expectedChunkLength(total, index, count)`：计算当前块长度；
- `isValidBoardSize(width, height)`：画板尺寸校验；
- `parseIncomingChunk(entry)`：校验并解析主数据包；
- `isLegacySingleEntry(entry)`：识别旧版单包格式。

内部函数：

- `isValidEmojiSize(width, height)`。

### 9.2 主数据包 `FairyPost`

```text
Tag   = "FairyPost"
V     = 1
MV    = "1.6.13"
ID    = 传输 ID
I     = 当前块索引
N     = 总块数
Total = Base64 总长度
Mark  = "<index+1>/<count>"
D     = 当前块 Base64
Kind  = doodle | file | voice | emoji
```

按 Kind 附加字段：

- `doodle`: `W`、`H`、`M="image/png"`；
- `file`: `M`、`Name`、`Size`；
- `voice`: `M`、`Size`、`Dur`；
- `emoji`: `W`、`H`、`M`、`Size`。

### 9.3 分块策略

- `base64.length < SINGLE_B64_LIMIT` 时单包；
- 否则每块 `CHUNK_B64_CHARS`，最后一块为剩余部分；
- 发送时先发 `ACTION_PLACEHOLDER` 的 Action 消息，再发 Hidden 数据包；
- 块间等待 `CHUNK_SEND_INTERVAL_MS`；
- `FairyPostRequest` 用于向发送方请求缺失块：

```text
Tag     = "FairyPostRequest"
V       = 1
MV      = "1.6.13"
ID      = 传输 ID
Total   = 总长度
N       = 总块数
Missing = 缺失索引数组
```

### 9.4 解析与校验

`parseIncomingChunk` 校验：

- `Kind`；
- `V === 1`；
- 传输 ID；
- 索引、总块数和总长度均为安全整数；
- 声明的总块数 `N` 不超过 `MAX_DECLARED_CHUNKS`（50），超限包直接丢弃；
- `Mark`；
- Base64 正则；
- 每块预期长度；
- 各类型专属字段和大小限制。

旧版单包兼容：

```text
V=1
W/H 合法
M="image/png"
D 为 Base64
ID/I/N/Total/Mark 均不存在
```

## 10. `src/peer/icon.js`

- 内部函数：`makeFolderIcon(incompatible, scale)`；
- 使用 Canvas 绘制文件夹图标；
- 导出：
  - `FOLDER_ICON`：普通图标；
  - `FOLDER_ICON_INCOMPATIBLE`：红色不兼容图标；
  - `FOLDER_MENU_ICON`：0.72 缩放的菜单图标。

## 11. `src/peer/presence.js`

### 11.1 变量

模块级：

- `PRESENCE_CONTENT = "FairyPostPresence"`；
- `FOLDER_X = 260`, `FOLDER_Y = 5`, `FOLDER_SIZE = 35`；
- `initialPresenceTimer`；
- `SELF_VERSION = parseVersion(MOD_VERSION)`。

### 11.2 函数

- `selfMemberNumber`, `isInRoom`, `isChatRoom`, `iconsVisible`；
- `cleanVersion`, `parseVersion`, `isCompatibleVersion`；
- `markPeer(memberNumber, version)`；
- `sendPresence(target)`、`announcePresence()`；
- `handlePresence(data, sender)`；
- `ensureTooltip`, `hidePeerTooltip`, `updatePeerTooltip`；
- `drawPeerFolder(C, charX, charY, zoom)`；
- `onStatusIcons`、`onDrawCharacter`；
- `resetPresence`, `cleanupPeerPresence`；
- `installPeerHooks(api)`。

### 11.3 Presence 数据包

```text
Type     = Hidden
Content  = FairyPostPresence
Tag      = FairyPostPresence
K        = hello
V        = 1.6.13
MV       = 1.6.13
To       = 可选，定向时存在
```

兼容性按主版本和次版本比较。

## 12. `src/bubble/bubble-mask.js`

唯一导出：

- `BUBBLE_MASK_PATH`：256×256 SVG 路径，用于气泡绘制裁剪、预览裁剪和蒙版引导。

## 13. `src/bubble/*`

> 第二阶段已将该模块拆为 `base`、`background`、`protocol`、`remote`、`render`、`ui`、`text`、`tools`、`placement`、`actions`、`panel`、`hooks` 和 `index`。`src/bubble/bubble.js` 现在只做 `export * from "./index.js"`，供既有调用方兼容导入；下列常量/状态仍在 `base.js`，函数按职责分布在各子模块。

### 13.1 模块级变量

常量：

- `BUBBLE_ICON_REPO = "Feylua/FairyPost"`；
- `BUBBLE_ICON_BRANCH = "main"`；
- `BUBBLE_ICON_PATH = "icon/bubble.png"`；
- `BOARD_SIZE = 256`；
- `BASE_CHARACTER_CANVAS_WIDTH = 500`、`BASE_CHARACTER_CENTER_X = 250`；
- `DEFAULT_HEAD_SETTINGS = { posX: 0, posY: -100, scaleX: 1, scaleY: 1 }`；
- `MIN_HEAD_SCALE = 0.01`、`MAX_HEAD_SCALE = 10`；
- `HISTORY_LIMIT = 3`（初始/默认显示值；实际撤销步数上限由扩展设置 `historyLimitMode` 决定）；
- `TOOLBAR_ID`, `CANVAS_ID`, `PREVIEW_ID`, `IMAGE_INPUT_ID`, `SIZE_*_ID`, `STATUS_ID`。

状态对象 `bubble`：

- 面板/画布：`panel`, `canvas`, `ctx`, `preview`, `previewCtx`, `toolbar`, `imageInput`, `stage`, `stageCtx`, `placementBar`；
- 绘制：`tool`, `size`, `color`, `textSize`, `drawing`, `startX`, `startY`, `lastX`, `lastY`, `snapshot`, `history`, `dirty`, `visible`；
- 文本：`textEditor`；
- 图片：`imageLoading`, `placement`, `placementDrag`；
- 背景：`backgroundUrl`, `backgroundImage`, `backgroundLoadPromise`；
- 角色绘制：`canvasOwners`, `layerStatus`；
- 保存内容：`savedContentBase64`, `savedContentImage`；
- 远程气泡：`remoteBubbles`, `imageCache`, `imageSequence`；
- 位置大小：`headConfirmed`, `headDraft`, `headSettingsDirty`；
- 其他：`sizeTimer`, `statusTimer`, `cacheTimer`, `closeOthers`, `documentPointerHandler`。

模块级 `let bubbleLayerEnabled = false` 控制角色图层 Hook 状态。

### 13.2 导出函数

`cleanupBubbleImageCache`、`handleBubblePacket`、`handleBubbleSettingsPacket`、`installBubbleHooks`、`setBubblePanelCloseOthers`、`bubbleIcon`、`createBubbleLauncher`、`positionBubblePanelUi`、`openBubblePanel`、`closeBubblePanel`、`toggleBubblePanel`、`closeBubbleUi`、`isBubblePanelOpen`、`isBubbleUiTarget`、`cleanupBubbleUi`。

### 13.3 内部函数分组

- 背景与资源：`fetchBubbleIconRevision`, `fetchBubbleBackground`, `loadBubbleBackground`, `loadBubbleBackgroundImage`, `applyBubbleBackground`；
- 远程缓存：`selfMemberNumber`, `findBubbleCharacter`, `rebuildBubbleCharacter`, `rebuildAllBubbleCharacters`, `isInRoom`, `sendBubbleState`, `announceBubble`, `sendBubbleHeadSettings`, `removeBubbleImageKey`, `removeBubbleRemote`, `cleanupUnreferencedBubbleImages`, `getVisibleBubbleMembers`, `syncBubbleRemoteVisibility`, `markAllBubbleRemoteAway`, `pruneBubbleRemoteCache`；
- 角色绘制：`getCharacterCanvasUpperOverflow`, `getCharacterCanvasWidth`, `getBubbleLayerData`, `drawBubbleOnCharacterCanvas`, `onBubbleCharacterDraw`, `drawBubbleOverhead`, `installBubbleHooks`；
- 面板和菜单：`closeOtherPanelsForBubble`, `bubbleIcon`, `createBubbleLauncher`, `getBubbleAnchor`, `positionBubblePanel`, `positionBubblePanelUi`, `closeBubbleMenus`, `setBubbleStatus`, `updateBubbleStatus`；
- 状态和撤销：`updateBubbleUndoButton`, `updateBubbleVisibilityButton`, `updateBubbleSaveButton`, `setBubbleDirty`, `restoreBubblePreviewContent`, `pushBubbleHistory`, `updateBubbleSizeMeter`, `updateBubbleColorButton`, `updateBubbleToolButton`, `updateBubbleSizeButton`, `updateBubbleSizeMenu`, `renderBubbleToolbarState`, `updateBubbleStatus`；
- 位置和大小：`applyBubbleHeadSetting`, `isBubbleHeadSettingsChanged`, `updateBubbleHeadConfirmButton`, `syncBubbleHeadSettingInputs`, `resetBubbleHeadDraft`, `discardBubbleHeadDraft`, `confirmBubbleHeadSettings`, `onBubbleSettingsInput`, `onBubbleSettingsChange`；
- 面板事件：`ensureBubblePanel`, `onBubblePanelClick`, `onBubbleToolbarClick`；
- 文本：`showBubbleTextPlacementUi`, `hideBubbleTextPlacementUi`, `updateBubbleTextGeometry`, `measureBubbleTextEditor`, `cancelBubbleText`, `commitBubbleText`, `startBubbleText`；
- 绘制交互：`getBubblePoint`, `drawBubbleDot`, `drawBubbleSegment`, `drawBubbleShape`, `hexToRgba`, `floodFillBubble`, `onBubblePointerDown`, `onBubblePointerMove`, `onBubblePointerUp`, `undoBubble`, `clearBubbleBoard`；
- 保存/删除：`saveBubblePreview`, `deleteBubblePreview`, `toggleBubbleVisibility`；
- 图片放置：`fitBubbleImageRect`, `getBubbleStagePoint`, `getBubblePlacementRect`, `getBubbleImageDragRect`, `hitBubbleImageCorner`, `drawBubbleStageHandles`, `renderBubbleStage`, `updateBubblePlacementBar`, `showBubblePlacementUi`, `hideBubblePlacementUi`, `cancelBubbleImagePlacement`, `confirmBubbleCrop`, `backToBubbleCrop`, `commitBubbleImagePlacement`, `handleBubblePlacementAction`, `onBubbleStagePointerDown`, `onBubbleStagePointerMove`, `onBubbleStagePointerUp`；
- 导入导出：`importBubbleFromCurrent`、`exportBubbleBoard`、`startBubbleImagePlacement`、`insertBubbleImageFromFile`、`insertBubbleImageFromClipboard`、`insertBubbleImageFromUrl`；
- 生命周期：`openBubblePanel`, `closeBubblePanel`, `toggleBubblePanel`, `closeBubbleUi`, `isBubblePanelOpen`, `isBubbleUiTarget`, `cleanupBubbleUi`。

### 13.4 气泡技术细节

- 画板固定 256×256；
- 气泡轮廓使用 `BUBBLE_MASK_PATH` 做 Canvas `clip()`；
- 保存时只导出蒙版范围内的内容，转成 PNG Base64；
- PNG Base64 长度必须不超过 `BUBBLE_SIZE_LIMIT = 120KB`；
- 预览区显示已保存的裁剪内容；
- 清空画板时是否保留历史由 `clearHistoryOnClear` 控制：开启时同时清空 `bubble.history`，关闭时先压入一步历史（`pushBubbleHistory`）再清空画布，因此清空可以撤销；
- `bubble.visible` 为 false 时本地不绘制自身气泡，预览区内容和 `savedContentBase64` 保持不变；气泡数据包发送 `Has:false` 通知其他客户端隐藏，恢复显示时重新发送内容；
- `posX` 是相对角色画布中心的偏移；`drawBubbleOnCharacterCanvas` 使用 `canvasWidth / 2 + posX`；
- `posY` 是角色画布 Y 坐标；
- 头顶图层通过 Hook 在角色身体/衣物上方绘制；
- 气泡数据包 `FairyPostBubble`：

```text
Tag  = FairyPostBubble
V    = 1
MV   = 1.6.13
Has  = 是否显示气泡（有保存内容且未隐藏）
D    = 裁剪后的 PNG Base64
PX   = posX
PY   = posY
SX   = scaleX
SY   = scaleY
```

- 仅位置大小更新时发送 `FairyPostBubbleSettings`，字段为 `Has`, `PX`, `PY`, `SX`, `SY`；
- 气泡数据没有 `Kind`，通过 `Target` 支持定向发送；
- 导入当前气泡现在将 `savedContentBase64` 转成 `Blob`，进入 `startBubbleImagePlacement()`，不直接覆盖画布；
- 导出当前画板使用 `bubble.canvas` 原始 256×256 画板内容；
- 图片放置初始缩放为裁剪结果的原始尺寸，只有在大于画板时使用 `maxScale` 缩小；
- 多边形/椭圆工具均使用 `TOOL_DEFS` 和 `BRUSH_COLORS` 共享配置；
- `bubble.tool === "ellipse"` 时使用 `ctx.ellipse(left + width / 2, top + height / 2, width / 2, height / 2, 0, 0, 2π)`。

## 14. `src/gift/*`

> 第二阶段已将该模块拆为 `base`、`transport`、`payload`、`preview`、`ui`、`pickers`、`send`、`receive` 和 `index`。`src/gift/gift.js` 现在只做 `export * from "./index.js"`；礼物面板、选择器、礼物草稿和缓存等状态已迁入 `giftState`。

### 14.1 模块级变量

- `GIFT_CLOSE_SELECTOR`, `GIFT_ACTION_SELECTOR`, `GIFT_REJECT_SELECTOR`, `GIFT_ACCEPT_SELECTOR`, `GIFT_ROW_ATTR`；
- `giftPanelCloseOthers`；
- `pendingGiftDeliveries`；
- `pendingBeepGiftReceives`；
- `onlineFriendWaiters`；
- `onlineFriendRequestInFlight`；
- `onlineFriendRequestTimer`；
- `giftSending`；
- `assetByNameCache`；
- `assetByNameSignature`。

### 14.2 导出函数

`setGiftPanelCloseOthers`、`handleGiftAckPacket`、`handleGiftAccountQueryResult`、`giftIcon`、`createGiftLauncher`、`updateGiftBadge`、`positionGiftPanels`、`openGiftPanel`、`closeGiftPanel`、`toggleGiftPanel`、`openReceivedGiftPanel`、`closeReceivedGiftPanel`、`toggleReceivedGiftPanel`、`closeGiftPicker`、`closeGiftConfirm`、`closeGiftUi`、`isGiftUiTarget`、`handleGiftPacket`、`handleGiftBeepPacket`、`purgeOldGifts`、`cleanupGiftUi`。

### 14.3 内部函数分组

- 数据包和送达：`sendGiftChatNotice`, `completeGiftDelivery`, `trackGiftDelivery`, `parseGiftBeepMessage`, `isGiftBeepVersionCompatible`, `sendGiftAck`, `handleGiftBeepAck`, `normalizeOnlineFriends`, `finishOnlineFriendRequest`, `requestOnlineFriends`, `sendGiftBeep`, `sendGift`, `compressGiftPayload`, `decompressGiftPayload`, `validGiftPayload`, `receiveGiftData`；
- 图标和面板：`escapeHtml`, `selfMemberNumber`, `makeGiftId`, `positiveCapacity`, `getWardrobeCapacity`, `getCraftingCapacity`, `giftIcon`, `badgeMarkup`, `createGiftLauncher`, `updateGiftBadge`, `ensureGiftPanel`, `ensureReceivedPanel`, `ensurePicker`, `ensureConfirm`, `applyGiftTheme`, `getGiftAnchor`, `positionGiftPanel`, `positionGiftPicker`, `positionGiftPanels`, `openGiftPanel`, `closeGiftPanel`, `toggleGiftPanel`, `openReceivedGiftPanel`, `closeReceivedGiftPanel`, `toggleReceivedGiftPanel`, `closeGiftPicker`, `closeGiftConfirm`, `closeGiftUi`, `isGiftUiTarget`；
- 选择器：`openTargetPicker`, `openOutfitPicker`, `openCraftPicker`, `openPicker`, `onPickerClick`, `showConfirm`, `onConfirmClick`, `acceptGiftAt`, `onReceivedPanelClick`, `renderReceivedPanel`, `removeReceivedGift`；
- 预览：`renderGiftPanel`, `renderTargetPreview`, `renderItemPreview`, `showGiftNoPreview`, `previewPathsForAsset`, `findAssetByName`, `getCraftPreviewPaths`, `loadImage`, `loadImageFromCandidates`, `drawOutfitPreview`；
- 清理：`purgeOldGifts`, `cleanupGiftUi`。

### 14.4 礼物数据包

房间礼物：

```text
Type     = Hidden
Content  = FairyPostGift
Tag      = FairyPostGift
V        = 1
MV       = 1.6.13
ID       = 礼物 ID
Kind     = outfit | craft
Name     = 名称
D        = LZString/Base64 压缩后的 JSON
Target   = 接收者 MemberNumber
```

送达确认：

```text
Content  = FairyPostGiftAck
Tag      = FairyPostGiftAck
V        = 1
MV       = 1.6.13
ID       = 礼物 ID
To       = 发送者
K        = delivered
```

在线好友通道：

- 使用 `AccountBeep`，`BeepType = FairyPostGiftBeep` / `FairyPostGiftAckBeep`；
- 内容按 `GIFT_BEEP_CHUNK_CHARS` 拆分，JSON 约 800 字符；
- 每 20 条暂停约 1.1 秒；
- 送达超时 `GIFT_DELIVERY_TIMEOUT_MS = 10s`；
- 接收礼物列表上限 `MAX_RECEIVED_GIFTS = 50`；
- 超过 2 分钟的礼物在清理时移除。

## 15. `src/ui/media.js`

导出：

- `registerMediaEntry(entry)`：登记媒体卡片；
- `clearMediaEntry(entry)`：清除媒体、转移记录和 DOM；
- `clearOldMedia(maxAgeMs)`：清理失效或过期媒体；
- `renderDoodleImage(base64, sender, width, height, transferId, options)`；
- `renderEmojiImage(base64, sender, mime, width, height, transferId)`；
- `renderFileCard(base64, transfer)`。

内部：

- `legacyDoodleTransferId(base64)`：对旧涂鸦做 FNV 哈希，生成 `legacy-xxxx` 传输 ID。

媒体卡片通用标记：

- `.ChatMessage.ChatMessageAction`；
- `data-fairy-post="image" | "emoji" | "file"`；
- 涂鸦额外有 `data-fairy-post-transfer-id`；
- 清除按钮会移除图片/文件并插入 `.fairy-post-cleared` 占位。

## 16. `src/ui/voice.js`

导出：

- `formatVoiceDuration(seconds)`；
- `renderVoiceCard(base64, transfer)`。

语音卡片：

- 使用 `Audio` + `URL.createObjectURL`；
- 显示时长、清除按钮；
- 清除时暂停音频、释放 URL、显示“该语音已被清除”。

## 17. `src/ui/styles/`

> 样式已按功能拆分为多个 `.css` 文件，并由 `src/ui/styles/index.js` 按原始顺序聚合成单一字符串；`src/app/ui-shell.js` 注入该字符串。下面列出的样式区域仍然适用。

样式分为以下区域：

- 嵌入/悬浮启动器和工具栏；
- 面板、菜单、表单、按钮和状态提示；
- 表情包网格和底栏；
- 气泡画板、蒙版引导、预览、设置和图片放置层；
- 涂鸦画板、文字浮层、图片放置层；
- 红包、刮刮卡、语音、文件和礼物；
- 分享菜单与 Toast；
- “更多功能”上拉菜单；
- 消息反应容器与信息框；
- 导出按钮的黄色文字；
- 各类隐藏、禁用、激活和响应式状态。

消息反应相关类：

```text
.fairy-post-message-reactions  外层容器
.fairy-post-message-likes      点赞框
.fairy-post-message-strike     划掉框
.fairy-post-message-question   质疑框
.fairy-post-message-struck-text 删除线文本
.fairy-post-export-option      导出选项黄色文字
```

颜色：

- 点赞：`#c2185b`；
- 划掉：`#b00000`；
- 质疑：`#6a1b9a`；
- 导出文字：`#ffd166`。

## 18. `src/app.js`

> 本节描述的是迁移前的 `app.js` 组织方式，保留用于理解启动流程和协议行为。两阶段迁移后，UI 外壳、分享/缓存、礼物和气泡实现已分别迁出；当前文件职责和函数所在模块以 [ARCHITECTURE.md](ARCHITECTURE.md) 为准。

### 18.1 顶部变量和导入

主要导入：

- `state`；
- `decodeImageSource`, `saveCanvasImage`；
- `sleep`, `clamp`, `getNickname`, `getChatTime`, `appendChatCard`, `formatFileSize`, `getFileExtension`, `sanitizeDownloadName`, `base64ToBytes`, `arrayBufferToBase64`, `getPngSize`；
- `protocol.js` 全部传输函数；
- `ui/media.js` 的渲染函数；
- `ui/voice.js`；
- `gift/gift.js` 的礼物 API；
- `bubble/bubble.js` 的气泡 API；
- `peer/presence.js` 和 `peer/icon.js`。

`startApp()` 内模块级变量：

- `PLUGIN_HIDDEN_CONTENTS`：所有由 FairyPost 处理的 Hidden Content 集合；
- `EMOJI_REPO`, `EMOJI_BRANCH`, `EMOJI_DIRECTORY`, `EMOJI_COMPRESS_MAX_DIMENSION`, `EMOJI_COMPRESS_QUALITIES`；预制表情包文件名清单来自构建生成的 `EMOJI_MANIFEST`；
- `shareToastTimer`；
- `CURRENT_MOD_VERSION`；
- 其余状态均在 `state` 中。

### 18.2 函数分组

- 版本和数据包：
  - `parseModVersion`, `isSameMinorVersion`, `findPluginEntry`, `observePluginPeer`, `shouldIgnorePluginPacket`, `localToast`, `onHiddenMessage`；
- 分享：
  - `copyShareLink`, `copyShareTextFallback`, `getShareAnchor`, `updateShareButtonState`, `positionShareMenu`, `ensureShareMenu`, `closeShareMenu`, `toggleShareMenu`, `showShareToast`, `hideShareToast`；
- UI/工具栏：
- `scratchCardIcon`, `onDocumentFocusIn`, `injectStyle`, `ensureLauncher`, `applyLauncherVisibility`, `applyFunctionVisibility`, `createMoreLauncher`, `ensureMoreMenu`, `renderMoreMenu`, `positionMoreMenu`, `openMoreMenu`, `closeMoreMenu`, `toggleMoreMenu`, `openFunctionFromMore`, `getFloatingFunctionButtons`, `setFloatingButtonVisibility`, `getFloatingLauncherWidth`, `toggleLauncherBar`, `removeLauncher`, `removeLegacyLaunchers`, `createUiSwitchLauncher`, `positionFloatingLaunchers`, `installFloatingDrag`, `switchUiMode`, `requestChatLogResize`, `createV2Toolbar`, `updateV2ToolbarState`, `hideV2Ui`, `ensureV2Toolbar`；
- 表情包：
- `emojiCdnUrl`, `emojiRawUrl`, `emojiEntry`, `fetchJsonWithTimeout`, `fetchEmojiRevision`, `loadEmojiItems`, `fetchEmojiSource`, `setEmojiStatus`, `setEmojiLocalStatus`, `setEmojiTooLargeStatus`, `renderEmojiGrid`, `ensureEmojiPanel`, `getEmojiAnchor`, `positionEmojiPanel`, `openEmojiPanel`, `closeEmojiPanel`, `toggleEmojiPanel`, `cleanupEmojiPanel`, `normalizeEmojiMime`, `resolveEmojiMime`, `getEmojiImageSize`, `isValidEmojiDimensions`, `emojiDataUrlPayload`, `createEmojiCompressedPayload`, `sendEmojiRecord`, `sendEmoji`, `sendLocalEmojiFile`；
- 启动器和互斥面板：
  - `createToggleLauncher`, `createEmojiLauncher`, `createShareLauncher`, `createLauncher`, `createFileLauncher`, `createVoiceLauncher`, `createRedPacketLauncher`, `createScratchCardLauncher`, `createCacheLauncher`, `togglePanel`, `openPanel`, `closePanel`, `positionPanel`, `closeOtherPanelsForGift`, `closeOtherPanelsForBubble`；
- 文件面板：
  - `createFilePanel`, `updateFilePanelState`, `setFileStatus`, `selectFile`, `clearFileSelection`, `openFilePicker`, `positionFilePanel`, `openFilePanel`, `closeFilePanel`, `toggleFilePanel`；
- 语音面板：
  - `createVoicePanel`, `setVoiceStatus`, `updateVoicePanelState`, `positionVoicePanel`, `openVoicePanel`, `closeVoicePanel`, `toggleVoicePanel`, `clearVoiceClip`, `pickVoiceMime`, `startVoiceRecording`, `stopVoiceRecording`, `finishVoiceRecording`, `sendVoice`, `cleanupVoicePanel`；
- 红包：
  - `currentMoney`, `changeMoney`, `createRedPacketPanel`, `setRedPacketStatus`, `redPacketFormValue`, `updateRedPacketPanel`, `positionRedPacketPanel`, `openRedPacketPanel`, `closeRedPacketPanel`, `toggleRedPacketPanel`, `randomNormal`, `randomTruncatedNormal`, `splitRedPacket`, `sendRedPacket`, `cleanupRedPacketPanel`, `sendRedPacketReject`, `createRedPacketCard`, `clearRedPacketTimer`, `sendRedPacketClaim`, `scheduleRedPacketRetry`, `claimRedPacket`, `handleRedPacketEnvelope`, `assignRedPacketShare`, `sendRedPacketResult`, `handleRedPacketClaim`, `settleRedPacketClaim`, `handleRedPacketResult`, `handleRedPacketReject`, `cleanupRedPackets`；
- 刮刮卡：
  - `createScratchCardRow`, `createScratchCardPanel`, `setScratchCardStatus`, `scratchCardFormValue`, `updateScratchCardPanel`, `positionScratchCardPanel`, `openScratchCardPanel`, `closeScratchCardPanel`, `toggleScratchCardPanel`, `resetScratchCardForm`, `sendScratchCard`, `cleanupScratchCardPanel`, `createScratchCardCard`, `clearScratchCardTimer`, `sendScratchCardRequest`, `scheduleScratchCardRetry`, `drawScratchCard`, `handleScratchCardEnvelope`, `assignScratchCardDraw`, `sendScratchCardResult`, `sendScratchCardReject`, `handleScratchCardRequest`, `settleScratchCardDraw`, `handleScratchCardResult`, `handleScratchCardReject`, `cleanupScratchCards`；
- 缓存：
  - `createCacheModal`, `openCacheModal`, `closeCacheModal`, `confirmClearCache`；
- 涂鸦画板、菜单和文字：
  - `createPanel`, `applyBoardSize`, `updateResizeHandleTitle`, `beginResize`, `onResizeMove`, `endResize`, `getGameFontFamily`, `getTextOverlayParts`, `getTextScale`, `startTextPlacement`, `measureTextPlacement`, `updateTextOverlayGeometry`, `onTextInput`, `onTextPaste`, `beginTextDrag`, `onTextDragMove`, `endTextDrag`, `beginTextRotate`, `onTextRotateMove`, `endTextRotate`, `confirmTextStage1`, `drawTextPlacement`, `confirmTextStage2`, `cancelTextPlacement`, `finishTextPlacement`, `showTextUI`, `hideTextUI`, `updateTextBar`, `getMenu`, `getMenuButton`, `closeMenus`, `openMenu`, `toggleMenu`, `updateToolButton`, `updateSizeButton`, `updateColorButton`, `updateMenuSelections`, `formatKb`, `updateSizeMeter`, `scheduleSizeMeterUpdate`, `showStatus`, `clearStatus`；
- 涂鸦图像和绘制：
- `openImagePicker`, `guessImageMime`, `importClipboardImage`, `importImageFromUrl`, `startImagePlacement`, `fitContainRect`, `disposePlacementSource`, `showPlacementUI`, `hidePlacementUI`, `updatePlacementBar`, `handlePlacementAction`, `cancelImagePlacement`, `finishImagePlacement`, `confirmCrop`, `backToCrop`, `initialisePlacementStage`, `getPlacementRect`, `renderStage`, `drawPlacementHandles`, `getStagePoint`, `hitPlacementCorner`, `onStagePointerDown`, `onStagePointerMove`, `onStagePointerUp`, `commitImagePlacement`, `exportDoodleBoard`, `clearCanvasWithHistory`, `resetCanvas`, `updateUndoButton`, `pushHistory`, `undoCanvas`, `setDirty`, `getPoint`, `drawBrushDot`, `drawBrushSegment`, `drawShape`, `onPointerDown`, `onPointerMove`, `onPointerUp`, `hexToRgb`, `floodFill`, `trimDoodleForSend`, `loadDoodleImage`, `sendDoodle`, `continueDrawingFromCard`；
- 传输接收：
  - `rememberOutgoing`, `handleLegacySingle`, `transferNoun`, `scheduleIncomingRetry`, `handleIncomingChunk`, `completeIncomingTransfer`, `failIncomingTransfer`, `cleanupIncomingTransfer`, `renderTransferFailure`, `updateTransferFailure`, `requestMissingChunks`, `handleChunkRequest`；
- 消息反应：
  - `findChatMessageElement`, `makeDoodleTargetId`, `parseDoodleTargetId`, `getDoodleTarget`, `findDoodleElement`, `findTargetElement`, `getTargetKindFromEntry`, `messageLikeMembers`, `messageQuestionMembers`, `isMessageStruck`, `isMessageLikedBySelf`, `isMessageQuestionedBySelf`, `addMessageLike`, `removeMessageLike`, `addMessageQuestion`, `removeMessageQuestion`, `findMessageReactionsBox`, `ensureMessageReactionsBox`, `findMessageLikeBox`, `findMessageStrikeBox`, `findMessageQuestionBox`, `renderMessageLikes`, `renderMessageQuestions`, `sendMessageReactionPacket`, `sendMessageLikePacket`, `sendMessageUnlikePacket`, `sendMessageQuestionPacket`, `sendMessageUnquestionPacket`, `likeMessage`, `unlikeMessage`, `questionMessage`, `unquestionMessage`, `applyMessageStrike`, `sendMessageStrikePacket`, `strikeMessage`, `handleMessageLikePacket`, `handleMessageUnlikePacket`, `handleMessageQuestionPacket`, `handleMessageUnquestionPacket`, `handleMessageStrikePacket`, `createMessageLikeMenuItem`, `createMessageQuestionMenuItem`, `createMessageStrikeMenuItem`, `buildChatMessageContextMenuItems`, `installMessageContextMenu`, `cleanupMessageActions`；
- 全局监听与生命周期：
  - `onDocumentPointerDown`, `onDocumentKeyDown`, `onWindowResize`, `uiTick`, `clearTransferState`, `cleanup`, `installHooks`, `registerMessageHandler`, `init`, `boot`。

### 18.3 关键实现

- Hidden 消息处理入口 `onHiddenMessage` 先过滤 `Type`，识别在线玩家，再根据 `shouldIgnorePluginPacket` 丢弃不兼容版本数据；
- `observePluginPeer` 从所有 FairyPost Hidden 数据包的 `MV` 更新在线玩家版本；
- 版本兼容判断只看 `major.minor`；
- 所有插件 Hidden 消息由 `Priority: -5` 的处理器注册，早于 BC 原生 Hidden 处理器；
- 右键菜单通过 `ContextualMenu.registerPlugin("fairy-post", "FairyPost")` 注册 `chatMessage` 菜单项；
- 涂鸦和气泡画板的右键菜单使用独立的 `ContextualMenu` 插件注册自定义上下文，菜单项、剪贴板和快捷键实现见 5.3；
- 所有 FairyPost 聊天卡片统一经 `appendChatCard()` 追加：追加前检查 `TextAreaChatLog` 是否位于底部，原先位于底部时在追加后把滚动位置设为新的 `scrollHeight`；`ChatRoomAppendChat` 不可用或抛错时会回退到直接追加并同样处理滚动。图片卡片在追加后记录是否位于底部及当前 `scrollTop`，图片加载后若原先位于底部且用户未滚动，会再次滚动到新的底部。点赞/质疑/划掉的信息框通过 `runWithChatScrollAtEnd()` 按同一规则处理。
- 消息反应状态以目标 ID 为键，点赞/质疑是 `Map<member, nickname>`，划掉是 `Set<id>`；
- 目标 ID：
  - 聊天消息：`msgid`；
  - 涂鸦：`doodle:<authorMemberNumber>:<transferId>`；
- 信息框外层容器按消息 ID 和 `data-fairy-post-reactions-for` 唯一；
- 信息框顺序由插入策略保证：划掉插入最前，点赞插入质疑之前，质疑追加末尾；
- `likeMessage`/`questionMessage` 在本地状态渲染前先发送数据包；
- `unlikeMessage`/`unquestionMessage` 只删除本地操作者自己的记录；
- `strikeMessage` 仅允许自己发送的聊天消息，并验证原消息 `data-sender`；
- 发送红包成功后的 `localToast` 已移除，不再产生额外聊天提示；
- `exportDoodleBoard` 导出 `state.canvas`；
- 气泡导出和涂鸦导出共用 `saveCanvasImage`。

### 18.4 生命周期

`installHooks` 安装：

- `ChatRoomLoad`：进入房间后执行 `ensureLauncher()`；
- `ChatRoomRun`：执行 `uiTick()`，处理 UI 同步、定位和定时状态；
- `ChatRoomUnload`：嵌入式 UI 下关闭/清理面板和启动器；
- `ChatRoomLeave`：关闭面板、清理传输、消息反应、礼物、气泡和分享菜单；
- `ServerAccountQueryResult`：处理礼物在线好友查询结果；
- `ServerAccountBeep`：处理礼物 Beep；
- `installPeerHooks`、`installBubbleHooks`：安装在线图标和气泡绘制 Hook。

`registerMessageHandler` 使用：

```js
{
    Description: "FairyPost messages",
    Priority: -5,
    Callback: (data, sender) => onHiddenMessage(data, sender),
}
```

`cleanup` 用于卸载当前实例，清理样式、面板、浮动 UI、Hook、事件监听和 `window.__FairyPost` 引用。

## 19. 数据协议汇总

### 19.1 Hidden 消息外层

FairyPost 的跨玩家数据均使用：

```js
{
    Type: "Hidden",
    Content: CONTENT,
    Dictionary: [entry],
    Target: targetMemberNumber, // 可选
}
```

`entry` 中通常包含：

```text
Tag   = Content
V     = 1
MV    = "1.6.13"
```

### 19.2 消息反应

#### 点赞

```text
Content = FairyPostMessageLike
ID      = 消息 msgid 或 doodle:<author>:<transferId>
Kind    = 仅涂鸦时存在，值为 "doodle"
```

#### 取消点赞

```text
Content = FairyPostMessageUnlike
ID      = 同点赞
Kind    = 仅涂鸦时存在
```

#### 质疑

```text
Content = FairyPostMessageQuestion
ID      = 同点赞
Kind    = 仅涂鸦时存在
```

#### 取消质疑

```text
Content = FairyPostMessageUnquestion
ID      = 同点赞
Kind    = 仅涂鸦时存在
```

#### 划掉

```text
Content = FairyPostMessageStrike
ID      = 聊天消息 msgid
```

划掉不包含 `Kind`，目标必须是聊天消息，且发送者必须等于原消息 `data-sender`。

### 19.3 消息反应显示

- 点赞框：粉色；
- 质疑框：紫色；
- 划掉框：红色；
- 点赞/质疑在 5 人以内全部显示，不写人数；超过 5 人显示前 5 个昵称和总人数；
- 划掉框文字为 `${nickname}划掉了这条消息`；
- 三种框同时存在时顺序为：`划掉` → `点赞` → `质疑`；
- 宽度允许时同排，否则自动换行；
- 框体左右由外层容器保留约 20px，信息框自身 margin 约 2px。

### 19.4 在线 Presence

```text
Content = FairyPostPresence
K       = hello
V       = 1.6.13
MV      = 1.6.13
To      = 可选
```

### 19.5 气泡

- `FairyPostBubble`: `Has`, `D`, `PX`, `PY`, `SX`, `SY`；
- `FairyPostBubbleSettings`: `Has`, `PX`, `PY`, `SX`, `SY`；
- `PX` 为相对角色画布中心的 X 偏移；
- `D` 是裁剪后的 PNG Base64；
- 气泡画板 256×256，内容上限 120KB。
- 隐藏气泡时仍保留本地保存内容和预览区，但气泡数据包使用 `Has:false`；删除气泡同样发送 `Has:false`，但会清空本地保存内容。

### 19.6 红包

- `FairyPostRedPacket`: `ID`, `N`(个数), `Total`(总金额)；
- `FairyPostRedPacketClaim`: `ID`, `To`；
- `FairyPostRedPacketResult`: `ID`, `To`, `I`, `N`, `A`；
- `FairyPostRedPacketReject`: `ID`, `To`, `R`；
- 客户端只接受自己发起过 Claim 且在等待中的红包 `Result`；每个红包 ID 的首个有效 `Result` 会注销该 ID，未领取或重复的 `Result` 被忽略。

### 19.7 刮刮卡

- `FairyPostScratchCard`: `ID`, `N`, `M`；
- `FairyPostScratchCardRequest`: `ID`, `To`；
- `FairyPostScratchCardResult`: `ID`, `To`, `I`, `N`, `C`；
- `FairyPostScratchCardReject`: `ID`, `To`, `R`。

### 19.8 礼物

- 房间 Hidden：`FairyPostGift`，字段 `ID`, `Kind`, `Name`, `D`；
- 送达 ACK：`FairyPostGiftAck`，字段 `ID`, `To`, `K="delivered"`；
- 好友 Beep：`FairyPostGiftBeep` / `FairyPostGiftAckBeep`；
- 礼物内容为 JSON 经 `LZString.compressToBase64`（若可用）或 Base64 编码；
- 接收端通过 `parseGiftBeepMessage`、`validGiftPayload` 校验。

## 20. 图像与导出

### 20.1 插入图片流程

1. 本地文件、剪贴板或 URL 得到 `File`/`Blob`；
2. `startImagePlacement()` / `startBubbleImagePlacement()` 解码图片；
3. 进入第 1 阶段：裁剪；
4. 进入第 2 阶段：移动和缩放；
5. 确认后写入 Canvas，并记录撤销历史。

初始缩放：

```js
placement.scale = Math.min(1, placement.maxScale);
```

只有裁剪结果大于画板时才自动缩小。

### 20.2 气泡导入当前气泡

- 从 `bubble.savedContentBase64` 生成 PNG `Blob`；
- 调用 `startBubbleImagePlacement(blob)`；
- 进入同一套裁剪/放置流程；
- 不直接调用 `bubble.ctx.drawImage` 覆盖画板。

### 20.3 导出当前画板

- 涂鸦：`state.canvas`；
- 气泡：`bubble.canvas` 原始 256×256 画板；
- 共用 `saveCanvasImage()`；
- 格式：PNG / JPEG / WebP；
- 支持保存窗口时由 `showSaveFilePicker` 选择位置和格式；
- JPEG 会绘制白色背景；
- 不支持保存窗口时回退 PNG 下载。

## 21. UI 与样式

- `USE_V2_UI = true` 时内置回退默认使用嵌入式 UI；
- 登录并进入聊天室、`window.ChatRoomData` 可用后，`ensureLauncher()` 首次读取 `defaultUiMode`（`embedded` / `floating`）作为当前 `uiMode`；运行期仍可通过切换按钮切换，但不会改写默认设置；
- 两种模式下，面板互斥规则由 `openPanel` / `closeOtherPanels...` 管理；
- 悬浮模式支持拖动整个启动器组；
- 面板元素以 `fairy-post-*` 为 ID/类名前缀；
- 气泡面板使用独立状态对象 `bubble`，礼物使用独立模块状态；
   - 样式均在 `src/ui/styles/` 中，通过 `injectStyle()` 注入到 `<style id="fairy-post-style">`。

## 22. 维护约定

1. 版本号同步位置：
   - `src/constants.js` 的 `MOD_VERSION`；
   - `package.json` 的 `version`；
   - `FairyPost-Loader.user.js` 的 `@version`。
2. 构建：

```bash
pnpm install
pnpm run build
```

3. 生成物：
   - 只提交 `dist/FairyPost.user.js` 作为最终产物；
   - `dist` 中不保留开发用 source map。
   - 构建会先从 `emoji/` 目录重新生成 `src/generated/emoji-manifest.js`。
4. 文档分工：
   - `README.md`：面向用户的安装、功能、使用和常见问题；
   - `document.md`：面向工程师的目录、模块、变量、函数、协议和技术细节。
5. 注释约定：
   - 用户脚本元数据和许可证注释保留；
   - 源码中的开发注释已按交付要求移除；
   - 技术细节集中维护在本文件中。

## 23. 已知技术注意点

- 预制表情包文件名清单由 `build.mjs` 从 `emoji/` 目录生成到 `src/generated/emoji-manifest.js`，运行时不再请求 GitHub / jsDelivr 目录接口；
- 图片 URL 仍通过 GitHub commits API 获取 `emoji` 目录最新 commit SHA，并按该 SHA 构造 CDN / raw 地址；
- 如果最新 commit API 请求失败，图片 URL 回退到 `main` 分支；
- 新增或重命名 `emoji/` 文件后需要重新运行构建，以更新清单和 dist。
- 功能图标显隐保存在 `Player.ExtensionSettings.FairyPost.functionIcons`，默认全部为 true；至少一项为 false 时工具栏显示“更多功能”。
- “更多功能”上拉菜单以 `panelManager` 的 `more` 键注册，参与面板互斥；功能按钮隐藏时对应面板锚点回退到该按钮。
- 涂鸦和气泡画板的“清空”是否记录历史由 `Player.ExtensionSettings.FairyPost.clearHistoryOnClear` 控制，默认 true（“清空功能”中的“清空历史”）；选择“只清空画板”时先记录当前画面到历史再清空，因此可以撤销。打开画板、继续绘制等内部重置仍会清空历史。
- 笔尖与字号模式由 `Player.ExtensionSettings.FairyPost.sizeControlMode` 控制；高级模式使用 `src/ui/size-controls.js` 的平方分布映射，拖动条内部使用 0–4（笔尖）或 0–9（字号）的层级，输入框数值单位为 px，两者双向同步。设置变更后当前工具无需重新选择即可刷新菜单。
- 调色板模式由 `Player.ExtensionSettings.FairyPost.paletteMode` 控制（`simple` / `advanced`，默认 `simple`）；简易模式使用 12 种预制颜色，高级模式在打开颜色菜单时由 `src/ui/color-palette.js` 构建色相板、亮度条、十六进制输入框与白色按钮，并同时用于涂鸦和气泡。颜色按钮的悬停提示始终为“调色板”。
- 涂鸦与气泡画板的右键菜单分别注册为独立的 `ContextualMenu` 插件，并在各自清理流程中卸载；`Ctrl+C` / `Ctrl+V` / `Ctrl+Z` 仅在对应画板打开且焦点不处于输入框或可编辑文字中时生效。
- 插件 DOM UI 使用 `rem` 跟随 2000×1000 主画布的视觉比例缩放：游戏根字体为 `min(4vh, 2vw)`（等于 `40 ×` 主画布比例），而旧设计 `1px` 统一换算为 `1/32rem`，因此相对旧版基础尺寸为 `125%` 再乘以主画布比例。CSS 尺寸已统一换算；JS 中的设计尺寸通过 `uiRem()` / `uiPx()` 处理，面板定位仍使用视觉像素，画板、气泡文字、聊天图片、悬浮工具栏间距等同步缩放。
- 撤销历史步数由 `Player.ExtensionSettings.FairyPost.historyLimitMode` 控制（`unlimited`、`10`、`3`，默认 `3`）；历史裁剪和撤销按钮显示由 `src/core/history.js` 和 `src/core/settings.js` 的 `getHistoryStepLimit()` 配合完成，无限制模式超过 99 步显示“99+”。
- “重置所有设置”通过 `resetFairyPostSettings()` 清空 `Player.ExtensionSettings.FairyPost`（写为空对象 `{}` 后同步）；随后所有设置读取都会回退到默认值，当前设置标签会重新加载并显示默认选项。
- 默认 UI 样式由 `Player.ExtensionSettings.FairyPost.defaultUiMode` 控制（`embedded` / `floating`，默认 `embedded`）；UI 外壳在登录进入聊天室后的首次 `ensureLauncher()` 读取一次，插件先于登录初始化时不会提前锁定默认样式。面板中的修改需要刷新页面后生效，运行期切换只作用于当前页面。
- 设置页滚动条由 `preference-settings.js` 绘制并监听窗口的 `wheel`、`pointerdown`、`pointermove`、`pointerup` 和 `click` 事件；拖动滑块或点击轨道会按滚动范围换算偏移，拖动产生的点击会被抑制以避免误触设置项。
- 气泡面板的“隐藏”按钮不删除本地保存内容和预览区；隐藏时发送 `Has:false` 让其他玩家隐藏，再次点击“显示”时重新发送气泡内容。
- 不同子版本之间按 `major.minor` 判断兼容；
- 1.6.x 之间共享点赞/质疑/划掉等数据包，但旧版本会忽略自己不认识的 Content；
- 礼物在线好友的 Beep 通道不依赖对方是否加载插件，但送达确认需要对方支持对应 Beep 协议；
- 所有画板、消息反应、红包、刮刮卡和礼物数据均只保存在当前页面或当前实例内，刷新后重置。

## 24. 完整函数索引

> 本节索引反映迁移前的源码布局，部分函数现已迁至 `app/`、`feature/`、`bubble/*`、`gift/*` 或 `ui/styles/`；迁移后的结构以 [ARCHITECTURE.md](ARCHITECTURE.md) 为准。

以下索引按源码声明顺序列出各模块的函数名，便于搜索和维护。函数职责见前文对应模块。

### `src/app.js`

```text
parseModVersion
isSameMinorVersion
findPluginEntry
observePluginPeer
shouldIgnorePluginPacket
localToast
copyShareTextFallback
copyShareLink
getShareAnchor
updateShareButtonState
positionShareMenu
ensureShareMenu
closeShareMenu
toggleShareMenu
showShareToast
hideShareToast
scratchCardIcon
onDocumentFocusIn
injectStyle
ensureLauncher
applyLauncherVisibility
toggleLauncherBar
removeLauncher
removeLegacyLaunchers
createUiSwitchLauncher
positionFloatingLaunchers
installFloatingDrag
switchUiMode
requestChatLogResize
createV2Toolbar
updateV2ToolbarState
hideV2Ui
ensureV2Toolbar
emojiCdnUrl
emojiRawUrl
emojiEntry
fetchJsonWithTimeout
fetchEmojiRevision
loadEmojiItems
setEmojiStatus
setEmojiLocalStatus
setEmojiTooLargeStatus
renderEmojiGrid
ensureEmojiPanel
getEmojiAnchor
positionEmojiPanel
openEmojiPanel
closeEmojiPanel
toggleEmojiPanel
cleanupEmojiPanel
normalizeEmojiMime
resolveEmojiMime
getEmojiImageSize
isValidEmojiDimensions
fetchEmojiSource
emojiDataUrlPayload
createEmojiCompressedPayload
sendEmojiRecord
sendEmoji
sendLocalEmojiFile
createToggleLauncher
createEmojiLauncher
createShareLauncher
createLauncher
createFileLauncher
createVoiceLauncher
createRedPacketLauncher
createScratchCardLauncher
createCacheLauncher
togglePanel
openPanel
closePanel
positionPanel
createFilePanel
updateFilePanelState
setFileStatus
selectFile
clearFileSelection
openFilePicker
positionFilePanel
openFilePanel
closeFilePanel
toggleFilePanel
createVoicePanel
setVoiceStatus
updateVoicePanelState
positionVoicePanel
openVoicePanel
closeVoicePanel
toggleVoicePanel
clearVoiceClip
pickVoiceMime
startVoiceRecording
stopVoiceRecording
finishVoiceRecording
sendVoice
cleanupVoicePanel
currentMoney
changeMoney
createRedPacketPanel
setRedPacketStatus
redPacketFormValue
updateRedPacketPanel
positionRedPacketPanel
openRedPacketPanel
closeRedPacketPanel
toggleRedPacketPanel
randomNormal
randomTruncatedNormal
splitRedPacket
sendRedPacket
cleanupRedPacketPanel
sendRedPacketReject
createRedPacketCard
clearRedPacketTimer
sendRedPacketClaim
scheduleRedPacketRetry
claimRedPacket
handleRedPacketEnvelope
assignRedPacketShare
sendRedPacketResult
handleRedPacketClaim
settleRedPacketClaim
handleRedPacketResult
handleRedPacketReject
cleanupRedPackets
createScratchCardRow
createScratchCardPanel
setScratchCardStatus
scratchCardFormValue
updateScratchCardPanel
positionScratchCardPanel
openScratchCardPanel
closeScratchCardPanel
toggleScratchCardPanel
resetScratchCardForm
sendScratchCard
cleanupScratchCardPanel
createScratchCardCard
clearScratchCardTimer
sendScratchCardRequest
scheduleScratchCardRetry
drawScratchCard
handleScratchCardEnvelope
assignScratchCardDraw
sendScratchCardResult
sendScratchCardReject
handleScratchCardRequest
settleScratchCardDraw
handleScratchCardResult
handleScratchCardReject
cleanupScratchCards
createCacheModal
openCacheModal
closeOtherPanelsForGift
closeOtherPanelsForBubble
closeCacheModal
confirmClearCache
createPanel
applyBoardSize
updateResizeHandleTitle
beginResize
onResizeMove
endResize
getGameFontFamily
getTextOverlayParts
getTextScale
startTextPlacement
measureTextPlacement
updateTextOverlayGeometry
onTextInput
onTextPaste
beginTextDrag
onTextDragMove
endTextDrag
beginTextRotate
onTextRotateMove
endTextRotate
confirmTextStage1
drawTextPlacement
confirmTextStage2
cancelTextPlacement
finishTextPlacement
showTextUI
hideTextUI
updateTextBar
getMenu
getMenuButton
closeMenus
openMenu
toggleMenu
updateToolButton
updateSizeButton
updateColorButton
updateMenuSelections
formatKb
updateSizeMeter
scheduleSizeMeterUpdate
showStatus
clearStatus
exportDoodleBoard
openImagePicker
importClipboardImage
guessImageMime
importImageFromUrl
fitContainRect
startImagePlacement
disposePlacementSource
showPlacementUI
hidePlacementUI
updatePlacementBar
handlePlacementAction
cancelImagePlacement
finishImagePlacement
confirmCrop
backToCrop
initialisePlacementStage
getPlacementRect
renderStage
drawPlacementHandles
getStagePoint
hitPlacementCorner
onStagePointerDown
onStagePointerMove
onStagePointerUp
commitImagePlacement
resetCanvas
updateUndoButton
pushHistory
undoCanvas
setDirty
getPoint
drawBrushDot
drawBrushSegment
drawShape
onPointerDown
onPointerMove
onPointerUp
hexToRgb
floodFill
rememberOutgoing
trimDoodleForSend
sendDoodle
loadDoodleImage
continueDrawingFromCard
sendFile
handleLegacySingle
transferNoun
scheduleIncomingRetry
handleIncomingChunk
completeIncomingTransfer
failIncomingTransfer
cleanupIncomingTransfer
renderTransferFailure
updateTransferFailure
requestMissingChunks
handleChunkRequest
findChatMessageElement
makeDoodleTargetId
parseDoodleTargetId
getDoodleTarget
findDoodleElement
findTargetElement
getTargetKindFromEntry
messageLikeMembers
messageQuestionMembers
isMessageStruck
isMessageLikedBySelf
isMessageQuestionedBySelf
addMessageLike
removeMessageLike
addMessageQuestion
removeMessageQuestion
findMessageReactionsBox
ensureMessageReactionsBox
findMessageLikeBox
findMessageStrikeBox
findMessageQuestionBox
renderMessageLikes
renderMessageQuestions
sendMessageReactionPacket
sendMessageLikePacket
sendMessageUnlikePacket
sendMessageQuestionPacket
sendMessageUnquestionPacket
likeMessage
unlikeMessage
questionMessage
unquestionMessage
applyMessageStrike
sendMessageStrikePacket
strikeMessage
handleMessageLikePacket
handleMessageUnlikePacket
handleMessageQuestionPacket
handleMessageUnquestionPacket
handleMessageStrikePacket
createMessageLikeMenuItem
createMessageQuestionMenuItem
createMessageStrikeMenuItem
buildChatMessageContextMenuItems
installMessageContextMenu
cleanupMessageActions
onHiddenMessage
onDocumentPointerDown
onDocumentKeyDown
onWindowResize
uiTick
clearTransferState
cleanup
installHooks
registerMessageHandler
init
boot
startApp
```

### `src/bubble/bubble.js`

```text
formatKb
getBubbleFontFamily
fetchBubbleIconRevision
fetchBubbleBackground
loadBubbleBackgroundImage
applyBubbleBackground
loadBubbleBackground
selfMemberNumber
findBubbleCharacter
rebuildBubbleCharacter
rebuildAllBubbleCharacters
isInRoom
sendBubbleState
announceBubble
sendBubbleHeadSettings
parseBubbleSetting
readBubbleHeadSettings
removeBubbleImageKey
removeBubbleRemote
cleanupUnreferencedBubbleImages
getVisibleBubbleMembers
syncBubbleRemoteVisibility
markAllBubbleRemoteAway
pruneBubbleRemoteCache
cleanupBubbleImageCache
handleBubblePacket
handleBubbleSettingsPacket
getCharacterCanvasUpperOverflow
getCharacterCanvasWidth
getBubbleLayerData
drawBubbleOnCharacterCanvas
onBubbleCharacterDraw
drawBubbleOverhead
installBubbleHooks
setBubblePanelCloseOthers
closeOtherPanelsForBubble
bubbleIcon
createBubbleLauncher
getBubbleAnchor
positionBubblePanel
positionBubblePanelUi
closeBubbleMenus
setBubbleStatus
updateBubbleStatus
updateBubbleUndoButton
updateBubbleSaveButton
setBubbleDirty
restoreBubblePreviewContent
applyBubbleHeadSetting
isBubbleHeadSettingsChanged
updateBubbleHeadConfirmButton
syncBubbleHeadSettingInputs
resetBubbleHeadDraft
discardBubbleHeadDraft
confirmBubbleHeadSettings
onBubbleSettingsInput
onBubbleSettingsChange
pushBubbleHistory
scheduleBubbleSizeUpdate
createBubbleClippedCanvas
updateBubbleSizeMeter
updateBubbleColorButton
updateBubbleToolButton
updateBubbleSizeButton
updateBubbleSizeMenu
renderBubbleToolbarState
ensureBubblePanel
onBubblePanelClick
onBubbleToolbarClick
showBubbleTextPlacementUi
hideBubbleTextPlacementUi
updateBubbleTextGeometry
measureBubbleTextEditor
cancelBubbleText
commitBubbleText
startBubbleText
getBubblePoint
drawBubbleDot
drawBubbleSegment
drawBubbleShape
hexToRgba
floodFillBubble
onBubblePointerDown
onBubblePointerMove
onBubblePointerUp
undoBubble
clearBubbleBoard
saveBubblePreview
importBubbleFromCurrent
exportBubbleBoard
deleteBubblePreview
fitBubbleImageRect
getBubbleStagePoint
getBubblePlacementRect
getBubbleImageDragRect
hitBubbleImageCorner
drawBubbleStageHandles
renderBubbleStage
updateBubblePlacementBar
showBubblePlacementUi
hideBubblePlacementUi
cancelBubbleImagePlacement
confirmBubbleCrop
backToBubbleCrop
commitBubbleImagePlacement
handleBubblePlacementAction
onBubbleStagePointerDown
onBubbleStagePointerMove
onBubbleStagePointerUp
startBubbleImagePlacement
insertBubbleImageFromFile
insertBubbleImageFromClipboard
insertBubbleImageFromUrl
openBubblePanel
closeBubblePanel
toggleBubblePanel
closeBubbleUi
isBubblePanelOpen
isBubbleUiTarget
cleanupBubbleUi
```

### `src/gift/gift.js`

```text
setGiftPanelCloseOthers
closeOtherPanelsForGift
escapeHtml
selfMemberNumber
makeGiftId
positiveCapacity
getWardrobeCapacity
getCraftingCapacity
sendGiftChatNotice
completeGiftDelivery
trackGiftDelivery
parseGiftBeepMessage
isGiftBeepVersionCompatible
sendGiftAck
handleGiftAckPacket
handleGiftBeepAck
normalizeOnlineFriends
finishOnlineFriendRequest
handleGiftAccountQueryResult
requestOnlineFriends
cloneJson
giftIcon
badgeMarkup
createGiftLauncher
updateGiftBadge
ensureGiftPanel
ensureReceivedPanel
ensurePicker
ensureConfirm
applyGiftTheme
getGiftAnchor
positionGiftPanel
positionGiftPicker
positionGiftPanels
openGiftPanel
closeGiftPanel
toggleGiftPanel
openReceivedGiftPanel
closeReceivedGiftPanel
toggleReceivedGiftPanel
closeGiftPicker
closeGiftConfirm
closeGiftUi
isGiftUiTarget
setGiftStatus
renderGiftPanel
renderTargetPreview
renderItemPreview
showGiftNoPreview
previewPathsForAsset
findAssetByName
getCraftPreviewPaths
loadImage
loadImageFromCandidates
drawOutfitPreview
pluginCharacters
onGiftPanelClick
openTargetPicker
openOnlineFriendPicker
openOutfitPicker
openCraftPicker
openPicker
onPickerClick
showConfirm
onConfirmClick
acceptGiftAt
onReceivedPanelClick
renderReceivedPanel
removeReceivedGift
compressGiftPayload
decompressGiftPayload
validGiftPayload
sendGiftBeep
sendGift
receiveGiftData
handleGiftPacket
handleGiftBeepPacket
purgeOldGifts
cleanupGiftUi
```

### `src/peer/presence.js`

```text
selfMemberNumber
isInRoom
isChatRoom
iconsVisible
cleanVersion
parseVersion
isCompatibleVersion
markPeer
sendPresence
announcePresence
handlePresence
ensureTooltip
hidePeerTooltip
updatePeerTooltip
drawPeerFolder
onStatusIcons
onDrawCharacter
resetPresence
cleanupPeerPresence
installPeerHooks
```

### `src/peer/icon.js`

```text
makeFolderIcon
```

### `src/ui/media.js`

```text
legacyDoodleTransferId
registerMediaEntry
clearMediaEntry
clearOldMedia
renderDoodleImage
renderEmojiImage
renderFileCard
```

### `src/ui/voice.js`

```text
formatVoiceDuration
renderVoiceCard
```

### `src/protocol.js`

```text
makeTransferId
splitBase64
buildChunkPayload
sendChunkedTransfer
sendSingleTransfer
isTransferId
expectedChunkLength
isValidBoardSize
isValidEmojiSize
parseIncomingChunk
isLegacySingleEntry
```

### `src/core/image.js`

```text
decodeImageSource
getCanvasExportMime
canvasToBlob
downloadCanvasFallback
saveCanvasImage
```

### `src/core/utils.js`

```text
clamp
getNickname
getChatTime
appendChatCard
formatFileSize
getFileExtension
sanitizeDownloadName
base64ToBytes
arrayBufferToBase64
getPngSize
```

### `FairyPost-Loader.user.js`

```text
loadNext
```
