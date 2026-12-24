# StyleCircle design

> One event, one link, everyone's look on one runway.

This file says what we build and how it looks. It is based on Part E of our brief.
Order of authority: brief Parts A to D, then the Part E spec, then this file.
Items marked **Decision** fill a gap in the spec. Section 14 lists the ones that need your OK.

---

## 1. The idea in three lines

- **Problem:** friends dressing for a wedding, fest or farewell cannot see their outfits on themselves, or side by side, before the day.
- **Answer:** each friend adds a photo and an outfit; Clothsy shows them wearing it; all looks stand on one runway.
- **Feeling:** a quiet fashion show. White space, thin lines, black text. The people are the only colour.

### Design principles

1. **People first.** No gradients, no decorative colour, no cards around the runway.
2. **One main action per screen.** It is always the black, square button.
3. **Motion explains.** The ring turns, so you know there are more friends. Nothing moves just for show.
4. **Honest AI.** Every try-on picture says "Made with AI". Waiting and failure are said plainly.
5. **The photo belongs to the person.** Consent comes before upload, and delete is always easy to find.

---

## 2. Screens

| # | Screen | Address | Main action |
|---|---|---|---|
| 1 | Home | `/` | Create event |
| 2 | Create event | `/create` | Create and get link |
| 3 | Join by link | `/e/{code}/join` | Add my look |
| 4 | Upload photo and outfit | `/e/{code}/add` | Make my look |
| 5 | Making your look | `/e/{code}/making/{lookId}` | (wait) |
| 6 | **Runway** | `/e/{code}` | Vote for this look |
| 7 | Group view | `/e/{code}/group` | Open a look |
| 8 | My look | `/e/{code}/me` | Delete my photo and results |

Pop-ups on top of the runway: **View look** (popup) and **Group results** (dialog).

### User flow

```
HOST     Home -> Create event -> copy link -> Add my look -+
                                                           |
FRIEND   Opens link -> Join -> Upload + consent -----------+-> Making your look
                                                                  |        |
                                                               success   failed
                                                                  |        |
                                                               Runway    Try again (no credit used)
                                                                  |
                       +--------------------+---------------------+
                       |                    |                     |
                   View look            Vote / Like          Group view
                                            |
                                      Group results -> Share link
```

- No sign-up. A friend needs only the link and a name.
- Anyone with the link can look and vote without adding a photo.

---

## 3. Colours

| Token | Value | Used for |
|---|---|---|
| `--rw-c-stage` | `#ffffff` | Runway background |
| `--rw-c-panel` | `#ffffff` | Side panel, pages, dialogs |
| `--rw-c-text` | `#151413` | Text, icons, main button |
| `--rw-c-muted` | `#66625c` | Small helper text |
| `--rw-c-accent` | `#0e0e0e` | Active tick, hot pin, focus ring |
| `--rw-c-on-accent` | `#ffffff` | Text on black |
| `--rw-c-line` | `#c8c8c8` | Panel and row lines |
| header line | `#e4e4e4` | Line under the header |
| `--sc-error` (**Decision**) | `#a3261b` | Error text only, always with an icon and words |

Light theme only (`color-scheme: light`). Colour is never the only signal.

---

## 4. Fonts

- **Everything:** `Helvetica, Arial, sans-serif`, weight 400.
- **Header only:** the logo is Bodoni Moda 500 and the menu is Jost 400 in small spaced capitals. Both are self-hosted woff2 files (`@fontsource/bodoni-moda`, `@fontsource/jost`, OFL-1.1). Nothing loads from Google Fonts.
- **500:** piece names, buttons, vote title. **600:** pin numbers, number badges.
- Counts and tick labels use `tabular-nums`.

| Text | Desktop | Phone |
|---|---|---|
| Runway title "Our Looks." | 46px, line 1, -0.02em | 24px (max 11.5vw) |
| Page title on new screens | 46px | 32px |
| Sub text | 12px, line 1.55 | 12px |
| Panel heading | 18px | 16px |
| Piece name | 13px / 500 | 12px / 500 |
| "Added by" line | 12px | 12px |
| Vote count | 16px | 16px |
| Popup look name | 17px | 18px |
| Small caps label | 10px, .16em | 9px |
| Navigation | 14px / 600 | 11px / 600 |

**Decision:** on form screens, body text is 14px on desktop and 16px on phones. Inputs are always 16px; below that, iPhones zoom the page when you tap an input.

---

## 5. Spacing and shape

