# Put StyleCircle online

You need the code on GitHub, a free Supabase account and a free Vercel account. It takes about 20 minutes. You can do it before the Clothsy key arrives.

## 1. Supabase (saves the data and photos)
1. Open https://supabase.com, sign in, and press **New project**. Pick any name and a region near you.
2. When it is ready, open **SQL Editor**.
3. Paste all of `supabase/schema.sql` and press **Run**.
4. Do the same with `supabase/storage.sql`.
5. Open **Storage**. You should see a bucket called `photos`. It must **not** say "Public".
6. In the project settings, find the **project URL** and the **API keys**. Copy a **secret key** (starts with `sb_secret_`). On older projects it is called `service_role`; both work.

This secret key can read everything. Never put it in the code, a chat or a screenshot.

## 2. Vercel (runs the site)
1. Open https://vercel.com, sign in with GitHub, and press **Add New > Project**.
2. Import the repository. Do not change the build settings.
3. Open **Environment Variables** and add:

| Name | Value |
|---|---|
| `SUPABASE_URL` | the project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | the secret key |
| `TRYON_MODE` | `mock` |

4. Press **Deploy**.
5. Open **Settings > Functions** and pick the region closest to your Supabase project (Mumbai is `bom1`), then redeploy. A server far from the database makes every page about 8 times slower.
6. Share only the short **production** address (like `your-project.vercel.app`). Long addresses with random letters ask visitors to log in to Vercel.

## 3. Check it
1. Open the new web address and add `/e/demo`. Six people should stand on the runway.
2. Create an event and add a look on your phone. Use your own photo.
3. Open the link on another phone and vote.
4. Delete your look from My look. In Supabase Storage, its folder should be gone.

## 4. When the Clothsy key arrives
1. In Vercel, add `CLOTHSY_API_KEY` and change `TRYON_MODE` to `live`.
2. Test-mode tries count towards the limit of 60. Set it back to zero in the Supabase SQL Editor: `update usage set used = 0 where id = 1;`
3. Press **Redeploy**. New settings only work after that.
4. Make one real look first. Each one uses a credit.

## Keep it awake until judging ends
Supabase pauses free projects after about 7 quiet days. Open your live event every 2 or 3 days until 8 January. If you get a warning email or the site stops, open Supabase and press **Resume**.

## If something fails
- **The page asks to log in to Vercel:** you opened a preview address. Use the production address, or check **Settings > Deployment Protection**.
- **New code is not showing:** check **Settings > Environments > Production** in Vercel and see which Git branch it follows.
- **"permission denied for table" in the Logs:** `schema.sql` did not finish. Run the whole file again; it is safe to run twice.
- **Photos do not save:** run `storage.sql` again and check that the bucket is called `photos`.
- **The site says "paused" or times out:** open Supabase. The project may be paused.
- **"The database is not set up yet":** a Supabase setting is missing in Vercel. Add it and redeploy.
- **"Something went wrong on our side":** open the project in Vercel, then **Logs**, and read the newest red line.
