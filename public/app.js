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
    "clear",
    "count",
    "play",
    "speed",
    "speed-value",
    "view",
  ].map((id) => [id, byId(id)]),
);
const defaultScene = "第一次设计一个 Windows 桌面应用的设置页";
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
let animations = [];
const node = (tag, value, className) => {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
};
function setMode(value) {
  mode = value;
  ui.mode.textContent =
    value === "deepseek"
      ? "DEEPSEEK · 联网生成"
      : value === "demo"
        ? "DEMO · 离线词库"
        : "服务未连接";
}
function status(message, error = false) {
  ui.notice.textContent = message;
  ui.notice.toggleAttribute("data-error", error);
}
function refreshControls() {
  ui.play.disabled = list || !termSet.length;
  ui.speed.disabled = list || !termSet.length;
  ui.play.textContent = manualPause ? "继续滚动" : "暂停滚动";
  ui.play.setAttribute("aria-pressed", String(manualPause));
  ui.view.textContent = list ? "弹幕视图" : "列表视图";
  ui.view.setAttribute("aria-pressed", String(list));
  for (const animation of animations) {
    animation.updatePlaybackRate(speed);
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
function showPreview(button, term) {
  previewButton = button;
  pausePreview = true;
  ui.peek.textContent = `${term.term}：${term.definition}`;
  ui.peek.hidden = false;
  refreshControls();
}
function paintDetail(term) {
  selected = term;
  ui.clear.hidden = !term;
  ui.display
    .querySelectorAll("[data-term]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.term === term?.id),
      ),
    );
  ui.display
    .querySelectorAll("[data-copy]")
    .forEach((copy) =>
      copy.classList.toggle("is-selected", copy.dataset.copy === term?.id),
    );
  const title = node("h2", term?.term || "把好奇留下");
  title.id = "detail-heading";
  ui["detail-content"].replaceChildren(title);
  if (!term) {
    ui["detail-content"].append(
      node(
        "p",
        "选中一个术语，就能看到它在当前场景里是什么意思、怎么用，以及可以继续追问什么。",
      ),
    );
    return;
  }
  ui["detail-content"].append(
    node("p", term.translation, "translation"),
    node("p", term.definition),
  );
  for (const [label, value] of [
    ["实际用法", term.example],
    ["容易混淆", term.contrast],
    ["可以这样问", term.question],
  ]) {
    if (value) ui["detail-content"].append(node("h3", label), node("p", value));
  }
  const follow = node("a", "打开追问窗口 ↗", "follow");
  follow.href = "/chat.html";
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
        JSON.stringify({ created: Date.now(), scene, term, mode }),
      );
      setTimeout(() => {
        try {
          localStorage.removeItem(key);
        } catch {
          /* storage may have been disabled */
        }
      }, 300000);
      follow.href = `/chat.html#${token}`;
    } catch {
      event.preventDefault();
      status("无法在独立窗口传递词条。请检查浏览器是否允许本站存储。", true);
    }
  });
  ui["detail-content"].append(follow);
}
function openTerm(term) {
  paintDetail(term);
  if (matchMedia("(max-width: 720px)").matches) {
    ui.clear.focus({ preventScroll: true });
    document
      .querySelector(".detail")
      .scrollIntoView({
        behavior: motion.matches ? "instant" : "smooth",
        block: "nearest",
      });
  }
}
function makeTile(term, isList = false, isClone = false) {
  const button = node(
    isClone ? "span" : "button",
    term.term,
    isClone ? "tile clone" : "tile",
  );
  if (term.translation && term.translation !== term.term)
    button.append(node("small", term.translation));
  if (isClone) {
    button.dataset.copy = term.id;
    button.classList.toggle("is-selected", selected?.id === term.id);
    button.setAttribute("aria-hidden", "true");
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") showPreview(button, term);
    });
    button.addEventListener("pointerleave", () => {
      if (previewButton === button) hidePreview();
    });
    button.addEventListener("click", () => openTerm(term));
    return button;
  }
  button.type = "button";
  button.dataset.term = term.id;
  button.setAttribute("aria-pressed", String(selected?.id === term.id));
  button.addEventListener("pointerenter", (e) => {
    if (!isList && e.pointerType === "mouse") showPreview(button, term);
  });
  button.addEventListener("pointerleave", () => {
    if (previewButton === button && !button.matches(":focus-visible"))
      hidePreview();
  });
  button.addEventListener("focus", () => {
    if (!isList && button.matches(":focus-visible")) {
      // Reveal a potentially clipped keyboard target without scrolling the lane.
      const lane = button.closest(".lane");
      const track = button.closest(".track");
      const animation = animations.find((item) => item.effect.target === track);
      if (animation && lane) {
        const rect = button.getBoundingClientRect(),
          bounds = lane.getBoundingClientRect();
        if (rect.left < bounds.left || rect.right > bounds.right) {
          const extent = track.firstElementChild.offsetWidth;
          const info = animation.effect.getTiming();
          const offset = Math.max(
            0,
            Math.min(extent - 1, button.offsetLeft - track.offsetLeft - 12),
          );
          animation.currentTime = (info.duration * offset) / extent;
          lane.scrollLeft = 0;
        }
      }
      showPreview(button, term);
    }
  });
  button.addEventListener("blur", () => {
    if (previewButton === button && !button.matches(":hover")) hidePreview();
  });
  button.addEventListener("click", () => openTerm(term));
  return button;
}
function draw() {
  for (const animation of animations) animation.cancel();
  animations = [];
  hidePreview();
  ui.display.replaceChildren();
  ui.count.textContent = `${termSet.length} 个术语`;
  if (!termSet.length) {
    const empty = node("div", "", "empty");
    empty.append(
      node("strong", "从一个具体场景开始"),
      node(
        "span",
        "例如，不输入「设计」，试试「让用户在桌面应用里更快找到设置」。",
      ),
    );
    ui.display.append(empty);
  } else if (list) {
    const ul = node("ul", "", "terms-list");
    for (const term of termSet) {
      const item = node("li");
      const button = makeTile(term, true);
      button.title = term.definition;
      item.append(button);
      ul.append(item);
    }
    ui.display.append(ul);
  } else {
    const laneCount = Math.min(4, termSet.length);
    for (let i = 0; i < laneCount; i++) {
      const lane = node("div", "", "lane"),
        track = node("div", "", "track");
      const originals = node("div", "", "group"),
        clone = node("div", "", "group");
      clone.setAttribute("aria-hidden", "true");
      const subset = termSet.filter((_, index) => index % laneCount === i);
      const width = Math.max(280, ui.display.clientWidth + 60);
      originals.style.minWidth = clone.style.minWidth = `${width}px`;
      for (const term of subset) {
        originals.append(makeTile(term));
        clone.append(makeTile(term, false, true));
      }
      lane.append(track);
      track.append(originals, clone);
      ui.display.append(lane);
      const extras = termSet.filter((term) => !subset.includes(term));
      for (let j = 0; originals.scrollWidth <= width && j < 12; j++) {
        const pool = extras.length > 0 ? extras : subset;
        const repeat = pool[(j + i * 3) % pool.length];
        originals.append(makeTile(repeat, false, true));
        clone.append(makeTile(repeat, false, true));
        if (originals.children.length * 160 >= width) break;
      }
      const spanWidth = originals.offsetWidth;
      clone.style.width = `${spanWidth}px`;
      const animation = track.animate(
        [
          { transform: "translateX(0)" },
          { transform: `translateX(-${spanWidth}px)` },
        ],
        {
          duration: (spanWidth / (32 + i * 5)) * 1000,
          iterations: Infinity,
          easing: "linear",
        },
      );
      animation.currentTime =
        animation.effect.getTiming().duration * (0.06 + i * 0.12);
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
    const response = await fetch("/api/terms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scene: value }),
      signal: current.signal,
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(
        response.status === 422 ? "offline-unknown" : "generation failed",
      );
    if (!Array.isArray(data.terms)) throw new Error("generation failed");
    if (request !== current || current.signal.aborted) return;
    setMode(data.mode);
    scene = data.scene || value;
    termSet = data.terms;
    paintDetail(
      data.mode === "demo" && value === defaultScene ? termSet[0] : undefined,
    );
    draw();
    status(
      `${termSet.length} 个词条已就绪。${data.mode === "demo" ? "当前使用离线词库，不会联网。" : "AI 释义请结合实际场景核对。"}`,
    );
  } catch (error) {
    if (request !== current || current.signal.aborted) return;
    status(
      error.message === "offline-unknown"
        ? "离线词库暂不覆盖这个场景。请试试上面的示例，或启用 DeepSeek 后探索任意场景。"
        : "没有生成新词条，原来的内容仍保留。可点击「生成术语」重试。",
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
    ui.scene.value = button.dataset.scene;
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
  (target || ui.scene).focus();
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
draw();
const metadata = await fetch("/api/meta")
  .then((response) => (response.ok ? response.json() : null))
  .catch(() => null);
setMode(metadata?.mode);
if (mode === "demo" && !request && !ui.scene.value) {
  ui.scene.value = defaultScene;
  generate(defaultScene);
} else if (mode === "deepseek" && !request)
  status("仅在点击生成或发送问题后，内容才会交给 DeepSeek。");
else if (!mode && !request)
  status("暂时读不到服务模式。请检查本地服务。", true);
