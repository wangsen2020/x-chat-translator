# 1.14.2 · XTrans

- 图片悬停时显示翻译图标，与 XDown 共用图片右上角操作区，提示和无障碍名称跟随浏览器语言。
- 详情图、放大图和私信图片统一共享操作行，下载固定在右、翻译在左，不受扩展加载顺序影响；支持键盘焦点提示及失效清理，保留下载按钮。
- 图片放大拖动后，翻译失败提示避开共享操作行并约束在可见区域，避免遮挡下载按钮。
- 图片翻译比较窗保留完整标题与可换行操作栏，关闭按钮固定在右上角；修复 Tesseract 备用 OCR 将短横幅中的高置信度多词标题误过滤为无文字的问题。

# 1.14.1 · XTrans

- 集成纯代码本地 OCR 图片翻译流水线（PP-OCRv4 + Tesseract SIMD 兜底、背景修补、CJK 字号字重匹配与 Logo 旁文字保留），与现有 4 引擎场景配置统一（默认 Google Translate，可配置 Gemini API / Ollama / AgentRelay），支持悬停翻译与缩放/原图对比/复制/保存/全屏弹窗。
- 优化 Logo 旁文字识别规则，全图范围内紧邻二维 Logo 图形的短文本（如 `HACKEN`、`Audited by`）自动保留不翻译。
- 移除未使用的非 SIMD `tesseract-core-lstm.wasm.js`，安装包体积减少 3.72 MB。
- 新增共享可搜索语言选择组件（`language-select.js`），接入弹窗、设置页、回评/引用预览与私信侧栏，支持多语种、去重音与语言码即时筛选。
- 优化弹窗国际化布局：标签与 `?` 独立一行、全宽 `30px` 下拉独立一行、三个开关统一右置两端对齐，全面使用 CSS 逻辑属性兼容 RTL。

# 1.12.1 · XTrans

- 语言选择以语言自称优先，后接界面译名，例如「বাংলা · 孟加拉语」；弹窗、阅读设置、回复和私信收发统一显示。
- 自称与译名相同时只显示一次，明确区分文字体系和地区变体；没有可靠自称的少数语言保留英文名，避免只显示中文。
- 区分浏览器语言与实际界面语言，英文回退时使用正确的语言与排版标记；默认阅读语言保留文字体系与地区信息。
- 修正“母语不翻译”误将简繁中文及不同文字体系视作同一目标、从而漏译的问题。
- 私信侧栏适配从右向左页面，修复收起后重复计算导致列宽增长的问题；发送按钮识别不再依赖中文或英文文字。
- 修正多语提示框越界，补全导航无障碍标签和译文语言标记，并同步隐私提示中的翻译引擎说明。

# 1.12.0 · XTrans

- 将翻译目标语言扩展为 Google Translate 网页当前完整的 249 个选项，加入孟加拉语、印地语、乌尔都语、繁体中文、粤语等，并同步五语语言名称。
- 弹窗、阅读设置、回复预览及私信收发共用完整语言列表；支持三位、地区及文字体系语言码，修复后端校验拦截新语言的问题。
- 浏览器默认语言支持孟加拉语等新增语种，兼容希伯来语、菲律宾语、爪哇语及挪威语的服务代码别名。

- 长帖按可见段落懒翻译，保留链接、emoji 和原文切换。
- 回复预览支持复制与填入编辑器，对确认的非 Premium 账号显示长度提示，并兼容长回复 NoteTweet 发送。

# 1.9.8 · XTrans

- 修复翻译设置页（`options.js`）在点击“试译 2 条示例”、测试/保存 Ollama / Gemini / AgentRelay 配置或刷新会话时，因未缓存已授权权限、或在 `await` 异步操作之后调用 `chrome.permissions.request` 以及 `#trial` 权限校验位于 `try/catch` 外部而触发 `Uncaught (in promise) Error: This function must be called during a user gesture` 的问题；已改为初始化同步缓存已授权限、合并前置批量授权并补充五语 `ollamaPermissionDenied` 提示。

