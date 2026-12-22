import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "../server.mjs";

test("the actual browser entry points and assets work with the safe default server policy", async (t) => {
  const server = createServer({ apiKey: "" });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((done) => server.close(done)));
  const base = "http://127.0.0.1:" + server.address().port;
  for (const [url, script] of [
    ["/", "/app.js"],
    ["/chat.html", "/chat.js"],
  ]) {
    const page = await fetch(base + url);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /^text\/html/);
    assert.match(
      page.headers.get("content-security-policy"),
      /script-src 'self'/,
    );
    assert.match(
      page.headers.get("content-security-policy"),
      /frame-ancestors 'none'/,
    );
    const text = await page.text();
    assert.ok(text.includes("Termdrift"));
    assert.ok(text.includes(script));
    assert.match(text, /data-language="zh"/);
    assert.match(text, /data-language="en"/);
    assert.doesNotMatch(text, /<script[^>]*>\s*[^\s<]/i);
    const asset = await fetch(base + script);
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get("content-type"), /javascript/);
    await asset.text();
  }
  const module = await fetch(base + "/i18n.js");
  assert.equal(module.status, 200);
  assert.match(module.headers.get("content-type"), /javascript/);
  const css = await fetch(base + "/styles.css");
  assert.equal(css.status, 200);
  assert.match(css.headers.get("content-type"), /^text\/css/);
  await css.text();
});
