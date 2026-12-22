import { createRequestHandler } from "../server.mjs";

export const name = "termdrift";
export const inject = ["webServer", "llm", "agentDefaultModel"];
export const ROUTES = ["/termdrift/", ...["index.html","styles.css","app.js","i18n.js","chat.html","chat.js","api/meta","api/terms","api/chat"].map(p => "/termdrift/" + p)];
const failure = code => Object.assign(new Error(code), {code});

// Select only the user's configured default model, never an unrelated session.
export function createHarnessCompletion(ctx) {
  return async (messages, json, signal) => {
    signal.throwIfAborted();
    let selection;
    try { selection = ctx.agentDefaultModel?.currentSelection?.(); } catch {}
    if (typeof selection?.provider !== "string" || !selection.provider || typeof selection?.model !== "string" || !selection.model)
      throw failure("model-unavailable");
    const call = await ctx.llm.prepareCall({
      provider: selection.provider, model: selection.model, maxTokens: json ? 6500 : 1000,
    }, signal, (controls, model) => {
      const effort = model?.reasoning?.efforts?.[0]?.id;
      return effort == null ? controls : {...controls, reasoningEffort: effort};
    });
    // Identity-free one-shot input; no durable DSH session or implicit history read.
    const system = messages[0].content;
    const data = messages.slice(1).map(({role, content}) => ({role, content}));
    const input = data.length === 1 ? data[0].content : JSON.stringify({conversation: data});
    let delta = "", blocks = "", finish;
    for await (const chunk of call.stream({...call.config, system, messages:[{role:"user",content:[{type:"text",text:input}]}], purpose:"termdrift", signal})) {
      signal.throwIfAborted();
      if (chunk?.type === "text-delta" && typeof chunk.text === "string") delta += chunk.text;
      if (chunk?.type === "block-end" && chunk.block?.type === "text" && typeof chunk.block.text === "string") blocks += chunk.block.text;
      if (chunk?.type === "finish") finish = chunk.reason;
      if (delta.length > 40000 || blocks.length > 40000) throw failure("output-too-large");
    }
    signal.throwIfAborted();
    if (!finish || finish.kind !== "stop") throw failure("incomplete");
    const output = (delta || blocks).trim();
    // Some DSH providers wrap otherwise valid JSON in a single fenced block.
    return json ? output.replace(/^\x60\x60\x60(?:json)?\s*\n([\s\S]*?)\n\x60\x60\x60$/i, "$1") : output;
  };
}

export function apply(ctx) {
  const complete = createHarnessCompletion(ctx);
  const active = new Set();
  let disposed = false;
  const route = (req, res, peer) => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const handler = createRequestHandler({apiKey:"",harness:{
      authorize(request) {
        if (disposed) return 503;
        if (!peer || peer.signal?.aborted) return 401;
        // The carrier already performed Host/Origin and credential checks.
        // A scoped/remote guest must not spend the owner's model quota.
        return peer.principal?.kind === "owner" ? undefined : 403;
      },
      async complete(messages,json) {
        if (disposed) throw failure("model-unavailable");
        if (active.size >= 2) throw failure("busy");
        active.add(controller);
        const timeout = setTimeout(() => controller.abort(new DOMException("Timeout","TimeoutError")), 60000);
        timeout.unref?.();
        res.once("close",abort);
        if (peer.signal?.aborted) abort();
        else peer.signal?.addEventListener("abort",abort,{once:true});
        try {
          return await complete(messages,json,controller.signal);
        } finally {
          clearTimeout(timeout);
          res.off("close",abort);
          peer.signal?.removeEventListener("abort",abort);
          active.delete(controller);
        }
      },
    }});
    return handler(req,res);
  };
  ctx.effect(() => {
    const cleanup = [];
    try {
      for (const path of ROUTES) cleanup.push(ctx.webServer.register({kind:"exact",path,auth:"required",handler:route}));
    } catch(error) {
      for(const off of cleanup) off?.();
      throw error;
    }
    return () => {
      disposed = true;
      for (const controller of active) controller.abort();
      for (const off of cleanup) off?.();
    };
  });
}
