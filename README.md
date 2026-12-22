# StyleCircle

See the whole group before the day.

One person makes an event and shares a link. Each friend adds a photo and an outfit. AI shows everyone wearing their outfit, together on one runway, and the group votes.

![The StyleCircle runway with six sample looks (free stock photos)](docs/runway.jpg)

Built for HackTheFashion Global'26. Try-on by the Clothsy AI API.

## Run it

You need Node 22 or newer (Vercel uses 24). No keys and no database are needed to start.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The sample event is at http://localhost:3000/e/demo.

This is **test mode**: a try-on takes 3 seconds and gives back your own photo, without the new outfit. Everything else works like the real thing, and nothing leaves your computer. Data is saved in `.data/`; delete that folder to start fresh.

## Try each part

| Part | How |
|---|---|
| Runway | Open `/e/demo`. Drag, use the arrows or arrow keys, click a friend at the side |
| Pieces | Click the person in front, then a numbered dot |
| Vote | Press "Vote for this look", then vote for someone else. Your one vote moves |
| Results | Click the chart icon at the top right |
| Group view | Open `/e/demo/group` |
| New event | Home, "Create event". Copy the link into a private window to be a second friend |
| Errors | Put `test-fail`, `test-photo` or `test-outfit` in the outfit name |
| Delete | "My look" on the runway. The host can also remove looks or the whole event there |
| Phone | Use your browser's phone view |

## Automatic tests

```bash
npm test
```

With `npm run dev` running in another terminal, this clicks through the whole site in a real browser. It needs Playwright (`npm i -D playwright && npx playwright install chromium`).

```bash
npm run test:browser
```

## Use the real Clothsy API

1. Copy `.env.example` to `.env.local`. Git ignores this file.
2. Set `CLOTHSY_API_KEY` and `TRYON_MODE=live`.
3. Restart `npm run dev`.

The key is only read on the server. Limits stop one event from using all credits: see the last lines of `.env.example`.

## Put it online

1. **Supabase:** make a project. In the SQL editor run `supabase/schema.sql`, then `supabase/storage.sql`.
2. **Vercel:** import this repository. There is no build step to set up.
3. In Vercel, add these environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLOTHSY_API_KEY`, `TRYON_MODE`.
4. Deploy, then open `/e/demo`. The sample event makes itself.

See [docs/go-online.md](docs/go-online.md) for every click.

## How it works

The background is removed in the browser of the person who added the look. Only a small outline is saved; the AI picture itself is never changed. If the outline is not clear, the look shows as a photo card. On "My look" the friend can switch between cut-out and photo card.

```
public/     pages, styles and browser code (plain HTML, CSS, JavaScript)
api/        one Vercel function that passes requests to lib/app.js
lib/        server: routes, try-on engines (mock and live), storage (local and Supabase)
supabase/   database tables, rules and private photo storage
scripts/    local server, page builder
tests/      unit, API and browser tests
```

- Pages are written by `scripts/pages.mjs`. Change them there, then run `npm run pages`.
- `public/js/ring.js` holds the runway maths. `public/js/runway.js` draws it and handles input.

## Privacy

- Nobody can add a photo without ticking the consent box. It is for adults and their own photo only.
- Photos are in private storage. The original photo is never shown to the group.
- Friends can delete their own look. The host can delete any look or the event.
- Every try-on picture has a label.

## Good to know

- There are no accounts. One vote per person means **one vote per browser**.
- The right to edit or delete a look is saved in the browser that made it.
- Extra pieces such as shoes are listed, but they are not in the AI picture.

## Thanks

[clothsy-ai](https://www.npmjs.com/package/clothsy-ai), [supabase-js](https://github.com/supabase/supabase-js), [qrcode](https://github.com/soldair/node-qrcode), [Bodoni Moda](https://github.com/indestructible-type/Bodoni), [Jost](https://github.com/indestructible-type/Jost) (OFL). Sample photos: [Pexels](https://www.pexels.com), see [the credits](docs/photo-credits.md). Background removal: [U-2-Net](https://github.com/xuebinqin/U-2-Net) with [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), and [rembg](https://github.com/danielgatis/rembg) models for the sample photos.

MIT licence. See [LICENSE](LICENSE).
