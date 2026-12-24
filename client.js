const $ = (id) => document.getElementById(id);
const form = document.querySelector("form");
const controls = document.querySelector("fieldset");
async function post(path, body = {}) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(Error(data.error || "Use the local server address."), {
      rejected: data.rejected,
      beforeSubmission: data.beforeSubmission,
    });
  return data;
}
const message = (text) => ($("status").textContent = text);
const go = $("go"),
  reset = $("reset");
let live = false,
  quote,
  action;
const lock = (value) => {
  for (const el of controls.querySelectorAll("input,select,textarea,button"))
    if (el !== go) el.disabled = value;
};
const caption = (text) => ($("caption").textContent = text);
function preview() {
  const size = {
    linkedin: "3168 × 792",
    youtube: "2560 × 1440",
    facebook: "1702 × 630",
    x: "3000 × 1000",
    twitch: "2400 × 960",
  }[$("site").value];
  $("media").dataset.shape = $("site").value;
  $("title").textContent = $("words").value;
  $("title").classList.toggle("long", $("words").value.length > 18);
  caption("Layout sample · " + size);
}
$("site").onchange = preview;
$("words").oninput = preview;
preview();
reset.onclick = async () => {
  reset.disabled = true;
  try {
    if (quote && !action) {
      await post("/discard", quote);
      quote = null;
      lock(false);
      go.hidden = false;
      go.textContent = "Check price";
      reset.hidden = true;
      reset.disabled = false;
      message("Edit your banner and check the new price.");
      return;
    }
    location.reload();
  } catch (error) {
    message(error.message + " Reload to reset locally.");
    reset.disabled = false;
  }
};
async function poll() {
  for (let i = 0; i < 180; i++) {
    const run = await post(action, quote);
    action = "/status";
    const extra = run.sourcePending ? " Check the original file in Leap." : "";
    if (run.status === "succeeded") {
      if (live) {
        $("mock").classList.remove("mock");
        $("title").hidden = true;
      }
      $("media").src = run.url;
      $("media").alt = live ? "Your result" : "Local sample";
      $("open").href = run.url;
      $("open").hidden = !live;
      if (live) caption("Result · $" + run.cost);
      go.hidden = true;
      message(
        (live
          ? "Complete. Save the image within 24 hours."
          : "Demo complete. This is a fixed sample.") + extra,
      );
      return;
    }
    if (["failed", "canceled"].includes(run.status)) {
      go.hidden = true;
      message("Run " + run.status + ". No charge." + extra);
      return;
    }
    message(
      (run.status === "queued" ? "Queued" : "In progress") +
        (run.id ? " · " + run.id : ""),
    );
    await new Promise((r) => setTimeout(r, run.wait * 1000));
  }
  throw Error("Checks paused. Resume this run to see the result.");
}
form.onsubmit = async (event) => {
  event.preventDefault();
  controls.disabled = true;
  reset.disabled = true;
  try {
    if (!quote) {
      message("Requesting a quote…");
      const data = Object.fromEntries(
        ["site", "look", "words", "about", "colors"].map((k) => [
          k,
          $(k).value,
        ]),
      );
      quote = await post("/quote", data);
      lock(true);
      reset.hidden = false;
      reset.textContent = "Edit banner";
      go.textContent = (live ? "Generate" : "Run demo") + " · $" + quote.cost;
      message(
        live
          ? "Review the quote. Confirm within five minutes."
          : "No charge. The demo returns the same sample for every selection.",
      );
      return;
    }
    action ??= "/start";
    go.textContent = "Resume this run";
    reset.textContent = "Start over";
    message("Request sent…");
    await poll();
  } catch (error) {
    if (error.rejected) {
      go.hidden = true;
      reset.hidden = false;
      message(error.message);
      return;
    }
    message(
      error.message +
        (action ? " Check your runs in Leap before you start over." : ""),
    );
    if (action === "/start" && error.beforeSubmission) {
      action = null;
      go.hidden = true;
      reset.textContent = "Discard quote";
      message(error.message + " No run started.");
    }
  } finally {
    controls.disabled = false;
    reset.disabled = false;
  }
};
try {
  live = (await post("/mode")).live;
  $("mode").textContent = live ? "Live" : "Local demo";
  $("notice").textContent = live
    ? "Check price sends these fields to Leap. Generate uses paid credit. Check the spelling in the final image."
    : "Try different platforms and text. The sample art stays the same. No API key needed.";
  $("open").hidden = true;
  controls.disabled = false;
} catch {
  message("Check your local server and reload.");
}
