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
if (token) history.replaceState(null, "", "/chat.html");
const form = byId("chat-form"),
  question = byId("question"),
  status = byId("chat-status"),
  log = byId("chat-log");
if (
  !context?.term ||
  !context?.scene ||
  Date.now() - context.created > 300000
) {
  status.textContent =
    "没有找到词条上下文。请回到术语流，从词条详情重新打开追问。";
  byId("mode").textContent = "未连接";
} else {
  const { scene, term, mode } = context;
  const turns = [];
  let pending = false;
  const setMode = (current) => {
    byId("mode").textContent =
      current === "deepseek" ? "DeepSeek · 联网对话" : "离线示例";
  };
  const add = (role, content) => {
    const article = document.createElement("article");
    article.className = `message ${role}`;
    const title = document.createElement("strong");
    title.textContent = role === "user" ? "你" : "术语助手";
    const body = document.createElement("p");
    body.textContent = content;
    article.append(title, body);
    log.append(article);
    if (log.children.length > 24) log.firstElementChild.remove();
  };
  setMode(mode);
  byId("term-title").textContent = term.term;
  byId("term-scene").textContent = `场景：${scene}`;
  byId("term-translation").textContent = term.translation === term.term ? "" : (term.translation || "");
  byId("term-definition").textContent = term.definition;
  status.textContent =
    mode === "deepseek"
      ? "只在点击发送时将场景、词条和最近对话交给 DeepSeek。"
      : "离线示例，不会调用 DeepSeek。";
  document.title = `${term.term} · Termdrift`;
  form.hidden = false;
  question.value = (term.question || "").slice(0, 600);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = question.value.trim();
    if (!input || pending) return;
    pending = true;
    form.querySelector("button").disabled = true;
    status.textContent = "正在回答…";
    const controller = new AbortController();
    const abort = () => controller.abort();
    window.addEventListener("pagehide", abort, { once: true });
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          scene,
          term,
          question: input,
          history: turns.slice(-8),
        }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string")
        throw new Error("chat failed");
      setMode(data.mode);
      add("user", input);
      add("assistant", data.answer);
      turns.push(
        { role: "user", content: input },
        { role: "assistant", content: data.answer.slice(0, 1500) },
      );
      if (turns.length > 8) turns.splice(0, turns.length - 8);
      if (question.value.trim() === input) question.value = "";
      status.textContent =
        data.mode === "demo"
          ? "离线示例回答。你可以继续问。"
          : "回答已就绪。你可以继续问。";
    } catch {
      if (!controller.signal.aborted)
        status.textContent = "暂时没有得到回答，问题仍保留，可点击发送重试。";
    } finally {
      window.removeEventListener("pagehide", abort);
      pending = false;
      form.querySelector("button").disabled = false;
    }
  });
}