# 1.9.7 · XTrans

- 收敛回复上下文提取时的排除范围至输入框包装容器本身（不再排除整个 `<form>` 或 `[data-composer]`），彻底修复信息流弹窗回复无法读取原帖语种的问题。

# 1.9.6 · XTrans

- 修复新版回复弹窗（`in_reply_to`）中 `<form>` 同时包裹原帖与 `[data-composer]` 导致 `postText`/`language` 提取被过滤、无法识别原帖语种与 `postId` 的问题。

# 1.9.5 · XTrans

- 修复在带引用帖（`embedded-tweet-frame`）的帖子下回复时误取引用帖 `postId`、导致提交校验报“草稿或回复对象已变化”无法发送的问题。

# 1.9.4 · XTrans

- 修复新版回复弹窗原帖缺少 `lang` 属性时无法提取原帖正文、导致“跟随帖子”语言识别失败（提示“无法确认帖子语言”）从而无法回车发送的问题。

# 1.9.3 · XTrans

- 修复新版 X（`x-web`）改用 `https://api.x.com/graphql/.../CreateTweet` 域名发送帖子/回复时，拦截器未匹配域名导致译文未替换且一直卡在“正在发送译文...”的问题。

# 1.9.2 · XTrans

- 修复新版 X 信息流弹窗回复框（`[role="dialog"]` 无 `/status/` 链接）与独立发帖框（`kind: 'post'`）无法挂载译文预览的问题。

# 1.9.1 · XTrans

- 新增共享 DOM 适配层 `dom-adapter.js`（同时注入 `MAIN` 与 `ISOLATED` 世界），集中管理帖子、文章、回复输入框/发送按钮、DM 聊天等选择器。
- 为帖子正文与新版 `data-composer="v1"` 回复输入框（`<textarea>` + `data-slot="xds-button"`）提供“主选择器 -> 特征降级”多级匹配策略。
- 新增运行时 DOM 健壮性自检与降级/失配告警（`XCTDom.diagnostics` + `console.warn`）。

# 1.9.0 · XTrans

- Add local Ollama translation for all five scenes with `think: false` on every request.
- Keep article block lazy translation and the shared bounded cache, separated by model, scene and no-thinking mode.

# 1.8.1 · XTrans

- 适配 X 新版帖子 DOM（`tweetText` testid 移除），恢复帖子翻译

# 1.8.0 · XTrans

- Add an Article translation category: collect only visible text blocks in article details, reuse per-block persistent caches, and keep article/post cache namespaces and engine assignments separate. Existing configurations inherit the post engine.

- Refine Preferences spacing and label/help grouping; keep reading-language guidance next to its selector and retain shared switch, focus and control styles.
- Rename the visible brand to XTrans and describe translation across X posts, replies, quote comments, and DMs. Existing extension identity, settings, and URLs are retained.
- Add a default-on Preferences switch to skip posts in the reading language and reply/quote drafts already in the target language before making translation requests.
- Keep programmatic publishing clicks, including XFollower follow-queue quotes, on the original-text path; only direct user clicks or Enter opt into translated sending.
- Support quote-post comment previews and native-send interception with draft/target validation and unknown-result replay protection.

# 版本记录

## 1.7.5

- 将 `nativeMessaging` 从必需权限（`permissions`）调整为可选权限（`optional_permissions`），仅在用户主动点击启用 AgentRelay 时按需申请，避免老版本升级触发强制新权限弹窗。

## 1.7.4

- 修复扩展重载后旧页面内容脚本执行 `stop()` 清理监听器时因 `chrome.storage` 失效抛出 `Cannot read properties of undefined (reading 'onChanged')` 的问题。

## 1.7.3

- 修复 X.com 在候选菜单关闭后仍残留 `aria-activedescendant="typeaheadFocus-..."` 导致正常回车发送被误判放行的问题：仅在 `aria-expanded="true"` 或存在可见候选条目时放行回车，正常正文按 `Enter` 立即发送译文。

