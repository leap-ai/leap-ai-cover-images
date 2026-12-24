# AI cover image generator for LinkedIn, YouTube, X, Facebook and Twitch

Build profile banners with the Leap API in Node.js. Preview a platform crop and title in the browser. Choose a look and colors for the final design.

This app replaces the 2023 cover image demo. Keep your key on the server.

[Use this template](https://github.com/leap-ai/leap-ai-cover-images/generate) · [Leap docs](https://www.tryleap.ai/docs/quickstart) · [Get an API key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_readme)

![Local demo of AI cover image generator for LinkedIn, YouTube, X, Facebook and Twitch](preview.png)

## Try the local demo

Use Node.js 22.13 or newer. The app has no package dependencies. The demo makes no calls to Leap.

```sh
git clone https://github.com/leap-ai/leap-ai-cover-images.git
cd leap-ai-cover-images
npm test
npm start
```

Open [http://127.0.0.1:4315](http://127.0.0.1:4315). Change the platform and the cover text. Select **Check price**, then **Run demo**. The preview uses a fixed illustration. It shows the frame and sample text placement.

## Connect to Leap

1. Stop the local server.
2. [Create a workspace key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_examples&utm_content=leap-ai-cover-images_setup) with `generations:read` and `generations:write`.
3. Copy [`.env.example`](.env.example) to `.env` in this directory.
4. Set `LEAP_API_KEY` in that file. Set `LEAP_LIVE=1` to enable live mode.
5. Run `npm start` again. Reload the page and check for **Live**.

Enter a short description and choose a platform. Add optional words and colors. **Check price** sends the fields to Leap for a free quote. **Generate** spends credit on a successful run. Check spelling and layout before you use the cover.

## How it works

[client.js](client.js) runs in the browser. [leap.js](leap.js) runs on the server and talks to Leap.
[local.js](local.js) limits requests to the local address, checks the browser origin and serves only the demo files.

The server uses [leap/profile-banner@1](https://api.tryleap.ai/v1/public/models/leap/profile-banner@1), a preview preset.
It sends `about`, `site`, `look` and `n: 1`. It omits blank `words` and `colors`.
The selected site controls the output shape. The model controls the final placement of text.

A quote is free and lasts five minutes in this app. The server checks the price again before [POST /v1/generations](https://www.tryleap.ai/docs/generations). A changed price stops the run. A quote does not lock the price.
Retry a lost response with **Resume this run**. The server uses the same idempotency key.
Keep the tab and server open. Closing either does not cancel a paid run. If you lose the page, check Leap before you retry.
Output links expire after 24 hours. Save your result.

## Before you publish your own app

Keep this example on a trusted computer. Anyone with local access can use the server.
Keep the key out of browser code, screenshots, logs and Git.
Add sign-in, per-user access checks, rate limits and a budget before you expose the server to other users.
Store each run and its idempotency key with its owner in a database.

For a 401, check the key on the server. For a 403, check its scopes.
For a 402, check your [plan and credit](https://www.tryleap.ai/docs/pricing).
For a 429, wait before you retry. See [API errors](https://www.tryleap.ai/docs/errors).

The Leap mark identifies the API provider. Replace it with your own branding for your project.

[More Leap examples](https://github.com/leap-ai) · [MIT license](LICENSE.md)