- Steps in use: 4, 6, 8, 12, 18, 20, 24, 32, 44, 56px.
- Header: 88px high, `0 40px`. Phone: 68px, `0 20px`.
- Runway head `44px 56px 0`; controls `6px 44px 30px`; panel side padding 32px. Phone side padding 20px.
- Side panel 380px. Form column max 560px.
- Corners are square (0px): buttons, thumbnails, inputs. Exceptions: pins and icon rings (circle), tooltips (999px), phone panel top (20px).
- Tap areas are at least 44x44, with 8px between them on form screens.
- Shadows appear only under feet, pins and tooltips.

---

## 6. Motion

| Name | Curve | Used for |
|---|---|---|
| `--rw-ease` | `cubic-bezier(.16,1,.3,1)` | Almost everything |
| `--rw-ease-silk` | `cubic-bezier(.65,0,.35,1)` | Light sweep |
| `--rw-ease-spring` | `cubic-bezier(.34,1.56,.64,1)` | Pins popping in |
| `--rw-ease-sheet` | `cubic-bezier(.32,.72,0,1)` | Phone dialog slide |

| Moment | What happens | Time |
|---|---|---|
| Page opens | Title, sub and panel head rise 22px out of a blur; ring turns 1.15 steps into place | 1.1 to 1.8s |
| Look changes | Ring spring K=95, C=19.49, no overshoot; one light sweep | sweep 1.5s |
| Rows arrive | Up 26px, blur off, picture curtain opens; 85ms apart | 1.1s |
| Autoplay | 5s per look; bar fills on the current tick | 5s |
| Open popup | Figure grows from the runway into the popup | .95s |
| Pins in popup | Pop in one by one, then a soft double ripple | .9s, 110ms apart |
| Like a piece | Heart fills in, small burst | .55s |

**Reduced motion:** no autoplay, springs, sweep, ripples or growing popup. Everything jumps to its final state.

---

## 7. The runway (main screen)

### 7.1 Desktop, 1100px and up

```
+------------------------------------------------------------------------------+
| StyleCircle                    Home  Create event  Group view  Runway  [#] 4 | 88
+---------------------------------------------------------+--------------------+
| Our Looks.                                              | In this look       |
| Everyone's looks in one place. Tap a pin to see...      |           3 PIECES |
|                                                         |--------------------|
|                          (O)                            | [img]1 OUTFIT      |
|      (o)                 /|\                 (o)        |       Green kurta +|
|  .   /|\                / | \                /|\   .    |       Added by Asha|
| /|\  / \                  |                  / \  /|\   |--------------------|
|                          / \                            | [img]2 SHOES      +|
|                    [Made with AI]                       |--------------------|
|                     ~~~~~~~~~~                          | Love this look?    |
|                                                         | One vote per person|
| <-  ====----  --  --  --  --                    ||  ->  |            4 votes |
|     01  Asha  02  03  04  05                            | [Vote for this look]
+---------------------------------------------------------+--------------------+
                       fluid                                     380px
```

- Header plus runway fill exactly one screen: `max(380, innerHeight - 88)`.
- White stage, panel on the **right**, as Part E says. (Your second picture has a lilac stage and a left panel. We follow Part E.)

### 7.2 Phone, up to 749px

```
+--------------------------+
| StyleCircle Home Runway #|  68
+--------------------------+
| Our Looks.               |
| Everyone's looks in...   |
|     (O)                  |
|     /|\    (o)           |  diagonal line: active friend at 30%,
|    / | \   /|\   (.)     |  next friends smaller to the right
|     / \    / \           |
|  ~~~~~~~                 |
|        ===-----          |  progress line
|/------------------------\|  panel overlaps by 20px
| Asha             3 PIECES|
| [img] Green kurta   + |[i|  pieces swipe sideways
| [   Vote for this look  ]|  54px high
+--------------------------+
```

- Frame height is 1.09 x the screen height. One swipe moves one look.
- **750 to 1099px:** ring stays, panel 380px, head stacks, current tick 130px.
- **Up to 374px:** side padding 16px. **Short landscape** (max 520px high): sub text hidden.

### 7.3 Ring numbers

R = 0.62W, P = 1.65W, centre 0.5W, floor H - 34, horizon 0.36H, active figure 1.08x.

For body `a`: `phi = (a - cur) * 2pi/N`, wrapped to (-pi, pi]; `z = R(1 - cos phi)`; `persp = P/(P + z)`; `x = 0.5W + R * sin(phi) * persp`; `feet = horizon + (floor - horizon) * persp`; `opacity = clamp((cos phi + .55)/.3, 0, 1)`. Blur grows from 0 at the front to 6.5px.

