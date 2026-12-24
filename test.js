import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./leap.js";
import { server } from "./local.js";

const input = {
  site: "youtube",
  about: "Coastal architecture",
  words: "",
  colors: "Blue",
  look: "drawn",
};
const file = "file_" + "b".repeat(24);
function fixture({ change = false, drop = false, fail = false } = {}) {
  const calls = [];
  let prices = 0;
  const app = createApp("test", async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer test");
    const path = url.split("/v1/")[1];
    const payload = Buffer.isBuffer(options.body)
      ? options.body
      : options.body && JSON.parse(options.body);
    calls.push({
      path,
      payload,
      method: options.method,
      key: options.headers["Idempotency-Key"],
    });

    if (path === "quotes") {
      if (fail) return new Response("upstream details", { status: 401 });
      return Response.json({
        cost_usd: change && ++prices > 1 ? "0.40" : "0.25",
      });
    }
    if (path === "generations") {
      if (drop) {
        drop = false;
        throw Error("timeout");
      }
      return Response.json({ id: "gen_" + "a".repeat(24) });
    }
    assert.equal(options.method, "GET");
    return Response.json({
      status: "succeeded",
      usage: { cost_usd: "0.25" },
      output: [{ url: "https://example.org/result" }],
    });
  });
  return { app, calls };
}
test("the demo works offline and blocks other sites and private files", async (t) => {
  const handler = createApp(null, () => assert.fail("unexpected request"));
  const local = server(handler);
  await new Promise((resolve) => local.listen(0, "127.0.0.1", resolve));
  t.after(() => local.close());
  const base = "http://127.0.0.1:" + local.address().port;
  for (const path of ["/.env", "/server.js", "/leap.js"])
    assert.equal((await fetch(base + path)).status, 403);
  assert.equal(
    (
      await fetch(base + "/start", {
        method: "POST",
        headers: {
          origin: "https://example.org",
          "Content-Type": "application/json",
        },
      })
    ).status,
    403,
  );
  const quote = await handler("/quote", input);
  assert.equal(quote.cost, "0.00");
  assert.equal((await handler("/start", quote)).status, "queued");
});
test("invalid input never reaches Leap", async () => {
  const { app, calls } = fixture();
  await assert.rejects(app("/quote", { ...input, site: "unknown" }));
  await assert.rejects(app("/start", { token: "unknown" }));
  assert.equal(calls.length, 0);
});
test("the confirmed request matches the quoted settings", async () => {
  const { app, calls } = fixture();
  const q = await app("/quote", input);
  const payload = calls.find((c) => c.path === "quotes").payload;
  assert.equal(payload.model, "leap/profile-banner@1");
  assert.deepEqual(payload.input, {
    site: "youtube",
    about: "Coastal architecture",
    colors: "Blue",
    look: "drawn",
    n: 1,
  });
  assert.equal(
    calls.some((c) => c.path === "generations"),
    false,
  );
  const result = await app("/start", { ...q, model: "other" });
  assert.equal(result.cost, q.cost);
  assert.deepEqual(
    calls.find((c) => c.path === "generations").payload,
    payload,
  );
});
test("a new price stops the run", async () => {
  const { app, calls } = fixture({ change: true });
  const q = await app("/quote", input);
  await assert.rejects(app("/start", q), /price changed/);
  await app("/discard", q);
  assert.equal(
    calls.some((c) => c.path === "generations"),
    false,
  );
});
test("a retry after a lost response uses the same idempotency key", async () => {
  const { app, calls } = fixture({ drop: true });
  const q = await app("/quote", input);
  await assert.rejects(app("/start", q), /timeout/);
  await Promise.all([app("/start", q), app("/start", q)]);
  assert.deepEqual(
    calls.filter((c) => c.path === "generations").map((c) => c.key),
    [q.token, q.token],
  );
});
test("a failed quote returns a safe message", async () => {
  const { app, calls } = fixture({ fail: true });
  await assert.rejects(app("/quote", input), /Check the API key/);
});

test("a lost response keeps the same key even if a later quote would cost more", async () => {
  let prices = 0;
  const keys = [];
  const action = createApp("example", async (url, opts) => {
    if (url.endsWith("/files"))
      return Response.json({ id: "file_" + "p".repeat(24) });
    if (url.endsWith("/quotes"))
      return Response.json({ cost_usd: ++prices <= 2 ? "0.10" : "0.20" });
    if (url.endsWith("/generations")) {
      keys.push(opts.headers["Idempotency-Key"]);
      if (keys.length === 1) throw Error("lost response");
      return Response.json({ id: "gen_" + "a".repeat(24) });
    }
    return Response.json({ status: "running" });
  });
  const q = await action("/quote", input);
  await assert.rejects(action("/start", q), /lost response/);
  const result = await action("/start", q);
  assert.equal(result.status, "running");
  assert.deepEqual(keys, [q.token, q.token]);
});

test("a connection failure during price confirmation permits discard", async () => {
  const id = "file_" + "p".repeat(24);
  let quotes = 0;
  const action = createApp("example", async (url, opts) => {
    if (opts.method === "DELETE") return Response.json({ id, deleted: true });
    if (url.endsWith("/files")) return Response.json({ id });
    assert.ok(url.endsWith("/quotes"));
    if (++quotes === 2) throw Error("connection lost");
    return Response.json({ cost_usd: "0.10" });
  });
  const q = await action("/quote", input);
  await assert.rejects(
    action("/start", q),
    (error) => error.beforeSubmission === true,
  );
  assert.equal((await action("/discard", q)).ok, true);
});
