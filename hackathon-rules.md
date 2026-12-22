# Hackathon rules and checklist

**HackTheFashion Global'26** (online)

- Main page: https://hackthefashion-global-26.devpost.com/
- Full rules: https://hackthefashion-global-26.devpost.com/rules
- Clothsy API docs: https://clothsyai.fabricvton.com/docs/api

> **How sure are we?** Main page and official rules: checked on 22 December 2026 from the text you pasted. Clothsy API: read from the real docs on the same day.

---

## 1. Our problem statement

Friends getting ready for a wedding, college fest or farewell cannot see how their outfits will look on them, or how they look together, before the day.

**StyleCircle:** one person creates an event and shares a link. Each friend adds their own photo and an outfit photo. The app shows each friend wearing it using Clothsy. All looks appear on one shared runway, where friends compare them and vote.

**Theme:** Styling & Wardrobe

---

## 2. Dates

| What | When | India time |
|---|---|---|
| Registration ("Join Hackathon" on Devpost) | 1 to 31 December 2026 | |
| Submissions open | 8 December 2026, 9:00 AM UTC | 2:30 PM |
| **Our own deadline** | **30 December 2026** | **30 December** |
| Closes, official rules | 31 December, 11:45 PM UTC | 1 January, 5:15 AM |
| Closes, time first seen on the main page | 31 December, 10:00 PM UTC | 1 January, 3:30 AM |
| Judging | 1 to 8 January 2027 | |
| Winners | around 31 January 2027 | |

The two closing times differ. We treat the **earlier** one as real and finish on 30 December.

---

## 3. Who can enter

- Every teammate is above the legal age of majority where they live (18 in India).
- Alone, as a team, or as an organisation. The official rules do not say "students only".
- Not from a country where the law forbids taking part, and no link to the sponsor or the judges.
- One team Representative submits for the team.

---

## 4. What we must build

A working web or mobile app that uses the Clothsy AI try-on API and gives clear value to shoppers, stylists or fashion shops.

The main page also asks for:

- **More than a thin wrapper** around one API call.
- A complete experience that a first-time user **understands in seconds**.

### API key and credits

- Fill in the form: https://forms.gle/2vWGy3oZnfDJRQwv8
- The team gets a key with **100 try-ons** by email within **96 hours**. No Clothsy account is needed.
- Keep the key secret: never in browser code, a public repo or a chat.

---

## 5. Rules to follow

- [ ] The project is new, or clearly updated after 8 December.
- [ ] We have the right to use everything in it, and follow each licence.
- [ ] It is free to use and test until judging ends.
- [ ] No other company's brand names, logos or photos. **The two design reference pictures show other brands, so they stay out of the repo, video and screenshots.**
- [ ] **Every person whose picture the project processes or shows has agreed.** Free stock photos do not prove this, so the six sample people must be replaced before we submit. See [docs/demo-photos.md](docs/demo-photos.md).
- [ ] No pictures of minors.
- [ ] Nothing deceptive, explicit or hateful.
- [ ] All material is in English.

Clothsy's own conditions:

- [ ] The photo shows exactly one adult who agreed to it.
- [ ] We have the right to use the garment picture too.
- [ ] Every try-on picture has a visible "Made with AI" label.
- [ ] The API key stays on the server.
- [ ] Our privacy note says photos go to a try-on service that deletes uploads within 35 days.

---

## 6. Judging

**Stage 1, pass or fail:** fits the theme and uses the Clothsy API.

**Stage 2, equal weight.** If scores tie, Technology decides. Judges may look only at our text, pictures and video, so those must explain everything.

| Judged on | What they want | How StyleCircle answers |
|---|---|---|
| Technology | Deep, real use of the API | Upload, start, check, safe retries, saved results, clear errors |
| Design | A complete product, not a demo | Runway, popup, group view, phone layout, every empty and error state |
| Impact | A real problem for real people | Friends planning outfits for one shared day |
| Idea | Creative, not obvious | Try-on for a **group**, not one shopper |

The main page also mentions try-on **speed** and **accuracy**. So we show a clear waiting screen, never repeat a finished try-on, and guide people to take good photos.

---

## 7. Prizes

| Place | Main page | Official rules |
|---|---|---|
| 1st | $2,500 | $5,000 |
| 2nd | $2,000 | $3,000 |
| 3rd | $500 | $2,000 |

The main page also promises swag for each winner. Its amounts add up to $5,000 as advertised, but the full rules seem to differ. Winners do a short exit interview.

---

## 8. Submission checklist

**Code**
- [ ] Repository has setup steps in the README
- [ ] Public with a licence file, **or** private and shared with hackthefashion@fabricvton.com
- [ ] No keys or private photos anywhere in the git history

**Text and pictures**
- [ ] Text description: features, how it works, our track (Styling & Wardrobe) and the value for shoppers
- [ ] Screenshots of the working project

**Video**
- [ ] 1 to 3 minutes
- [ ] Public on YouTube (preferred) or Vimeo
- [ ] Shows the project running on the device it was built for
- [ ] Shows the whole experience from start to end
- [ ] Shows how the Clothsy API is used
- [ ] No other brands, and no music we have no right to use

**Test link**
- [ ] Works without paying, with login details if any
- [ ] Stays working until judging ends (8 January 2027, plus some spare days)
- [ ] Demo event is ready with sample looks
- [ ] Enough Clothsy credits left for judges to try it

**Last check**
- [ ] Opened the link on a phone and in a private window
- [ ] Submitted by us, by hand, before 30 December ends

---

## 9. Questions to settle

1. Which prize list is right?
2. Clothsy's general privacy page says photos may be kept 90 days and used for AI training when the consent wording says so. The API docs say 35 days. Does the 90-day rule apply to API try-ons?
