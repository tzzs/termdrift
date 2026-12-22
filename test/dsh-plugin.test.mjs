import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { apply, ROUTES, createHarnessCompletion } from "../dsh/host.js";
import { sampleTerms } from "../fixtures.mjs";
import { readFile } from "node:fs/promises";

const pack = sampleTerms("UI");
function fakeHost() {
  const routes = new Map(), requests = [], closed = new AbortController();
  let cleanup, selection = { provider:"test-only", model:"fake-model" };
  const ctx = {
    agentDefaultModel: {currentSelection:()=>selection},
    webServer:{register(r){assert.equal(r.auth,"required");routes.set(r.path,r.handler);return()=>routes.delete(r.path)}},
    effect(fn){cleanup=fn()},
    llm:{async prepareCall(o, signal){
      assert.equal(o.provider,"test-only");assert.equal(o.model,"fake-model");assert.ok(signal);
      return {config:o, async *stream(options){
        requests.push(options);
        const data = options.maxTokens===6500 ? "\x60\x60\x60json\n"+JSON.stringify({terms:pack})+"\n\x60\x60\x60" : "Synthetic answer";
        yield {type:"text-delta",text:data.slice(0,25)};
        yield {type:"text-delta",text:data.slice(25)};
        yield {type:"finish",reason:{kind:"stop"}};
      }};
    }},
  };
  return {ctx,routes,requests,close:()=>cleanup(),closed,select:v=>selection=v};
}
test("native plugin uses only the configured DSH model, fenced routes, and no separate API key", async t=>{
 const f=fakeHost();apply(f.ctx);assert.deepEqual([...f.routes.keys()],ROUTES);
 const server=createServer((req,res)=>{
  const route=f.routes.get(new URL(req.url,"http://localhost").pathname);
  if(!route){res.writeHead(404);res.end();return}
  const principal=req.headers["x-test-peer"];
  return route(req,res,principal ? {principal:{kind:principal},signal:f.closed.signal} : undefined);
 });
 server.listen(0,"127.0.0.1");await once(server,"listening");
 t.after(()=>new Promise(r=>server.close(r)));
 const url="http://127.0.0.1:"+server.address().port;
 const get=(p,peer)=>fetch(url+p,{headers:peer?{"x-test-peer":peer}:{}});
 const post=(p,data,peer="owner")=>fetch(url+p,{method:"POST",headers:{"x-test-peer":peer,"content-type":"application/json"},body:JSON.stringify(data)});
 assert.equal((await get("/termdrift/api/meta")).status,401);
 assert.equal((await get("/termdrift/api/meta","guest")).status,403);
 const page=await get("/termdrift/","owner");assert.equal(page.status,200);
 assert.match(page.headers.get("content-security-policy"),/frame-ancestors 'self'/);
 assert.match(await page.text(),/\.\/app\.js/);
 assert.equal((await get("/termdrift/server.mjs","owner")).status,404);
 assert.equal((await get("/api/meta","owner")).status,404);
 assert.deepEqual(await(await get("/termdrift/api/meta","owner")).json(),{mode:"harness"});
 assert.equal(f.requests.length,0);
 assert.equal((await post("/termdrift/api/terms",{scene:"UI"},"guest")).status,403);
 assert.equal(f.requests.length,0);
 const response=await post("/termdrift/api/terms",{scene:"UI"});
 assert.equal(response.status,200);
 const data=await response.json();assert.equal(data.mode,"harness");assert.equal(data.terms.length,10);
 assert.match(f.requests[0].messages[0].content[0].text,/UI/);
 assert.equal(f.requests[0].purpose,"termdrift");assert.equal(f.requests[0].sessionId,undefined);
 assert.equal(f.requests[0].tools,undefined);
 const follow=await post("/termdrift/api/chat",{scene:"UI",term:data.terms[0],question:"What?",language:"en"});
 assert.deepEqual(await follow.json(),{mode:"harness",answer:"Synthetic answer"});
 assert.match(f.requests[1].system,/English/);
 f.select(null);
 assert.equal((await post("/termdrift/api/terms",{scene:"UI"})).status,503);
 assert.equal(f.requests.length,2);
 f.closed.abort();
 assert.equal((await get("/termdrift/api/meta","owner")).status,401);
 f.close();assert.equal(f.routes.size,0);
});
test("model adapter separates history from system text and rejects incomplete or oversized replies", async()=>{
 const f=fakeHost();const run=createHarnessCompletion(f.ctx);
 const signal=new AbortController().signal;
 await run([{role:"system",content:"rules"},{role:"user",content:"prior"},{role:"assistant",content:"old"},{role:"user",content:"new"}],false,signal);
 assert.equal(f.requests[0].system,"rules");
 assert.equal(f.requests[0].messages.length,1);
 assert.deepEqual(JSON.parse(f.requests[0].messages[0].content[0].text),{conversation:[{role:"user",content:"prior"},{role:"assistant",content:"old"},{role:"user",content:"new"}]});
 for(const chunks of [[{type:"text-delta",text:"partial"}],[{type:"text-delta",text:"x".repeat(40001)}],[{type:"finish",reason:{kind:"error"}}]]){
   f.ctx.llm.prepareCall=async()=>({config:{},async *stream(){yield* chunks}});
   await assert.rejects(run([{role:"system",content:"rules"},{role:"user",content:"scene"}],true,signal));
 }
});
test("plugin package is installable through the DSH bundle and client entry",async()=>{
 const pkg=JSON.parse(await readFile(new URL("../package.json",import.meta.url),"utf8"));
 assert.equal(pkg.dsh.bundle.patch,"./cordis.patch.yml");
 assert.equal(pkg.dsh.client.platform,"web");
 assert.equal(pkg.exports["./client"],"./dsh/client.js");
 assert.ok(pkg.files.includes("public")&&pkg.files.includes("server.mjs"));
});