Phone line: `x = W(.3 + .32k)`, `bottom = 22 + 22k`, `scale = .76^k`, for place k.

### 7.4 Any number of friends

`n` = finished looks. Bodies `N = n * ceil(8/n)`. Progress = `(i + 1)/n`.

| Friends (n) | Layout | Bodies (N) | Step |
|---|---|---|---|
| 0 | Empty state | 0 | |
| 1 | One figure, centred | no ring | |
| 2 | Two figures side by side | no ring | |
| 3 | Ring | 9 | 40 deg |
| 4 | Ring | 8 | 45 deg |
| 5 | Ring | 10 | 36 deg |
| 6 | Ring | 12 | 30 deg |
| 7 | Ring | 14 | 25.7 deg |
| 8 | Ring | 8 | 45 deg |
| 9 to 12 | Ring, tick names hidden | n | 40 to 30 deg |
| 13+ | Ring, tick names hidden (**Decision** below) | n | 30 deg |

- **Small groups:** the same friend also stands further back in the ring. That is how the formula fills it. The copies are hidden from screen readers.
- **Decision, 13+ friends:** a true ring would squeeze figures on top of each other. We keep a 30 degree step and show only the bodies within 6 places of the front. It looks the same as a 12-body ring.
- With 1 or 2 friends: no arrows, ticks or autoplay. Tapping a figure makes it active, and the panel follows.

### 7.5 Figures: cut-out or card

1. Clothsy returns a JPEG or PNG and calls it "a real photo of the shopper, with the garment rendered on". So we expect the room behind the person to stay. We check this on the first real result.
2. MediaPipe then removes the background in the browser, for display only. The saved file is never changed, so Clothsy's hidden AI label stays inside it.
3. **Quality check (Decision):** the friend sees the cut-out on "My look" and can pick "Use cut-out" or "Use photo card".
4. A card is the same 9:16 picture with 20px corners, in the same position. Feet detection is skipped for cards.

Placeholders are simple figures we draw ourselves as SVG, in varied skin tones, body shapes and outfits. No photos from other sites.

### 7.6 Controls

- Drag, swipe, sideways trackpad, arrow keys, arrows and ticks all change the look.
- Tapping a figure further back brings it to the front. Tapping the front figure opens the popup.
- Autoplay stops for good once someone uses the panel, a pin or the popup. The play button restarts it.
- Custom cursor (mouse only): an 84px glass circle reading "Drag" or "View", shrinking to a dot over links.

---

## 8. Components

| Component | Notes |
|---|---|
| **Main button** | Black `#151413`, white 13px/500 text, square, 54px high. One per screen. |
| **Quiet button** | White, 1px `#151413` border, same size. |
| **Icon button** | 44x44, ring appears on hover. |
| **Tick** | 2px bar plus label "01  Asha". Current 190px wide, others 44px. |
| **Pin** | 24px glass dot in a 44px tap area. Only shown inside the popup. |
| **Piece row** | Picture 92px (phone 62px), 4:5; category, name, "Added by Asha"; like button. |
| **Vote footer** | "Love this look?", "One vote per person", count, main button. |
| **AI label** | "Made with AI", 10px, white glass pill, bottom centre of the figure, in runway, popup, group view, results and downloads. |
| **Text field** | Label above, 48px high, 1px line, 16px text. Error text sits under the field. |
| **Photo drop box** | 4:5 box, dashed 1px line, "Choose a photo". Shows preview and "Change". |
| **Consent box** | 20px checkbox in a 44px row. Never ticked in advance. |
| **Dialog** | White, square, 480px wide. On phones it slides up from the bottom. |
| **Toast** | Black bar, white 13px text, about 3s. "Vote saved", "Link copied", "Photo deleted". |

Icons are thin line SVGs (1.3 to 1.5 stroke) that we draw ourselves. No emoji as icons.

### View look popup

- Covers the runway column only; the side panel stays usable.
- Top left: "LOOK 01" and the friend's name. Top right: round close button.
- Pins at about 28%, 58% and 88% of the height, one per piece. Tapping one lights up its row.
- Closes with the button, a tap beside the figure, Escape, or any look change.

### Group results dialog

- One row per friend: small figure, name, outfit, votes. Highest first.
- Same votes = same rank, sorted by who joined first.
- Button at the bottom: "Share event link".

---

## 9. New screens

All use the same header, white page, thin lines and 46px title.

