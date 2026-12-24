const num = (name, fallback) => {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n >= 0 && process.env[name] !== "" ? n : fallback;
};

export const config = () => ({
  mode: process.env.TRYON_MODE === "live" ? "live" : "mock",
  perEvent: num("MAX_TRYONS_PER_EVENT", 12),
  perFriend: num("MAX_TRYONS_PER_FRIEND", 2),
  total: num("MAX_TRYONS_TOTAL", 60),
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  onVercel: Boolean(process.env.VERCEL),
});

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const OCCASIONS = ["Party", "College fest", "Wedding", "Farewell", "Trip", "Other"];
