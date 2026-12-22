# 产品形态与设计边界

**Termdrift 是找词的工具，不是术语题库。** 用户先描述正在做的事，看到一个能解释自己所见的词，点开理解后再继续追问。单个例子要短，词与词的区别要具体。输入描述而不是背关键词，是它与字典的主要区别。

## 为什么第一版做本地 Web

- **独立 Web 是主入口。** 术语流、停顿、列表模式和独立追问窗口都是核心交互，不需要继承聊天界面。Windows 和 macOS 都可从浏览器运行同一份代码，不需要桌面安装包。
- **DeepSeek 是可选模型，不是必需宿主。** 生成术语本质上是场景到结构化字段的转换，追问也是普通消息往来，不需要向运行中的编程 Agent 授予终端或文件权限。使用固定的 [DeepSeek JSON Output](https://api-docs.deepseek.com/guides/json_mode/) API；服务器验证结果，前端不接触密钥。默认用内置样例，不发网络请求。
- **Harness 做后续入口，不 fork 宿主。** [官方扩展手册](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/extension-cookbook.md) 说明插件可读取会话事件并提交后续输入。若以后在开发会话里频繁找词，可以通过用户主动选择的“在术语流探索”入口发送一小段文本，或把一个选中术语交回 Harness 问答。该插件不是第一版，不读账号令牌，不自动导入对话或代码。
- **不先做 Electron 或原生客户端。** 只有系统快捷键、桌面覆盖层等明确需求出现时才考虑；目前 Web 的实现和回归成本更低。

## 验收场景

1. 用“第一次设计 Windows 桌面应用设置页”加载术语；键盘、鼠标、触屏都能打开释义。
2. 弹幕从右向左移动。用户能暂停、调速或切换静态列表；系统减少动态效果时默认静态。
3. 悬停显示短释义；锁定一条后看例子及易混区别，不用追着文字跑。
4. 点击追问打开同源的独立学习窗口，带上当前场景与该词；不会把场景写进 URL。
5. 演示区不冒充 AI；在线生成失败不把旧场景的结果当新结果，用户可以重试。
6. 默认只监听本机。在线模式明确告知会向 DeepSeek 发送本次场景和所问内容；不上传文件，不自动读取聊天历史。

## DSH plugin path

The standalone interface remains the shared UI. The DSH bundle registers owner-only exact routes on the authenticated Web carrier, mounts the shared UI in a same-origin panel, and uses the configured default model through the host LLM service. Explicit submissions only; no session log access, file tools, credentials, background calls or external listener. The direct API path remains confined to standalone mode.