**Home.** Left: title "See the whole group before the day.", one sentence, "Create event", and a "Have a link?" field. Right: live demo runway with sample photos. Below: three plain steps (Create, Add, Compare).

**Create event.** Event name, occasion (Party, College fest, Wedding, Farewell, Trip, Other), date, your name. After saving: the link, "Copy link", "Share" (phone share menu), a QR code, then "Add my look".

**Join.** "Asha invited you to Riya's Wedding", the date, small figures of who is in. "Add my look" and "Just look around".

**Upload.** Two photo boxes side by side (stacked on phones):

- **You:** full body, facing the camera, good light, one person.
- **Outfit:** the main garment, flat or on a hanger, plain background. This is what Clothsy puts on you. Hint: "One garment per photo works best."
- Your name, outfit title (max 120 letters, sent to Clothsy as the title), and up to 2 extra pieces such as shoes or jewellery (picture and name only).
- Extra pieces are tagged "Not in the AI picture", because the API takes one garment picture per try-on.

Consent text beside the box (shown as one tick line plus three points):

> I am 18 or older, this is my own photo, and I have the right to use both pictures. I agree that StyleCircle sends them to Clothsy AI to make my try-on picture. StyleCircle keeps my photo and the result in private storage and shows the result to people with this event link. I can delete them from StyleCircle at any time. Clothsy's copy of the pictures I upload is deleted automatically within 35 days.

The box is ticked **before** anything is uploaded. A small "How we use your photo" link opens the full note.

**Making your look.** The person's photo in a 9:16 frame with a slow light sweep. Steps: "Photo received", "Trying on your outfit", "Getting runway ready". No fake percentage. After 45s: "Still working. You can leave this page; your look will appear on the runway."

**Group view.** Everyone side by side, feet on one line, equal height, with names and votes. Up to 6 across on desktop; phones show three across, so the whole group is on one screen. Colour hint above the row: "Asha and Meera are both wearing red." It is a friendly note, never a score.

**My look.** Your picture (with AI label), cut-out or card choice, "Try another outfit" with tries left, and "Delete my photo and results".

---

## 10. Empty, loading and error states

| Where | State | What people see |
|---|---|---|
| Runway | Empty | One grey outline figure. "The runway is waiting. Be the first." **Add my look** |
| Runway | Loading | Grey figure shapes in ring places, panel lines. No spinner |
| Runway | A look still being made | Not in the ring. Small line: "1 look is being made" |
| Runway | Offline | "You are offline. Votes will not save until you are back." |
| Group view | 1 friend | "Better with friends." **Copy event link** |
| Results | No votes | "No votes yet. Start with your favourite." |
| Link | Wrong or deleted | "We can't find this event. Check the link with your friend." **Go home** |
| Upload | Wrong file | "Please use a JPEG or PNG photo." |
| Upload | Too big after resizing | "This photo is too large. Please try another one." |
| Upload | No consent | "Please tick the box so we can make your look." |
| Try-on | `PERSON_PHOTO_REJECTED` | "We couldn't use this photo. Try a full-body photo with only you in it." |
| Try-on | `GARMENT_REJECTED` | "We couldn't read this outfit. Try a clear photo on a plain background." |
| Try-on | `TRYON_FAILED` | "This one didn't work. Nothing was used up. Please try again." |
| Try-on | `RATE_LIMITED` | "Lots of looks are being made. We'll try again in a moment." |
| Try-on | `INSUFFICIENT_CREDITS` | "New looks are paused right now. You can still view and vote." |
| Event | Try limit reached | "This event has used all its try-ons. You can still view and vote." |
| Vote | Failed | Button goes back. "Your vote didn't save. Please try again." |
| Delete | Confirm | "Delete your photo, your look and its votes from StyleCircle? This can't be undone. Clothsy's copy is deleted automatically within 35 days." |

Messages say what happened and what to do next. They never blame the person.

- After an error, the form keeps everything the person typed and the photos they chose.
- Errors are read out by screen readers, and focus moves to the first field to fix.
- The waiting screen shows "Step 2 of 3" and tells screen readers it is busy.

---

## 11. Accessibility

- The runway is a labelled carousel region. Arrow keys work, and each change is read out: "Look 2: Meera, blue lehenga".
- Visible focus: 2px `#151413`, 4px away. Dialogs hold focus and give it back on close.
- Text contrast is at least 4.5:1. `#66625c` on white passes.
- Every picture has useful alt text: "AI try-on of Asha wearing Green kurta".
- Works at 200% zoom. Follows the reduced-motion setting.

---

## 12. Data and API behind the design

