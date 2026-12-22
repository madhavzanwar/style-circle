// The ready-made event at /e/demo, with six sample friends.
// The photos are free stock photos, see docs/photo-credits.md. The names are made up.
import { randomUUID } from "node:crypto";

const A = (id, title, pieces) => ({ id, title, pieces });
const FRIENDS = [
  ["Asha", A("asha", "Purple puffer and flared jeans", [["Purple puffer jacket", "Jacket", 73.9, 18.5], ["Flared blue jeans", "Jeans", 48, 60.9], ["White sneakers", "Shoes", 79.5, 95.1]])],
  ["Kabir", A("kabir", "Red leather and wide trousers", [["Red leather jacket", "Jacket", 32.3, 26.7], ["Wide black trousers", "Trousers", 54.2, 66.4], ["Silver sunglasses", "Sunglasses", 62, 8.2]])],
  ["Zoya", A("zoya", "Crop tee and cargos", [["White crop tee", "T-shirt", 31.8, 26.7], ["Beige cargo pants", "Trousers", 35.4, 62.3], ["Colour-block sneakers", "Shoes", 26.9, 95.8]])],
  ["Dev", A("dev", "Oversized shirt and denim cargos", [["White oversized shirt", "Shirt", 43.5, 34.9], ["Denim cargo jeans", "Jeans", 19.2, 69.1], ["White sneakers", "Shoes", 56.4, 88.3]])],
  ["Arjun", A("arjun", "All-black shearling fit", [["Black shearling jacket", "Jacket", 32, 28.1], ["Black joggers", "Trousers", 55.7, 66.4], ["Chain necklace", "Jewellery", 50.3, 18.8]])],
  ["Rohan", A("rohan", "Oversized tee and shorts", [["White oversized tee", "T-shirt", 65.6, 34.9], ["Grey sweat shorts", "Shorts", 55.8, 62.3], ["Black chain", "Jewellery", 63.6, 25.3]])],
];
const VOTES = [4, 2, 5, 3, 3, 4];

export async function ensureDemo(store) {
  const found = await store.getEvent("demo");
  if (found) return found;
  const now = Date.now();
  const event = { id: randomUUID(), code: "demo", name: "Freshers' Fest", occasion: "College fest", event_date: "2027-02-14", host_name: "Asha", host_token_hash: "none", tries_used: 0, created_at: new Date(now).toISOString() };
  if (!(await store.createEvent(event))) return store.getEvent("demo"); // another request made it first
  for (const [i, [name, look]] of FRIENDS.entries()) {
    const at = new Date(now + i * 1000).toISOString(), id = randomUUID();
    await store.createLook(
      { id, event_id: event.id, friend_name: name, outfit_title: look.title, status: "ready", display: "cutout", label: "sample", owner_token_hash: "none", result_path: `static:/samples/${look.id}.webp`, tries: 0, attempt: 0, consent_at: at, created_at: at },
      look.pieces.map(([n, c, x, y], j) => ({ id: randomUUID(), look_id: id, position: j + 1, name: n, category: c, image_path: `static:/samples/${look.id}-${j + 1}.webp`, pin_x: x, pin_y: y, tried_on: true })),
    );
    for (let v = 0; v < VOTES[i]; v++) await store.setVote({ event_id: event.id, visitor_id: `demo-${i}-${v}`, look_id: id });
  }
  return event;
}
