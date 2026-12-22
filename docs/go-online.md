# Put StyleCircle online

You need the code on GitHub, a free Supabase account and a free Vercel account. It takes about 20 minutes. You can do it before the Clothsy key arrives.

## 1. Supabase (saves the data and photos)
1. Open https://supabase.com, sign in, and press **New project**. Pick any name and a region near you.
2. When it is ready, open **SQL Editor**.
3. Paste all of `supabase/schema.sql` and press **Run**.
4. Do the same with `supabase/storage.sql`.
5. Open **Storage**. You should see a bucket called `photos`. It must **not** say "Public".
6. In the project settings, find the **project URL** and the secret **service role** key. You need them in the next part.

The service role key can read everything. Never put it in the code, a chat or a screenshot.

## 2. Vercel (runs the site)
1. Open https://vercel.com, sign in with GitHub, and press **Add New > Project**.
2. Import the repository. Do not change the build settings.
3. Open **Environment Variables** and add:

| Name | Value |
|---|---|
| `SUPABASE_URL` | the project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | the service role key |
| `TRYON_MODE` | `mock` |

4. Press **Deploy**.

## 3. Check it
1. Open the new web address and add `/e/demo`. Six people should stand on the runway.
2. Create an event and add a look on your phone. Use your own photo.
3. Open the link on another phone and vote.
4. Delete your look from My look. In Supabase Storage, its folder should be gone.

## 4. When the Clothsy key arrives
1. In Vercel, add `CLOTHSY_API_KEY` and change `TRYON_MODE` to `live`.
2. Press **Redeploy**. New settings only work after that.
3. Make one real look first. Each one uses a credit.

## If something fails
- **"The database is not set up yet":** a Supabase setting is missing in Vercel. Add it and redeploy.
- **"Something went wrong on our side":** open the project in Vercel, then **Logs**, and read the newest red line.