| Table | Main fields |
|---|---|
| `events` | id, code, name, occasion, date, host token hash, tries used, try limit |
| `looks` | id, event id, friend name, outfit title, status, photo path, result path, display (cut-out or card), owner token hash, try-on id, input hash |
| `pieces` | id, look id, position 1 to 3, name, category, picture path, pin x and y, tried on (yes/no) |
| `votes` | event id, visitor id, look id. **Unique on event id + visitor id** |
| `likes` | piece id, visitor id. Unique on both |

- **Private photos:** the storage bucket is private. The server gives short-lived signed links.
- **Who owns a look:** a secret token in the friend's browser. Only its hash is stored. Losing the browser data means asking the host to delete the look.
- **Voting without accounts:** one vote per browser. Someone who clears cookies could vote again. That is fine for friends, and we say so in the README.

### Clothsy facts (read from the live API docs and the `clothsy-ai` 0.1.1 package, 22 Dec 2026)

| Item | Fact |
|---|---|
| Upload | `POST /images`, form field `file`, JPEG or PNG, max 4 MB, free. Id lasts 24 hours and can be 600 characters long |
| Start | `POST /tryons` with `personImageId` or `personImageUrl`, `garmentImageId` or `garmentImageUrl`, `title` (max 120), `consent: true` |
| Required header | `Idempotency-Key`, 8 to 128 characters. The same key never charges twice |
| Check | `GET /tryons/{id}` returns `pending`, `success` or `failed`, plus `resultUrl` |
| Speed | Most results in under 30 seconds |
| Credits | `GET /account`. 1 per success; failed ones are refunded. New accounts get 20 free |
| Limits per minute | 12 starts and 30 uploads per account. Checks: one page says 60 per account, another says 600. We plan for 60 |
| Person photo | Exactly one adult, ideally full length, facing the camera |
| Garment photo | "One garment per image works best" |
| Result link | Public for 24 hours. Copy the file byte for byte so the hidden AI label survives |
| AI label | Hidden in the file only. We must also show it on screen and in alt text |
| Uploaded photos | Clothsy deletes them within 35 days. There is **no delete call** in the API |

What this means for us:

- The browser asks **our** server every 2.5s. Our server asks Clothsy at most once per 2.5s for each look, so many viewers do not use up the 60 checks.
- We use start-then-check, not the long `run()` call, so a Vercel function never waits.
- Same photo + same outfit + same title = we return the saved result and spend nothing. The key is a hash of these plus the attempt number, so a retry after a failure is a new try.
- We store photos and results exactly as received, never re-saved.
- The first check that sees `success` copies the picture to private storage.
- `TRYON_MODE=mock` uses the same path: `pending` for 3 seconds, then a sample picture.

---

## 13. Open-source tools to reuse

| Tool | Licence | Saves us |
|---|---|---|
| [`clothsy-ai`](https://www.npmjs.com/package/clothsy-ai) | MIT | Try-on calls, retries, friendly errors |
| [`@supabase/supabase-js`](https://github.com/supabase/supabase-js) | MIT | Database and private storage |
| [`@mediapipe/tasks-vision`](https://www.npmjs.com/package/@mediapipe/tasks-vision) | Apache-2.0 | Background removal in the browser |
| [`@fontsource/bodoni-moda` and `@fontsource/jost`](https://github.com/fontsource/font-files) | OFL-1.1 | Logo and menu font files |
| [`qrcode`](https://github.com/soldair/node-qrcode) | MIT | Event QR code |

These are the package licences. The MediaPipe model file has its own licence, to be checked before we use it.
The runway itself is our own vanilla JavaScript.

---

## 14. Choices that need your OK

1. **Extra pieces are labels only.** One try-on takes one garment picture, so shoes and jewellery show in the panel but not in the AI picture.
2. **Event limits:** 12 try-ons per event and 2 tries per friend, to protect our 100 team credits. We keep about 40 for judges.
3. **13+ friends** use the 12-place window in section 7.4.
4. **Phone autoplay:** the spec hides the pause button on phones, so people could not stop the movement. Proposal: the first swipe or tap stops autoplay.
5. **Adults only:** the consent text asks for 18+. Clothsy requires an adult, and the rules ban pictures of minors.
6. **Phone menu:** the spec hides "Create event" and "Group view" on phones. We add "Group view" inside Group results and "Create event" on Home.
7. **Outfit photo = main garment.** Our brief says "outfit photo", but Clothsy works best with one garment. A lehenga or kurta set photographed as one piece should be tested first.
