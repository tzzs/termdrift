import { language, t, localized, termLabels, initLanguage } from "./i18n.js";
const byId = (id) => document.getElementById(id);
const token = location.hash.slice(1);
let context;
try {
  if (/^[\da-f-]{36}$/i.test(token)) {
    const key = `termdrift:${token}`;
    context = JSON.parse(localStorage.getItem(key));
    localStorage.removeItem(key);
  }
} catch {
  context = undefined;
}
if (token) history.replaceState(null, "", location.pathname);
const form = byId("chat-form"),
  question = byId("question"),
  status = byId("chat-status"),
  log = byId("chat-log");
let refresh = () => {};
initLanguage(previous => refresh(previous), context?.language);
document.title = t("Termdrift · 术语追问");
if (
  !context?.term ||
  !context?.scene ||
  Date.now() - context.created > 300000
) {
  refresh = () => {
    status.textContent = t("没有找到词条上下文。请回到术语流，从词条详情重新打开追问。");
    byId("mode").textContent = t("未连接");
    byId("term-title").textContent = t("术语追问");
    document.title = t("Termdrift · 术语追问");
  };
  refresh();
} else {
  const { scene, term, mode } = context;
  const turns = [];
  let pending = false;
  let modeNow = mode;
  let statusKey = mode === "harness" ? "使用 DSH 当前默认模型，仅在提交场景或问题后发送内容。" : mode === "deepseek" ? "只在点击发送时将场景、词条和最近对话交给 DeepSeek。" : "离线示例，不会调用 DeepSeek。";
  const showStatus = key => { statusKey = key; status.textContent = t(key); };
  const setMode = (current) => {
    modeNow = current;
    byId("mode").textContent = t(current === "harness" ? "DSH · 已连接" : current === "deepseek" ? "DeepSeek · 联网对话" : "离线示例");
  };
  const add = (role, content, responseLanguage) => {
    const article = document.createElement("article");
    article.className = `message ${role}`;
    const title = document.createElement("strong");
    title.dataset.role = role;
    title.textContent = t(role === "user" ? "你" : "术语助手");
    const body = document.createElement("p");
    body.textContent = content;
    if (role === "assistant" && responseLanguage) body.lang = responseLanguage === "en" ? "en" : "zh-CN";
    article.append(title, body);
    log.append(article);
    if (log.children.length > 24) log.firstElementChild.remove();
  };
  refresh = previous => {
    const oldSuggested = previous === "en" ? term.en?.question : term.question;
    if (previous && question.value === oldSuggested) question.value = localized(term).question || "";
    setMode(modeNow);
    const names = termLabels(term);
    byId("term-title").textContent = names.primary;
    byId("term-title").lang = names.primaryLang;
    byId("term-scene").textContent = t("场景：") + scene;
    byId("term-translation").textContent = names.secondary;
    byId("term-translation").lang = names.secondaryLang;
    byId("term-definition").textContent = localized(term).definition;
    for (const label of log.querySelectorAll("[data-role]")) label.textContent = t(label.dataset.role === "user" ? "你" : "术语助手");
    showStatus(statusKey);
    document.title = `${names.primary} · Termdrift`;
  };
  question.value = (localized(term).question || "").slice(0, 600);
  form.hidden = false;
  refresh();
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = question.value.trim();
    if (!input || pending) return;
    const sendLanguage = language;
    pending = true;
    form.querySelector("button").disabled = true;
    showStatus("正在回答…");
    const controller = new AbortController();
    const abort = () => controller.abort();
    window.addEventListener("pagehide", abort, { once: true });
    try {
      const response = await fetch("./api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          scene,
          term,
          language: sendLanguage,
          question: input,
          history: turns.slice(-8),
        }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string")
        throw new Error("chat failed");
      setMode(data.mode);
      add("user", input);
      add("assistant", data.answer, sendLanguage);
      turns.push(
        { role: "user", content: input },
        { role: "assistant", content: data.answer.slice(0, 1500) },
      );
      if (turns.length > 8) turns.splice(0, turns.length - 8);
      if (question.value.trim() === input) question.value = "";
      showStatus(data.mode === "demo" ? "离线示例回答。你可以继续问。" : "回答已就绪。你可以继续问。");
    } catch {
      if (!controller.signal.aborted)
        showStatus("暂时没有得到回答，问题仍保留，可点击发送重试。");
    } finally {
      window.removeEventListener("pagehide", abort);
      pending = false;
      form.querySelector("button").disabled = false;
    }
  });
}
