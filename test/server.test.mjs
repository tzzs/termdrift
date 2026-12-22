import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "../server.mjs";

async function start(t, opts = {}) {
  const server = createServer({ apiKey: "", ...opts });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return "http://127.0.0.1:" + server.address().port;
}
const post = (base, path, value, headers = {}) =>
  fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(value),
  });

test("demo serves distinct curated terms, canonical followup, and guidance for unknown scenes", async (t) => {
  const url = await start(t);
  assert.deepEqual(await (await fetch(url + "/api/meta")).json(), {
    mode: "demo",
  });
  for (const [scene, group] of [
    ["Windows 设置界面", "ui"],
    ["FPS 射击游戏", "fps"],
    ["AI Agent 开发", "ai"],
  ]) {
    const res = await post(url, "/api/terms", { scene });
    assert.equal(res.status, 200);
    const { mode, terms } = await res.json();
    assert.equal(mode, "demo");
    assert.equal(terms.length, 10);
    assert.ok(terms.every(x => Object.values(x.en).length === 4 && Object.values(x.en).every(v => typeof v === "string" && v && !/\p{Script=Han}/u.test(v))));
    assert.equal(new Set(terms.map((x) => x.id)).size, 10);
    assert.ok(
      terms.every(
        (x) =>
          x.tags[0] === group &&
          x.definition &&
          x.example &&
          x.contrast &&
          x.question,
      ),
    );
    const follow = await (
      await post(url, "/api/chat", {
        scene,
        term: terms[0],
        question: "什么意思？",
      })
    ).json();
    assert.match(follow.answer, /离线示例/);
    assert.ok(follow.answer.includes(terms[0].definition));
    const english = await (await post(url, "/api/chat", { scene, term: terms[0], question: "What does this mean?", language: "en" })).json();
    assert.match(english.answer, /offline example/);
    assert.ok(english.answer.includes(terms[0].en.definition));
  }
  const res = await post(url, "/api/terms", { scene: "咖啡烘焙" });
  assert.equal(res.status, 422);
  assert.match((await res.json()).error, /启用 DeepSeek/);
});

test("routes only local requests and public assets; rejects bad JSON, oversized body and unsupported endpoints", async (t) => {
  const assetDir = await mkdtemp(join(tmpdir(), "term-assets-"));
  t.after(() => rm(assetDir, { recursive: true, force: true }));
  await writeFile(join(assetDir, "index.html"), "test home");
  await writeFile(join(assetDir, "chat.html"), "test chat");
  const url = await start(t, { assetDir });
  assert.equal(await (await fetch(url)).text(), "test home");
  assert.equal(await (await fetch(url + "/chat")).text(), "test chat");
  assert.match(
    (await fetch(url)).headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  assert.equal(await (await fetch(url + "/.env")).status, 404);
  assert.equal(await (await fetch(url + "/server.mjs")).status, 404);
  assert.equal(await (await fetch(url + "/%2e%2e%2fpackage.json")).status, 404);
  assert.equal(
    await (
      await post(
        url,
        "/api/terms",
        { scene: "UI" },
        { origin: "https://external.invalid" },
      )
    ).status,
    403,
  );
  assert.equal(
    await (
      await post(url, "/api/terms", { scene: "UI" }, { origin: url })
    ).status,
    200,
  );
  assert.equal(
    await (
      await post(url, "/api/terms", { scene: "x".repeat(26000) })
    ).status,
    413,
  );
  assert.equal(
    await (
      await post(url, "/api/terms", { scene: "x".repeat(361) })
    ).status,
    400,
  );
  assert.equal(
    await (
      await fetch(url + "/api/terms", { method: "POST", body: "x" })
    ).status,
    415,
  );
  assert.equal(
    await (
      await fetch(url + "/api/terms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "x",
      })
    ).status,
    400,
  );
});

test("DeepSeek mock keeps token upstream, validates schema and uses only requested context", async (t) => {
  const calls = [];
  const sample = {
    term: "Layout",
    translation: "布局",
    definition: "界面位置关系",
    example: "分栏",
    contrast: "不是配色",
    question: "何时分栏？",
    en: {definition: "Spatial arrangement of interface elements", example: "Columns", contrast: "Not the color scheme", question: "When should I use columns?"},
  };
  const url = await start(t, {
    apiKey: "dummy-secret",
    fetcher: async (url, opt) => {
      assert.equal(url, "https://api.deepseek.com/chat/completions");
      assert.equal(opt.headers.authorization, "Bearer dummy-secret");
      assert.equal(opt.redirect, "error");
      const data = JSON.parse(opt.body);
      calls.push(data);
      const content = data.response_format
        ? JSON.stringify({
            terms: [
              {},
              sample,
              { ...sample },
              { term: "Sparse", definition: "Incomplete" },
            ],
          })
        : "合成回答";
      return Response.json({ choices: [{ message: { content } }] });
    },
  });
  const meta = await (await fetch(url + "/api/meta")).text();
  assert.equal(meta, '{"mode":"deepseek"}');
  const scene = "自定义场景";
  const { terms } = await (await post(url, "/api/terms", { scene })).json();
  assert.equal(terms.length, 1);
  assert.equal(terms[0].term, sample.term);
  assert.equal(calls[0].response_format.type, "json_object");
  assert.equal(calls[0].messages.at(-1).content, JSON.stringify({ scene }));
  const reply = await (
    await post(url, "/api/chat", {
      scene,
      term: terms[0],
      question: "问句",
      history: [
        { role: "system", content: "bad" },
        { role: "user", content: "safe" },
      ],
    })
  ).json();
  assert.deepEqual(reply, { mode: "deepseek", answer: "合成回答" });
  assert.deepEqual(
    calls[1].messages.map((m) => m.role),
    ["system", "user", "user", "user"],
  );
  assert.equal(calls[1].messages.at(-1).content, "问句");
  assert.equal(terms[0].en.definition, sample.en.definition);
  await post(url, "/api/chat", { scene, term: terms[0], question: "What?", language:"en" });
  assert.match(calls[2].messages[0].content, /in English/);
});

test("upstream failure does not echo the token or provider errors", async (t) => {
  const url = await start(t, {
    apiKey: "dummy-secret",
    fetcher: async () => {
      throw Error("dummy-secret");
    },
  });
  const res = await post(url, "/api/terms", { scene: "AI" });
  assert.equal(res.status, 502);
  assert.doesNotMatch(await res.text(), /dummy-secret/);
});
