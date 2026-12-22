// The ready-made event at /e/demo, with six drawn friends.
import { randomUUID } from "node:crypto";

const A = (id, title, pieces) => ({ id, title, pieces });
const FRIENDS = [
  ["Asha", A("asha", "Emerald anarkali", [["Emerald anarkali", "Outfit", 50, 38], ["Gold dupatta", "Dupatta", 62, 58], ["Gold juttis", "Shoes", 56, 96]])],
  ["Kabir", A("kabir", "Midnight bandhgala", [["Midnight bandhgala", "Outfit", 50, 34], ["Navy trousers", "Trousers", 43, 68], ["Brown loafers", "Shoes", 57, 96]])],
  ["Meera", A("meera", "Rose lehenga", [["Rose lehenga", "Outfit", 50, 60], ["Kundan necklace", "Jewellery", 50, 23.5], ["Rose juttis", "Shoes", 56, 96.5]])],
  ["Dev", A("dev", "Ivory kurta and shawl", [["Ivory kurta", "Outfit", 56, 42], ["Maroon shawl", "Shawl", 37, 34], ["Tan mojaris", "Shoes", 57, 96]])],
  ["Zoya", A("zoya", "Marigold sharara", [["Marigold sharara", "Outfit", 47, 40], ["Berry potli bag", "Bag", 64, 56], ["Berry heels", "Shoes", 57, 96]])],
  ["Tara", A("tara", "Lilac saree", [["Lilac saree", "Outfit", 50, 52], ["Silver jhumkas", "Jewellery", 57, 14], ["Indigo flats", "Shoes", 56, 96]])],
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
