const strings = {
  "DSH · 已连接":"DSH · Connected",
  "使用 DSH 当前默认模型，仅在提交场景或问题后发送内容。":"Uses the default DSH model. Content is sent only when you submit a scene or question.",
  "请先在 DSH 中登录并选择可用模型，然后重试。":"Sign in and select an available model in DSH, then try again.",
  "Termdrift · 术语流":"Termdrift · Explore",
  "Termdrift · 术语追问":"Termdrift · Explore a term",
  "Termdrift 术语流":"Termdrift",
  "返回 Termdrift 术语流":"Back to Termdrift",
  "术语流":"Word stream",
  "连接中":"Connecting",
  "离线词库":"Offline library",
  "DeepSeek · 联网":"DeepSeek · Online",
  "服务未连接":"Service unavailable",
  "找到那个词":"Find the right word",
  "。":".",
  "描述你想了解的场景":"Describe a scenario",
  "例如：多人射击游戏的战术沟通":"e.g. designing a game's interface",
  "生成术语":"Discover",
  "示例场景":"Example scenarios",
  "试试":"Try",
  "Windows 设置":"Windows settings",
  "UI 设计":"UI design",
  "射击游戏":"Shooter games",
  "术语探索":"Explore terms",
  "悬停释义":"Hover to define",
  "点开详情":"Click for details",
  "即时释义":"Quick definition",
  "播放设置":"Playback settings",
  "暂停滚动":"Pause",
  "继续滚动":"Resume",
  "速度":"Speed",
  "列表视图":"List",
  "弹幕视图":"Stream",
  "词条详情":"Term details",
  "关闭词条详情":"Close term details",
  "实际用法":"In practice",
  "容易混淆":"Common confusion",
  "可以这样问":"Ask next",
  "打开追问窗口 ↗":"Explore with AI ↗",
  "描述一个场景":"Describe a scenario",
  "不知道该用什么词？从你正在做的事开始。":"Not sure what to call it? Start with what you are doing.",
  "正在整理这个场景的术语…":"Finding terms for this scenario…",
  "AI 释义请结合实际场景核对。":"Check AI-generated definitions against your context.",
  "离线词库暂不覆盖这个场景。请试试上面的示例，或启用 DeepSeek 后探索任意场景。":"This scenario is outside the offline library. Try an example or enable DeepSeek to explore other topics.",
  "没有生成新词条，原来的内容仍保留。可点击「生成术语」重试。":"No new terms were generated. Your previous results are preserved. Try Discover again.",
  "示例已填入。点击「生成术语」后才会发送该场景。":"Example filled in. Press Discover to send it.",
  "仅在点击生成或发送问题后，内容才会交给 DeepSeek。":"Content is sent to DeepSeek only when you click Discover or send a question.",
  "暂时读不到服务模式。请检查本地服务。":"Cannot detect service mode. Check the local server.",
  "无法在独立窗口传递词条。请检查浏览器是否允许本站存储。":"Could not pass the term to a new window. Check whether browser storage is allowed.",
  "← 返回术语流":"← Back to stream",
  "术语追问":"Explore a term",
  "词条追问":"Term discussion",
  "对话记录":"Conversation history",
  "你想再问什么？":"What would you like to ask?",
  "发送问题":"Send",
  "没有找到词条上下文。请回到术语流，从词条详情重新打开追问。":"No term context found. Return to the stream and open a term again.",
  "未连接":"Not connected",
  "DeepSeek · 联网对话":"DeepSeek · Online chat",
  "离线示例":"Offline example",
  "你":"You",
  "术语助手":"Term assistant",
  "场景：":"Scenario: ",
  "只在点击发送时将场景、词条和最近对话交给 DeepSeek。":"Your scene, term and recent conversation are sent to DeepSeek only when you click Send.",
  "离线示例，不会调用 DeepSeek。":"Offline examples do not call DeepSeek.",
  "正在回答…":"Preparing an answer…",
  "离线示例回答。你可以继续问。":"Offline example answer. You can ask another question.",
  "回答已就绪。你可以继续问。":"Answer ready. You can ask another question.",
  "暂时没有得到回答，问题仍保留，可点击发送重试。":"No answer yet. Your question is preserved; click Send to retry.",
};
const preference = "termdrift-language";
export let language = "zh";
try { if (localStorage.getItem(preference) === "en") language = "en"; } catch {}
export const t = (key) => language === "en" ? (strings[key] ?? key) : key;
export const localized = term => language === "en" && term?.en ? {...term, ...term.en} : term;
// Display names are presentation only: keep the canonical English name and
// stable ID intact for matching, popup context and API requests.
export function termLabels(term, locale = language) {
  const english = term.term?.trim() || "";
  const chinese = term.translation?.trim() || "";
  const useChinese = locale === "zh" && chinese && chinese !== english;
  const both = english && chinese && english !== chinese;
  return {
    primary: useChinese ? chinese : english || chinese,
    primaryLang: useChinese || !english ? "zh-CN" : "en",
    secondary: both ? (useChinese ? english : chinese) : "",
    secondaryLang: useChinese ? "en" : "zh-CN",
  };
}
export const countLabel = count => language === "en" ? `${count} ${count === 1 ? "term" : "terms"}` : `${count} 个术语`;
function apply() {
  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", t(el.dataset.i18nLabel));
  for (const el of document.querySelectorAll("[data-i18n-placeholder]")) el.placeholder = t(el.dataset.i18nPlaceholder);
  for (const button of document.querySelectorAll("[data-language]")) button.setAttribute("aria-pressed", String(button.dataset.language === language));
}
export function initLanguage(onChange, initial) {
  if (initial === "en" || initial === "zh") language = initial;
  apply();
  for (const button of document.querySelectorAll("[data-language]")) button.addEventListener("click", () => {
    if (button.dataset.language === language) return;
    const previous = language;
    language = button.dataset.language;
    try { localStorage.setItem(preference, language); } catch {}
    apply();
    onChange(previous);
  });
}
