# Termdrift · 术语流

给一个场景，让可能用得上的术语从屏幕右边流过来。悬停看一句解释，点开看例子和区别，再开独立窗口继续追问。

## 在本机运行

需要 Node.js 22 或更新版本，不需要安装 npm 依赖。

```sh
npm start
```

打开 <http://127.0.0.1:4173>。默认是离线演示，试试「Windows 设置页」「战术 FPS」或「AI 开发」三个场景。未匹配到演示主题时，界面不会把近似样例当作这个场景的答案。

## 可选 DeepSeek

只在当前启动环境设置 `DEEPSEEK_API_KEY`，然后重新启动。不要把密钥写到前端、提交进 Git、贴进聊天或发给别人。在线模式会把这次输入的场景、选中的词和本窗口的问答发给 DeepSeek；不会读取文件或现有 AI 会话，也不自动接入 DeepSeek Harness。默认只监听本机，不要直接暴露到公网。

PowerShell 7 可用 `$env:DEEPSEEK_API_KEY = Read-Host -MaskInput` 临时录入；macOS 用户可以通过本机秘密管理器注入环境变量。请在应用里只提交你愿意发送给模型的内容。

## 验证

```sh
npm test
```

设计取舍见 [产品决策](docs/product-decision.md)。MIT。

### Language / 语言

Use the **中 / EN** controls in the header to switch interface and definitions immediately (including all offline examples). The current language is the prominent term name, with the other language as a smaller reference. Language preference is stored locally. Follow-up answers use the selected language; existing message text and custom input stay unchanged.

右上角 **中 / EN** 切换界面及释义，当前语言为主标题，另一种语言保留为小字对照；语言偏好保存在浏览器。追问按当前语言回答，保留已输入的内容和原有对话。
