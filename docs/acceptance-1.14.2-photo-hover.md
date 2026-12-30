# XTrans 1.14.2 图片 hover 操作联动（本地）

本轮继续 `feature/photo-hover-actions`，保留原有未提交 1.14.2 版本和 README 改动。仅修改 XTrans；不提交、推送、发布，不修改官网或 XDown。没有安装第二个实例，也没有读取真实私信。

## 共享协议

- 父容器的直接子元素 `[data-goodexts-photo-actions]`；仅在不存在时创建。行采用现有 `row-reverse`、`direction:ltr`、`gap:6px`、`top/right:6px`。
- XDown `.xvd-slot.xvd-photo-action[data-goodexts-download]` 为 `order:-1`；XTrans `.xct-photo-action[data-goodexts-translate]` 为 `order:1`。按钮均 32 px，下载在物理右侧，翻译在左侧，与 DOM 插入顺序和宿主 RTL 方向无关。行内方向只确定图标顺序，不覆盖宿主页方向。
- 优先复用最近祖先已有的直属共享行。没有共享行时，父容器依次取 photo 链接的 parent、`[data-testid="tweetPhoto"]`、图片 parent；若父容器本身为 `a/button`，再上移一级以免嵌套按钮。此 fallback 已与 XDown 会话确认。
- 翻译图标在图片 hover 或图片控件的键盘焦点时出现；没有常驻文字，名称和 hover/focus tips 使用现有 `imgTranslateBtn` / `imgTranslating` 本地化键。
- 通过 `composedPath` 支持 open Shadow DOM 图片事件。移开、禁用或扩展失效时清理自己的图标；共享行仍有下载按钮时保留共享 DOM。临时定位样式仅在不影响另一动作时恢复。

## 实际验证

`tests/photo-hover-actions.test.cjs` 连接现有 Chrome CDP 9222，创建并最终关闭隔离 context。图片由 canvas 本地产生，翻译请求由 stub 处理失败状态，没有真实外传、下载或模型调用。

- 英、简中、日、韩、拉美西语，以及阿拉伯语宿主页上的英文回退，共 6 个语言配置。
- 下载先加载和翻译先加载，分别覆盖详情图、放大图、私信 open-shadow 图片。
- 实测按钮 32 × 32 px、水平间距 6 px、纵向同排、每个容器只有一条共享行；隐藏翻译后下载仍可见。
- 900 px 和 390 px 窗口；键盘 focus tips 可见且不越界，移开鼠标时保持焦点，失焦时隐藏。
- 只有主动点击才发出模拟翻译请求；失败提示出现。扩展失效后移除翻译 UI，三个下载动作保留。
- `node --check images.js`、`node tests/image-translation.test.cjs` 和 `node tests/i18n.test.cjs` 通过。仅执行增量检查，没有全量回归。
- 实看截图 `C:/jtmp/xtrans-photo-hover/download-first-focus.png`、`translate-first-focus.png`、`ar-translate-first-390.png`；JSON 记录在同目录 `receipt.json`。

共享行测试使用协议兼容的下载动作夹具，并非整段 XDown 生产脚本；双扩展实际脚本联测由 XDown 会话负责。当前无本模块阻塞。没有在真实私信中操作，也没有重载正在运行的用户扩展；本地源码版本为 1.14.2，夹具运行的是当前实际 `images.js`。

## 三脚本联测反馈：失败提示遮挡下载

后续联测反馈：XZoom 放大至 1:1 并拖动后，图片 top 为负数，旧的错误提示按图片位置钳到顶端，可能在 4.5 秒展示期间拦截下载点击。本轮在同一未发布的 1.14.2 中修复 `showToast`：按实际本地化文案测量提示尺寸，优先置于最近共享操作行下方；空间不足时选上方或侧边，长提示使用可滚动的空闲区域。位置约束在可见窗口内，滚动及窗口变化时重新定位，不改变下载按钮或请求逻辑。

原增量 UI 测试补充了负 top、放大拖动后的失败路径：6 个语言配置、两种加载顺序，分别在 900 / 390 px 检查提示边界与操作行不相交，并用真实鼠标输入断言下载动作收到完整的 `mousedown`、`mouseup`、`click`。检查通过，实看 `C:/jtmp/xtrans-photo-hover/translate-first-zoom-error-390.png`，没有调用真实下载或读取私信。等待对方用三份实际脚本复验同一反馈场景；本轮未改其他仓库、未提交或发布。

## 9222 真实公开多图帖与上线前检查

运行环境复核：XTrans 是本仓库 `UNPACKED` 开发实例，已加载版本 1.14.1；磁盘待验源码为 1.14.2。XDown 1.8.1 和 XZoom 1.0.1 是商店实例。本轮未替换、重载或新增扩展实例。仅在自己新建的公开帖标签中，将当前 `images.js` 注入既有 XTrans 隔离世界，复用真实 1.14.1 后台 OCR / Google 请求；运行版本与源码补验明确区分，未改用户设置。