## 1.7.2

- 修复评论回复输入 `@mention` / `#hashtag` 自动补全列表展开时按 `Enter` 被误拦截并直接发布的问题，自动放行候选菜单的回车选词。

## 1.7.1

- 精简工具栏弹窗 `popup.html` 文案，将冗长说明收敛为 `14px` `#769287` 圆圈问号悬浮/聚焦提示，消除弹窗滚动条。

## 1.7.0

- 评论回复预览头部新增“引擎”快速切换下拉框，切换后持久化至 `replyEngine` 并立即重译当前草稿。
- 优化快速输入与中文 IME 场景：Gemini 与 AgentRelay 回复防抖 `900ms`、AI 单飞锁 `aiBusy` 仅发送最新草稿、命中内存/IndexedDB 缓存即刻返回，并补充 `characterData` 与 `compositionend` 监听确保最后一次输入必定触发翻译。
- 语言识别优先使用 Chrome 内置离线 `LanguageDetector`，`chrome.i18n.detectLanguage` 兜底，并放开全语种代码支持（如越南语 `vi`）。
- 阻断预览卡片内鼠标/指针/焦点事件向 X.com 编辑器容器冒泡，修复原生下拉框闪退；将“跟随帖子语言”精简为“跟随帖子”（英文 `Follow post`）并配备圆圈问号提示。

## 1.6.0

- 新增 Gemini API（BYOK）翻译引擎，支持一键打开 Google AI Studio 获取免费 Key、连通性测试、模型选择（默认 `gemini-flash-lite-latest`）与持久缓存批量翻译。
- 将帖子翻译、评论翻译、私信收到、私信发送四个场景的翻译引擎拆分为独立配置，支持自由组合 `Google Translate`、`Gemini API` 与 `AgentRelay`。
- 接入 AgentRelay Chrome Native Messaging 管道（`com.goodexts.agentrelay`），支持一键检测本机安装/运行状态并自动交换地址与访问令牌；未安装或未启动时弹出引导弹窗。
- 重构设置页为左侧导航 + 右侧工作区，并在翻译引擎页采用左引擎列表 + 右配置与测试预览的两栏结构；偏好设置新增“跟随默认 / 白天 / 黑夜”外观主题切换。
- 工具栏弹窗 `popup.html` 新增“基础设置 | 高级设置”双标签切换，点击“高级设置”直接打开完整设置页。
- 修复点击帖子译文区未将点击事件传导至被翻译推文节点的问题，同时保留内嵌按钮交互与划词选区不误跳。

## 1.5.1（本地开发版）

- 评论工具栏相邻图标按钮间距统一为 10 px，并收紧译文卡片留白。等待指示放到翻译状态旁，避免加载时目标语言控件跳动。
- 评论浮窗、工具栏弹窗、设置页和私信设置的下拉箭头统一距右边框 10 px，保留键盘焦点与高对比模式支持。

## 1.5.0（本地开发版）

- 新增评论译文浮窗，保持输入框原文，默认跟随被回复帖子语言，支持手动选择目标语言。
- popup 新增默认开启的评论翻译开关；浮窗新增默认开启的拦截发送开关，关闭后仅预览并恢复 X 原生键盘与按钮。
- Enter 和原生回复按钮发送译文；校验草稿与回复对象，只改写本次原生请求正文，不替换编辑器内容。保留输入法选字和 Shift + Enter 换行。
- 复用 Google / AgentRelay 当前引擎、持久缓存和幂等任务；新增慢速 loading、等待发送、草稿变化取消及结果未知时查询原任务。

## 1.4.2

