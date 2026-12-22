// The ready-made event at /e/demo, with six sample friends.
// The photos are free stock photos, see docs/photo-credits.md. The names are made up.
import { randomUUID } from "node:crypto";

const A = (id, title, pieces) => ({ id, title, pieces });
const FRIENDS = [
  ["Asha", A("asha", "Red kurta and floral dupatta", [["Red kurta set", "Outfit", 26.1, 41.9], ["Floral dupatta", "Dupatta", 69.3, 53.4], ["Gold heels", "Shoes", 20.4, 97.1]])],
  ["Kabir", A("kabir", "Ivory sherwani and pink stole", [["Ivory sherwani", "Outfit", 57, 34.9], ["Rani pink stole", "Stole", 41.2, 59.5], ["Cream mojaris", "Shoes", 46.1, 96.5]])],
  ["Meera", A("meera", "Wine lehenga", [["Wine lehenga", "Outfit", 57.9, 72.9], ["Kundan necklace", "Jewellery", 52, 35.8], ["Bridal bangles", "Jewellery", 39.7, 43.5]])],
  ["Dev", A("dev", "Silver silk kurta", [["Silver silk kurta", "Outfit", 49.7, 45.8], ["Blue jeans", "Trousers", 40.6, 82.8], ["Tan shoes", "Shoes", 62.6, 95.1]])],
  ["Zoya", A("zoya", "Navy printed suit", [["Navy printed suit", "Outfit", 20.8, 51], ["Grey dupatta", "Dupatta", 39.4, 64], ["Pearl necklace", "Jewellery", 26.1, 26.2]])],
  ["Tara", A("tara", "Mint kurta set", [["Mint kurta set", "Outfit", 44.7, 52.7], ["Mint dupatta", "Dupatta", 69.1, 55.4], ["Strappy sandals", "Shoes", 46.7, 96.5]])],
];
const VOTES = [4, 2, 5, 3, 3, 4];

export async function ensureDemo(store) {
  const found = await store.getEvent("demo");
  if (found) return found;
  const now = Date.now();
  const event = { id: randomUUID(), code: "demo", name: "Riya's Wedding", occasion: "Wedding", event_date: "2027-02-14", host_name: "Asha", host_token_hash: "none", tries_used: 0, created_at: new Date(now).toISOString() };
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
