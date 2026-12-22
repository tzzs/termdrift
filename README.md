# Termdrift · 术语流

给一个场景，让可能用得上的术语从屏幕右边流过来。悬停看一句解释，点开看例子和区别，再开独立窗口继续追问。

## DeepSeek Harness 插件（推荐）

有 DSH 的用户不必再配置 Termdrift 专用 API Key。插件复用当前 DSH web profile 已配置的默认模型，通过 DSH 的 `ctx.llm.prepareCall` 发起请求；没有硬编码模型或供应商。

从源码安装（先克隆本仓库并选择包含插件的分支）：

```sh
dsh plugin --profile web add /absolute/path/to/termdrift
dsh --profile web --port 0
```

Windows 使用对应的绝对路径，例如 `E:\workspaces\termdrift`。在 DSH 安装 CLI 后运行命令；打开 DSH 启动给出的页面，从左侧选择 **术语流 / Termdrift**。如果 DSH 尚未配置可用模型，请先在 DSH 中登录或配置模型，而不用再给 Termdrift 填密钥。

- 插件通过宿主注册经过身份验证的路由与侧栏/主面板，不启动第二个 HTTP 服务。
- 只允许 DSH owner 使用；不会遍历现有会话、访问工作区文件、调用工具或读取凭据。
- 只有点击生成或发送问题时，显式提交的场景、词条和当前追问历史才由 DSH 发送到已配置模型；不会自动发起模型请求。
- 保留中文/English 切换、四条弹幕、悬停释义及独立追问页面。默认模型未配置或调用失败会显示错误，而不会伪装成 AI 答案。

目前以随 Mac 应用安装的 DSH Web profile (0.3.0-rc.2) 进行了真实安装与端到端验证：使用独立临时 profile 和本机模拟模型，未消耗真实账号额度。Windows 桌面壳和真实账号尚需实机验收。插件包暂未发布到 npm。

## 在本机独立运行

需要 Node.js 22 或更新版本，不需要安装 npm 依赖。

```sh
npm start
```

打开 <http://127.0.0.1:4173>。默认是离线演示，试试「Windows 设置页」「战术 FPS」或「AI 开发」三个场景。未匹配到演示主题时，界面不会把近似样例当作这个场景的答案。

## 可选 DeepSeek

只在当前启动环境设置 `DEEPSEEK_API_KEY`，然后重新启动。不要把密钥写到前端、提交进 Git、贴进聊天或发给别人。在线模式会把这次输入的场景、选中的词和本窗口的问答发给 DeepSeek；不会读取文件或现有 AI 会话；DSH 插件模式使用上述独立的 Harness 适配器。默认只监听本机，不要直接暴露到公网。

PowerShell 7 可用 `$env:DEEPSEEK_API_KEY = Read-Host -MaskInput` 临时录入；macOS 用户可以通过本机秘密管理器注入环境变量。请在应用里只提交你愿意发送给模型的内容。

## 验证

```sh
npm test
```

设计取舍见 [产品决策](docs/product-decision.md)。MIT。

### Language / 语言

Use the **中 / EN** controls in the header to switch interface and definitions immediately (including all offline examples). The current language is the prominent term name, with the other language as a smaller reference. Language preference is stored locally. Follow-up answers use the selected language; existing message text and custom input stay unchanged.

右上角 **中 / EN** 切换界面及释义，当前语言为主标题，另一种语言保留为小字对照；语言偏好保存在浏览器。追问按当前语言回答，保留已输入的内容和原有对话。
