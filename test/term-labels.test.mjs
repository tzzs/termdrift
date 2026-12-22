import test from "node:test";
import assert from "node:assert/strict";
import { termLabels } from "../public/i18n.js";
import { sampleTerms } from "../fixtures.mjs";

test("term names follow the current language without changing canonical IDs", () => {
  for (const scene of ["UI", "FPS", "AI"]) {
    for (const term of sampleTerms(scene)) {
      assert.deepEqual(termLabels(term, "zh"), {primary: term.translation, primaryLang: "zh-CN", secondary: term.term, secondaryLang: "en"});
      assert.deepEqual(termLabels(term, "en"), {primary: term.term, primaryLang: "en", secondary: term.translation, secondaryLang: "zh-CN"});
      assert.equal(termLabels({term: "API", translation: "API"}, "zh").secondary, "");
      assert.equal(termLabels({term: "API"}, "zh").primary, "API");
    }
  }
});
test("natural Chinese and English scenes resolve to the same stable fixture IDs", () => {
  const pairs = [
    ["设计桌面应用的设置界面", "Designing a settings page for a desktop app", "ui"],
    ["评测智能体如何使用工具", "Evaluating coding assistants' tool use", "ai"],
    ["调节准星和后坐力", "Tuning the crosshair and recoil", "fps"],
  ];
  for (const [zh, en, group] of pairs) {
    const a = sampleTerms(zh), b = sampleTerms(en);
    assert.equal(a.length, 10);
    assert.deepEqual(a.map(x => x.id), b.map(x => x.id));
    assert.ok(a.every(x => x.tags[0] === group));
  }
  assert.equal(sampleTerms("Windows settings for Agent workflows")[0].tags[0], "ui");
  for (const scene of ["coffee roasting", "摄影", "configuration of a router"]) assert.deepEqual(sampleTerms(scene), []);
});
