import { Problem, check } from "./local.js";
import { randomUUID } from "node:crypto";

function settings(data) {
  const { about, site, look, words, colors } = data;
  if (
    typeof about !== "string" ||
    about.length > 120 ||
    !/[^\s"“”„«»]/.test(about)
  )
    throw new Problem("Describe what you do in up to 120 characters.");
  if (
    !["linkedin", "youtube", "x", "facebook", "twitch"].includes(site) ||
    !["photo", "clean", "bold", "drawn", "dark"].includes(look)
  )
    throw new Problem("Choose a site and a look.");
  const input = { about: about.trim(), site, look, n: 1 };
  for (const [key, value] of Object.entries({ words, colors })) {
    if (typeof value !== "string" || value.length > 60)
      throw new Problem("Keep each optional field under 61 characters.");
    if (value.trim()) input[key] = value.trim();
  }
  return { model: "leap/profile-banner@1", input };
}

export function createApp(key, request = fetch) {
  const jobs = new Map();

  async function api(path, body, headers = {}, method = "POST") {
    const response = await request("https://api.tryleap.ai/v1/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
        ...headers,
      },
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
    });
    try {
      check(response);
    } catch (error) {
      error.rejected =
        path === "generations" &&
        [400, 401, 402, 403, 422, 429].includes(response.status);
      throw error;
    }
    return {
      ...(await response.json()),
      wait: Math.max(2, Number(response.headers.get("retry-after")) || 3),
    };
  }

  async function price(payload) {
    if (!key) return "0.00";
    const { cost_usd } = await api("quotes", payload);
    if (typeof cost_usd !== "string" || !/^\d+(\.\d+)?$/.test(cost_usd))
      throw new Problem("Price unavailable. Try again.");
    return cost_usd;
  }
  async function prepare(data) {
    if (jobs.size >= 50)
      throw new Problem("Too many recent quotes. Try again later.");
    const payload = settings(data);
    const token = randomUUID();
    const job = { payload, expires: Date.now() + 300000 };

    job.cost = await price(payload);
    jobs.set(token, job);
    job.timer = setTimeout(async () => {
      if (job.sent) return;
      jobs.delete(token);
    }, 300000);
    job.timer.unref();
    return { token, cost: job.cost };
  }
  async function start(job, token) {
    const firstAttempt = !job.sent;
    if (firstAttempt) {
      try {
        if (Date.now() > job.expires) throw new Problem("The quote expired.");
        if ((await price(job.payload)) !== job.cost)
          throw new Problem(
            "The price changed. Get a new quote before you generate.",
          );
        if (!jobs.has(token))
          throw new Problem("The quote expired before confirmation.");
      } catch (error) {
        const problem =
          error instanceof Problem
            ? error
            : new Problem("Cannot confirm the price.");
        problem.beforeSubmission = true;
        throw problem;
      }
      job.sent = true;
      clearTimeout(job.timer);
      setTimeout(() => jobs.delete(token), 86400000).unref();
    }
    if (key) {
      // Only a refusal on the first attempt rules out an earlier accepted run.
      let run;
      try {
        run = await api("generations", job.payload, {
          "Idempotency-Key": token,
        });
      } catch (error) {
        if (firstAttempt && error.rejected) {
          jobs.delete(token);
        } else {
          error.rejected = false;
        }
        throw error;
      }
      if (!/^gen_[A-Za-z0-9]{24}$/.test(run.id))
        throw new Problem("Unknown run ID. Check your runs in Leap.");
      job.id = run.id;
    }
    job.started = Date.now();
    delete job.payload;
  }

  return async (path, data) => {
    if (path === "/mode") return { live: !!key };
    if (path === "/quote") return prepare(data);
    const job = jobs.get(data.token);
    if (!job)
      throw new Problem(
        "Session expired. Check your runs in Leap before you start again.",
      );
    if (path === "/discard") {
      if (job.sent || job.pending)
        throw new Problem("Check your active run first.");

      clearTimeout(job.timer);
      jobs.delete(data.token);
      return { ok: true };
    }
    if (path === "/start" && !job.started) {
      // All retries for this quote use one immutable request and idempotency key.
      job.pending ??= start(job, data.token).finally(() => {
        delete job.pending;
      });
      await job.pending;
    }
    if (!job.started || !["/start", "/status"].includes(path))
      throw new Problem("No run for this quote.");
    if (!key) {
      const elapsed = Date.now() - job.started;
      return {
        status:
          elapsed < 750 ? "queued" : elapsed < 1800 ? "running" : "succeeded",
        url: "/sample.svg",
        wait: 1,
        cost: "0.00",
      };
    }
    const run = await api("generations/" + job.id, undefined, {}, "GET");
    const url = run.output?.[0]?.url;

    if (
      run.status === "succeeded" &&
      (!url || new URL(url).protocol !== "https:")
    )
      throw new Problem("Check the result in Leap.");
    return {
      status: run.status,
      id: job.id,
      wait: run.wait,
      url,
      cost: run.usage?.cost_usd,
    };
  };
}
