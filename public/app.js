import { language, t, localized, termLabels, countLabel, initLanguage } from "./i18n.js";
const byId = (id) => document.getElementById(id);
const ui = Object.fromEntries(
  [
    "mode",
    "scene-form",
    "scene",
    "notice",
    "display",
    "peek",
    "detail-content",
    "detail",
    "clear",
    "count",
    "play",
    "play-label",
    "speed",
    "speed-value",
    "view",
    "view-label",
  ].map((id) => [id, byId(id)]),
);
const defaultScene = () => language === "en" ? "Designing the settings page of a Windows desktop app" : "第一次设计一个 Windows 桌面应用的设置页";
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let list = motion.matches,
  viewOverridden = false,
  manualPause = false,
  pausePreview = false;
let termSet = [],
  selected,
  scene = "",
  mode = "",
  speed = 1,
  request,
  previewButton;
const field = document.querySelector(".field");
let animations = [];
let scrollPending;
const node = (tag, value, className) => {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
};
function setMode(value) {
  mode = value;
  ui.mode.textContent =
    t(value === "harness" ? "DSH · 已连接" : value === "deepseek" ? "DeepSeek · 联网" : value === "demo" ? "离线词库" : "服务未连接");
}
let noticeKey = "", noticeError = false;
function status(message, error = false) {
  noticeKey = message; noticeError = error;
  ui.notice.textContent = t(message);
  ui.notice.toggleAttribute("data-error", error);
}
function refreshControls() {
  ui.play.disabled = list || !termSet.length;
  ui.speed.disabled = list || !termSet.length;
  ui["play-label"].textContent = t(manualPause ? "继续滚动" : "暂停滚动");
  ui.play.firstElementChild.textContent = manualPause ? "▶" : "Ⅱ";
  ui.play.setAttribute("aria-pressed", String(manualPause));
  ui["view-label"].textContent = t(list ? "弹幕视图" : "列表视图");
  ui.view.setAttribute("aria-pressed", String(list));
  for (const animation of animations) {
    if (animation.playbackRate !== speed) animation.updatePlaybackRate(speed);
    if (manualPause || pausePreview || document.hidden) animation.pause();
    else animation.play();
  }
}
function hidePreview() {
  previewButton = undefined;
  pausePreview = false;
  ui.peek.hidden = true;
  refreshControls();
}
function positionPreview() {
  if (!previewButton || ui.peek.hidden) return;
  const bounds = field.getBoundingClientRect();
  const item = previewButton.getBoundingClientRect();
  const hint = ui.peek.getBoundingClientRect();
  const end = ui.display.getBoundingClientRect().bottom - bounds.top;
  const x = Math.max(12, Math.min(item.left + 24 - bounds.left, bounds.width - hint.width - 12));
  const below = item.bottom - bounds.top + 9;
  const y = below + hint.height < end ? below : Math.max(40, item.top - bounds.top - hint.height - 9);
  ui.peek.style.setProperty("--peek-x", `${x}px`);
  ui.peek.style.setProperty("--peek-y", `${y}px`);
}
function labelNode(tag, label, lang, className) {
  const el = node(tag, label, className);
  el.lang = lang;
  return el;
}
function showPreview(button, term) {
  if (selected?.id === term.id) return;
  previewButton = button;
  pausePreview = true;
  refreshControls();
  const names = termLabels(term);
  ui.peek.replaceChildren(labelNode("strong", names.primary, names.primaryLang), node("p", localized(term).definition));
  ui.peek.hidden = false;
  positionPreview();
}
function paintDetail(term) {
  selected = term;
  ui.detail.hidden = !term;
  ui.display.querySelectorAll("[data-term]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.term === term?.id)),
  );
  ui.display.querySelectorAll("[data-copy]").forEach((copy) =>
    copy.classList.toggle("is-selected", copy.dataset.copy === term?.id),
  );
  if (!term) return;
  const copy = localized(term);
  const names = termLabels(term);
  const title = labelNode("h2", names.primary, names.primaryLang);
  title.id = "detail-heading";
  ui["detail-content"].replaceChildren(title);
  if (names.secondary) ui["detail-content"].append(labelNode("p", names.secondary, names.secondaryLang, "translation"));
  ui["detail-content"].append(node("p", copy.definition));
  for (const [label, value] of [
    ["实际用法", copy.example],
    ["容易混淆", copy.contrast],
    ["可以这样问", copy.question],
  ]) {
    if (value) ui["detail-content"].append(node("h3", t(label)), node("p", value));
  }
  const follow = node("a", t("打开追问窗口 ↗"), "follow");
  follow.href = "./chat.html";
  follow.target = "_blank";
  follow.rel = "noopener";
  follow.addEventListener("click", (event) => {
    try {
      const token = crypto.randomUUID();
      // Keep context out of URLs and consume once. Expire unconsumed popup state.
      for (const key of Object.keys(localStorage).filter((key) =>
        key.startsWith("termdrift:"),
      )) {
        try {
          if (
            Date.now() - JSON.parse(localStorage.getItem(key))?.created >
            300000
          )
            localStorage.removeItem(key);
        } catch {
          localStorage.removeItem(key);
        }
      }
      const key = `termdrift:${token}`;
      localStorage.setItem(
        key,
        JSON.stringify({ created: Date.now(), scene, term, mode, language }),
      );
      setTimeout(() => {
        try {
          localStorage.removeItem(key);
        } catch {
          /* storage may have been disabled */
        }
      }, 300000);
      follow.href = `./chat.html#${token}`;
    } catch {
      event.preventDefault();
      status("无法在独立窗口传递词条。请检查浏览器是否允许本站存储。", true);
    }
  });
  ui["detail-content"].append(follow);
}
let detailTrigger;
function openTerm(term, button) {
  detailTrigger = button;
  hidePreview();
  paintDetail(term);
  ui.clear.focus({ preventScroll: true });
}
function makeTile(term, index, isList = false, isClone = false) {
  const button = node(isClone ? "span" : "button", "", isClone ? "tile clone" : "tile");
  const order = node("span", String(index + 1).padStart(2, "0"), "tile-index");
  order.setAttribute("aria-hidden", "true");
  const names = termLabels(term);
  button.append(order, labelNode("span", names.primary, names.primaryLang, "tile-title"));
  if (names.secondary) button.append(labelNode("small", names.secondary, names.secondaryLang, "tile-caption"));
  button.addEventListener("pointerenter", (event) => {
    if (!isList && event.pointerType === "mouse") showPreview(button, term);
  });
  button.addEventListener("pointerleave", () => {
    if (previewButton === button && !button.matches(":focus-visible")) hidePreview();
  });
  button.addEventListener("click", () => openTerm(term, button));
  if (isClone) {
    button.dataset.copy = term.id;
    button.classList.toggle("is-selected", selected?.id === term.id);
    button.setAttribute("aria-hidden", "true");
    return button;
  }
  button.type = "button";
  button.dataset.term = term.id;
  button.setAttribute("aria-pressed", String(selected?.id === term.id));
  button.addEventListener("focus", () => {
    if (isList || !button.matches(":focus-visible")) return;
    const lane = button.closest(".lane");
    const track = button.closest(".track");
    const animation = animations.find((item) => item.effect.target === track);
    if (animation && lane) {
      const rect = button.getBoundingClientRect();
      const bounds = lane.getBoundingClientRect();
      if (rect.left < bounds.left + 7 || rect.right > bounds.right - 7) {
        const offset = Math.max(0, button.offsetLeft - 12);
        animation.currentTime = animation.effect.getTiming().duration * offset / track.firstElementChild.offsetWidth;
        lane.scrollLeft = 0;
      }
    }
    showPreview(button, term);
  });
  button.addEventListener("blur", () => {
    if (previewButton === button && !button.matches(":hover")) hidePreview();
  });
  return button;
}
const velocity = [43, 36, 50, 40]; // CSS pixels per second at 1×, independent of loop length.
const stagger = [-.1, .61, .19, .44]; // Lead with an already flowing sequence.
function draw() {
  const previous = animations.map((animation) =>
    (animation.currentTime || 0) / animation.effect.getTiming().duration % 1,
  );
  for (const animation of animations) animation.cancel();
  animations = [];
  hidePreview();
  ui.display.replaceChildren();
  ui.count.textContent = countLabel(termSet.length);
  if (!termSet.length) {
    const empty = node("div", "", "empty");
    empty.append(node("strong", t("描述一个场景")), node("span", t("不知道该用什么词？从你正在做的事开始。")));
    ui.display.append(empty);
  } else if (list) {
    const ul = node("ul", "", "terms-list");
    for (const [index, term] of termSet.entries()) {
      const item = node("li");
      const button = makeTile(term, index, true);
      button.title = localized(term).definition;
      item.append(button);
      ul.append(item);
    }
    ui.display.append(ul);
  } else {
    const laneCount = Math.min(4, termSet.length);
    const indexed = termSet.map((term, index) => ({ term, index }));
    for (let i = 0; i < laneCount; i++) {
      const lane = node("div", "", "lane");
      const track = node("div", "", "track");
      const original = node("div", "", "group");
      const sequence = indexed.filter(({ index }) => index % laneCount === i);
      for (const { term, index } of sequence) original.append(makeTile(term, index));
      lane.append(track);
      track.append(original);
      ui.display.append(lane);
      // One exact-width sequence is the period. Copies only fill the visible
      // viewport and are not exposed as extra tab stops or accessible terms.
      const span = original.getBoundingClientRect().width;
      const copies = Math.ceil(lane.clientWidth / span) + 1;
      for (let j = 0; j < copies; j++) {
        const copy = node("div", "", "group");
        copy.setAttribute("aria-hidden", "true");
        for (const { term, index } of sequence) copy.append(makeTile(term, index, false, true));
        track.append(copy);
      }
      const duration = span / velocity[i] * 1000;
      const phase = previous[i] ?? ((stagger[i] + 1) % 1);
      const animation = track.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(-${span}px)` }],
        { duration, iterations: Infinity, easing: "linear" },
      );
      animation.currentTime = duration * phase;
      animations.push(animation);
    }
  }
  refreshControls();
}
async function generate(value) {
  if (!value.trim()) return;
  request?.abort();
  const current = (request = new AbortController());
  status("正在整理这个场景的术语…");
  ui.display.setAttribute("aria-busy", "true");
  try {
    const response = await fetch("./api/terms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scene: value }),
      signal: current.signal,
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(
        response.status === 422 ? "offline-unknown" : response.status === 503 && mode === "harness" ? "harness-unavailable" : "generation failed",
      );
    if (!Array.isArray(data.terms)) throw new Error("generation failed");
    if (request !== current || current.signal.aborted) return;
    setMode(data.mode);
    scene = data.scene || value;
    termSet = data.terms;
    paintDetail(undefined);
    draw();
    status(
      data.mode === "demo" ? "" : "AI 释义请结合实际场景核对。",
    );
  } catch (error) {
    if (request !== current || current.signal.aborted) return;
    status(
      error.message === "offline-unknown"
        ? "离线词库暂不覆盖这个场景。请试试上面的示例，或启用 DeepSeek 后探索任意场景。"
        : error.message === "harness-unavailable" ? "请先在 DSH 中登录并选择可用模型，然后重试。" : "没有生成新词条，原来的内容仍保留。可点击「生成术语」重试。",
      true,
    );
  } finally {
    if (request === current) ui.display.removeAttribute("aria-busy");
  }
}
ui["scene-form"].addEventListener("submit", (event) => {
  event.preventDefault();
  generate(ui.scene.value.trim());
});
document.querySelectorAll("[data-scene]").forEach((button) =>
  button.addEventListener("click", () => {
    ui.scene.value = language === "en" ? button.dataset.sceneEn : button.dataset.scene;
    if (mode !== "demo") {
      ui.scene.focus();
      status("示例已填入。点击「生成术语」后才会发送该场景。");
    } else generate(ui.scene.value);
  }),
);
ui.clear.addEventListener("click", () => {
  const target = [...ui.display.querySelectorAll("[data-term]")].find(
    (button) => button.dataset.term === selected?.id,
  );
  paintDetail(undefined);
  const trigger = detailTrigger?.isConnected && detailTrigger.matches("button") ? detailTrigger : target;
  detailTrigger = undefined;
  (trigger || ui.scene).focus({ preventScroll: true });
});
ui.play.addEventListener("click", () => {
  manualPause = !manualPause;
  refreshControls();
});
ui.view.addEventListener("click", () => {
  viewOverridden = true;
  list = !list;
  draw();
});
ui.speed.addEventListener("input", () => {
  speed = Number(ui.speed.value);
  ui["speed-value"].value = `${speed}×`;
  refreshControls();
});
document.addEventListener("visibilitychange", refreshControls);
window.addEventListener("scroll", () => {
  if (!previewButton) return;
  cancelAnimationFrame(scrollPending);
  scrollPending = requestAnimationFrame(positionPreview);
}, { passive: true });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && previewButton) hidePreview();
  else if (event.key === "Escape" && selected) ui.clear.click();
});
motion.addEventListener("change", (event) => {
  if (!viewOverridden) {
    list = event.matches;
    draw();
  }
});
let previousWidth = 0,
  resizePending;
new ResizeObserver((entries) => {
  const width = Math.round(entries[0].contentRect.width);
  if (Math.abs(width - previousWidth) <= 1) return;
  previousWidth = width;
  if (!termSet.length || list) return;
  cancelAnimationFrame(resizePending);
  resizePending = requestAnimationFrame(() => {
    if (!list && !ui.display.contains(document.activeElement)) draw();
  });
}).observe(ui.display);
initLanguage(() => {
  document.title = t("Termdrift · 术语流");
  if (mode) setMode(mode);
  status(noticeKey, noticeError);
  draw();
  paintDetail(selected);
});
document.title = t("Termdrift · 术语流");
draw();
const metadata = await fetch("./api/meta")
  .then((response) => (response.ok ? response.json() : null))
  .catch(() => null);
setMode(metadata?.mode);
if (mode === "demo" && !request && !ui.scene.value) {
  ui.scene.value = defaultScene();
  generate(defaultScene());
} else if (mode === "harness" && !request)
  status("使用 DSH 当前默认模型，仅在提交场景或问题后发送内容。");
else if (mode === "deepseek" && !request)
  status("仅在点击生成或发送问题后，内容才会交给 DeepSeek。");
else if (!mode && !request)
  status("暂时读不到服务模式。请检查本地服务。", true);
