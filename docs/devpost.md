# Devpost text (draft)

Check every line against the finished project before you send it. Lines marked **[after key]** are only true once the real API has been tested.

**Tagline:** See the whole group before the day.

**Track:** Styling & Wardrobe

## The problem
Friends plan outfits for a wedding, a fest or a farewell in a group chat. They send photos of clothes on hangers. Nobody can see how the group will look together until the day, when it is too late to change.

## What it does
- One person makes an event and shares a link or QR code.
- Each friend adds one photo of themselves and one of their outfit.
- Clothsy AI shows each friend wearing it. **[after key]**
- All looks stand on one shared runway. You can turn it, open a look and see each piece.
- Everyone gets one vote. Results update for the whole group.
- Group view puts everyone side by side and points out matching colours.

## How we built it
- Plain HTML, CSS and JavaScript. The runway is our own spring and perspective maths, with no 3D library.
- The background is removed in the browser with a small open-source model (U-2-Net), so people stand together on one runway. The AI picture itself is never changed.
- Node functions on Vercel, with Supabase for data and private photos.
- The Clothsy SDK runs only on our server. We upload both images, start a try-on with a safe retry key, check it, and save the result once so no credit is spent twice. **[after key]**

## Hard parts
- Keeping the ring full and balanced for any number of friends, from 1 to more than 12.
- Making the phone version a walking line instead of a squeezed ring.
- Building everything before we had a key, with a fake try-on that behaves like the real one.

## Value for shoppers
People see an outfit on themselves and next to their friends before they buy or pack it.

## What's next
- Try shoes and jewellery in the picture too.
- Suggest a swap when two outfits clash.

## Built with
clothsy-ai, javascript, node.js, supabase, vercel
