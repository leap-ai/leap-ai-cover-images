<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/leap-ai/leap-ai-cover-images/main/artwork/mobile-dark.webp">
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/leap-ai/leap-ai-cover-images/main/artwork/mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/leap-ai/leap-ai-cover-images/main/artwork/desktop-dark.webp">
  <img src="https://raw.githubusercontent.com/leap-ai/leap-ai-cover-images/main/artwork/desktop.webp" width="100%" alt="Profile banners. A restored motorcycle and a mountain runner from the Leap banner gallery.">
</picture>

# AI cover images for five social platforms

Preview your title and crop for LinkedIn, YouTube, X, Facebook or Twitch. [Make your own](#connect-to-leap).

[Use this template](https://github.com/leap-ai/leap-ai-cover-images/generate) · [Profile banner inputs](https://www.tryleap.ai/docs/models?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_docs#models-and-presets) · [Profile banners](https://www.tryleap.ai/recipes/profile-banner?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_product) · [Get an API key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_readme)

**Try the sample without an API key.** The preview uses saved artwork. You can change the crop and text. The demo runs on Node.js 22.13 or later with no packages to install.

[Connect a server key](#connect-to-leap) to use your own input. Check the price for free. A successful run uses paid credit.

```sh
git clone https://github.com/leap-ai/leap-ai-cover-images.git
cd leap-ai-cover-images && npm start
```

Open [http://127.0.0.1:4315](http://127.0.0.1:4315). Change the platform and the cover text. Select **Check price**, then **Run demo**. The preview uses a fixed illustration. It shows the frame and sample text placement.

## Call the API directly

Quote first with `POST /v1/quotes`, then generate a banner with a fresh UUID `idempotency-key`:

```sh
curl -fsS https://api.tryleap.ai/v1/generations \
  -H "x-api-key: $LEAP_API_KEY" \
  -H "idempotency-key: $(uuidgen)" \
  -H "prefer: wait=60" \
  -H "content-type: application/json" \
  -d '{"model":"leap/profile-banner@1","input":{"site":"x","prompt":"A trail runner in the mountains at sunrise","style":"photo"}}'
```

Using Claude Code, Codex, or Cursor? Install [Leap Agent Skills](https://github.com/leap-ai/skills) with `npx --yes skills add leap-ai/skills -y --agent claude-code`.

## Examples made on Leap

[![A wide X banner with a trail runner in the mountains.](artwork/gallery.webp)](https://www.tryleap.ai/recipes/profile-banner?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_gallery)

[See the full gallery on Leap](https://www.tryleap.ai/recipes/profile-banner?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_gallery). These are examples from the public catalog. Your results will vary.

Choose **X**, describe a trail runner in the mountains at sunrise, and select **Photo**. Leave the title blank for a landscape like the one in the gallery.

<details>
<summary>See the local demo and run its tests</summary>

![Platform selector, title and sample banner crop](preview.png)

Run `npm test` to check success and error cases offline.

</details>

## Adapt one design for two platforms

Start with a wide LinkedIn banner. Change `site` to `youtube` and check how the same line fits a taller frame. The local preview helps you spot long titles. Check the lettering in the live result before publishing.

This is the body for `POST /v1/quotes`.

```json
{
  "model": "leap/profile-banner@1",
  "input": {
    "about": "Independent bookshop and reading club",
    "site": "linkedin",
    "look": "drawn",
    "words": "After Hours",
    "colors": "Indigo and warm ivory",
    "n": 1
  }
}
```

Check the current `site` options from your terminal with Node.js. This reads the public schema without a key. It sends no prompt or file and starts no run.

```sh
node --input-type=module <<'JS'
const response = await fetch("https://api.tryleap.ai/v1/public/models/leap/profile-banner@1")
if (!response.ok) throw Error("Model lookup failed " + response.status)
const model = await response.json()
console.log(model.id, model.status, model.input_schema.properties.site)
JS
```

## Connect to Leap

1. Stop the local server.
2. [Create a workspace key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_setup) with `generations:read` and `generations:write`.
3. Copy [`.env.example`](.env.example) to `.env` in this directory.
4. Set `LEAP_API_KEY` in that file. Set `LEAP_LIVE=1` to enable live mode.
5. Run `npm start` again. Reload the page and check for **Live**.

Enter a short description and choose a platform. Add optional words and colors. **Check price** sends the fields to Leap for a free quote. **Generate** spends credit on a successful run. Check spelling and layout before you use the cover.

## How it works

This app replaces the 2023 cover image demo. Keep your key on the server.

[client.js](client.js) runs in the browser. [leap.js](leap.js) runs on the server and talks to Leap.
[local.js](local.js) limits requests to the local address, checks the browser origin and serves only the demo files.

The server uses [leap/profile-banner@1](https://api.tryleap.ai/v1/public/models/leap/profile-banner@1), a preview preset.
It sends `about`, `site`, `look` and `n: 1`. It omits blank `words` and `colors`.
The selected site controls the output shape. The model controls the final placement of text.

A quote is free and lasts five minutes in this app. The server checks the price again before [POST /v1/generations](https://www.tryleap.ai/docs/generations?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_docs). A changed price stops the run. A quote does not lock the price.
Retry a lost response with **Resume this run**. The server uses the same idempotency key.
Keep the tab and server open. Closing either does not cancel a paid run. If you lose the page, check Leap before you retry.
Output links expire after 24 hours. Save your result.

If the first submission times out, check your runs in Leap. **Resume this run** sends the same request and key if the server still needs a run ID. If Leap never received the original request, this can start a paid run at the current price.

## Before you publish your own app

Keep this example on a trusted computer. Anyone with local access can use the server.
Keep the key out of browser code, screenshots, logs and Git.
Add sign-in, per-user access checks, rate limits and a budget before you expose the server to other users.
Store each run and its idempotency key with its owner in a database.

For a 401, check the key on the server. For a 403, check its scopes.
For a 402, check your [plan and credit](https://www.tryleap.ai/docs/pricing?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_docs).
For a 429, wait before you retry. See [API errors](https://www.tryleap.ai/docs/errors?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_docs).

The MIT license covers the code. Replace the Leap branding and artwork when you publish your own app.

[More Leap examples](https://github.com/leap-ai) · [MIT license](LICENSE.md)

[All eight GitHub examples](https://www.tryleap.ai/docs/examples/github?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_examples) · [Leap API and MCP](https://www.tryleap.ai/developers?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_developers)