| 公开帖 | 实测 |
| --- | --- |
| `https://x.com/NASAHubble/status/2137934443599769949` | 4 图逐一 hover 可用；真实点击约 5.9 秒显示 `PP-OCRv4 · Google` 比较图。 |
| `https://x.com/NASAHubble/status/2135770967997587882` | 2 图 hover 可用；点击返回“未在图片中识别到清晰文字”的可见提示。该提示本身不证明备用 OCR 识别成功，备用流程另行隔离验证。 |
| `https://x.com/esa/status/2137926636368465920` | 5 图全部 hover 可用，第 5 张真实翻译约 4.1 秒成功，原生 `/photo/5` 可打开。 |
| `https://x.com/esa/status/2133934925309182283` | 9 图全部 hover 可用，第 9 张真实翻译约 4.0 秒成功；`/photo/5` 到 `/photo/9` 的真实大图页逐一 hover 通过，所选图片 URL 互不相同。没有 XTrans 四图截断，无需为数量改解析逻辑。 |

当前 XDown 的实际 `content.js` 通过 esbuild 只读打包，在自己的真实公开帖标签新建隔离世界，以空操作下载 API 注入；与当前 XTrans UI 共存。在 900 / 390 px × 详情 / 第 9 张大图共 4 项中，共享行 32 px / 6 px、下载右翻译左、原生鼠标命中均通过。鼠标事件在测试捕获层阻止实际下载，没有保存或上传媒体。未执行 XDown 同目录验收脚本中的下载行为，也未修改其他仓库。

实看真实比较窗发现窄宽度标题被挤到单字，已局部修复为标题独立一行、操作栏按需换行、关闭按钮固定右上角。6 个语言配置的 390 px 成功比较窗专项通过，无操作栏横向溢出。

备用 OCR 隔离验收：在同一 Chrome 的新隔离 context 中加载本仓库真实 offscreen 代码与 WASM，故意让 PP-OCR 模型请求失败，使用自行绘制的清晰英文横幅测试真实 Tesseract。初次发现 Tesseract 已正确识别但尺寸过滤丢弃标题；修复限定为置信度至少 85、至少两词且至少 8 个非空白字符的标题，放宽尺寸上限，保留低置信度及单词品牌的原有限制和后续 Logo 过滤。实际 fallback 重验返回 `ocrEngine: tesseract` 和 `HELLO WORLD`；对应增量单测同时覆盖正例、低置信度及大字号单词品牌反例。

备用模型限制：目前 Tesseract 使用 `eng`，首次会 GET 下载英文语言包（观测到 jsDelivr 请求），本轮未上传测试图片；不能宣称首次无网可用或备用覆盖所有语言。此处故障注入只影响新隔离 context，没有中断真实扩展后台或用户任务。

证据：`C:/jtmp/xtrans-real-public-qa/` 下 `environment.json`、`live-receipt.json`、`esa-receipt.json`、`viewers-receipt.json`、`coexist-receipt.json`、`ocr-fallback-receipt.json` 及裁切图片；只关闭本轮自己创建的标签 / context。上线前版本仍为本地待发布 1.14.2，未提交、推送或发布。

## 正式发行范围与过程

随后用户授权发布本插件 1.14.2。发版盘点仅有一个工作树及 `feature/photo-hover-actions`，没有遗漏特性或排除项；`master` / `develop` 中的 1.14.1 已实现内容保留，本轮同步推送既有祖先提交。项目没有另设 doc 技能，本记录沿用现有验收文档流程，四语 README 与图片隐私说明随版本同步。

最终包必须从 Git Flow 收尾后的生产检出内容重建。在独立测试 profile 中，用原 1.14.1 ZIP 与正式 1.14.2 ZIP 解压内容验证同 ID 升级和设置保留，并验证 1.14.2 首次加载、弹窗和实际自动注入的图片入口；此为真实 Chromium 的解压包生命周期验证，不等同于商店 CRX 自动更新验收。测试不改变用户 9222 实例。本轮沿用原商店 ID、标题/简介、详情、截图、站点关联和有效声明，不变更可见性或分发比例；正常提审并在审核通过后自动发布，不创建额外 GitHub 二进制 Release。最终 Git/包摘要、生命周期和 API 回执位于 `C:/jtmp/xtrans-release-1.14.2/`，审核状态与公开版本分别报告。

```powershell
$env:NODE_PATH = 'C:/jtmp/xtrans-language-tools/node_modules'
node tests/photo-hover-actions.test.cjs
node tests/image-translation.test.cjs
node tests/i18n.test.cjs
```