- 从 AgentRelay 本地服务动态拉取所有可提供的 AI 引擎列表，杜绝前端死编码；支持 Codex、Antigravity、Antigravity (ACP)、Grok CLI、Grok Bot、DeepSeek Harness、WorkBuddy 等全部就绪服务。
- 遵循用户全局紧凑 UI 规范：普通输入框、下拉框、操作按钮高度严格统一为 30px、字号统一 12px，下拉框倒三角距离右侧严格为 10px，组内相邻水平间距明确统一为 10px。
- 优化切换 AI 引擎交互，切换后自动刷新当前引擎的会话列表，刷新按钮同步刷新可用引擎与会话。

## 1.4.1

- 服务离线时在提交前显示连接错误，启动服务后可以重试。
- 识别 AgentRelay 返回的 Codex 原生轮次失败或中断，释放旧任务占用；保留未知任务的原 ID 查询恢复。
- 重试时清理上轮错误，避免等待过程再次显示旧失败。

## 1.4.0

- 帖子译文旁新增 AI 教程图标，支持悬停、键盘提示及五语言可访问名称。
- 官方产品与 AgentRelay 设置教程由 GoodExts 提供。

## 1.3.0（本地开发版）

- 帖子成功译文按服务、引擎、会话、目标语言和原文持久缓存。刷新后复用已有译文，混合批次只请求缺失条目。私信沿用内存缓存。

## 1.2.0（本地开发版）

- 双栏设置页新增帖子翻译引擎、批量试译和逐帖原位替换。
- AgentRelay 等待期间保留原文，支持长等待提示、减少动画和查询原任务。

## 1.1.1（本地候选）

- 根据五语言搜索补全和同类商店用词优化标题、摘要、介绍和常见问题。
- 保留原文预览、帖子翻译与私信边界；不增加功能或更改权限。
- 保留已提交 1.1.0 的元数据与文案快照，不覆盖审核包。

## 1.1.0（已提交商店审核）

- 界面跟随浏览器语言：简体中文、英语、拉美西班牙语、日语、韩语。
- 本地化聊天预览、设置、帖子译文、弹窗和错误提示，保留用户已选目标语言。
- 补齐五语言商店说明、截图和国际化回归测试。

## 1.0.1 — 2026-10-24

- 修复 X 将发送委托函数改为 `$Pl` 后，因旧匹配规则不接受 `$` 而无法发送的问题。
- 识别依据改为五参数按顺序转发的结构，兼容合法的 `$` 名称、参数重命名、空白、具名函数与继承层级变化。
- 检查全部候选，存在多个不同入口时停止发送；不调用 getter，不通过试发消息探测方法。
- 保留中文草稿、当前会话/附件/编辑状态校验、并发锁及成功后清空行为。

## 1.0.0 — 2026-10-22

首个本地正式版本，整合 0.1–0.4 系列功能：

- X Chat 中文草稿保持不变，独立浮窗预览译文，Enter/发送按钮发送译文，成功后清空草稿及预览。
- 私信接收翻译、原文显示设置、会话发送语言记忆。
- 右侧 300px 可收起设置栏，随 X 明亮、暗黑、暗蓝主题适配。
- 首页、推荐、帖子详情和回复的双语正文，滚动加载、重试、长文分段。
- 当前页面最多 500 条 LRU 翻译缓存、相同请求去重、接收/帖子翻译最多 4 个并行请求。
- 定稿黑灰立体图标、工具栏设置弹窗。

发版前修复与补充：

- 关闭发送翻译后放行原生发送。
- 私信翻译失败时保留原文，提供重试按钮。
- 页面发送桥接增加并发锁；超时提示先核对消息，避免重复发送。
- X 主布局节点缺失时暂缓挂载，不再访问空节点样式。
- 隐私说明、服务端解析/聊天/帖子回归脚本、白名单打包与 SHA-256 校验。

## 0.4.0–0.4.3

新增帖子双语翻译、弹窗开关与语言同步；图标逐步调整为黑灰立体气泡，去掉底板描边，保留“文”部分遮挡的效果。

## 0.3.0–0.3.9

完善主题、侧栏宽度与层级、共享缓存、扩展图标注册、工具栏弹窗。
