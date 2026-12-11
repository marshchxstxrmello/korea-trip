# Korea Trip Dashboard — setup guide

A shared trip board for you and your friends:

- **List of Visits.** Anyone can add or remove a place.
- **Food, Cafe and Shopping tables.** These include ★ favourites, ₩ cost, cost in S$, reviews, waiting time, opening hours and Naver links.
- **Itinerary.** Each person gets their own 7-day calendar covering 21-Dec-26 to 11-Jan-27. You can add, move or delete a slot, or invite a friend to it. Each slot is coloured red, yellow or green by the place's opening hours.
- **Notifications.** You see who added or removed things, and who invited you.
- **Weather.** Hourly weather for Yonsei.

**Cost: S$0.** It uses the Supabase **Free** plan and Vercel **Hobby** plan, with no custom web address.
One thing to know: a free Supabase project **pauses after 7 days with no activity**. Open the app at least once a week before the trip. If it does pause, press "Restore" in the Supabase dashboard.

You need: your GitHub account, Node.js (already installed), and about 45 minutes.

---

## Step 1 — Create the database (Supabase)

1. Go to **supabase.com** → **Start your project** → **Continue with GitHub** and sign in with your GitHub account.
2. Click **New project**:
   - Name: `korea-trip`
   - Database password: click **Generate** and save it somewhere. You won't need it day to day.
   - Region: **Southeast Asia (Singapore)** or **Northeast Asia (Seoul)**
   - Plan: **Free**
3. Wait about 2 minutes for it to finish setting up.
4. In the left menu, open **SQL Editor** → **New query**. Open `supabase/schema.sql` from this folder, copy everything, paste it in, and press **Run**. You should see "Success. No rows returned".
5. Start another **New query**, paste everything from `supabase/seed.sql`, and press **Run**. This adds your 17 food and cafe places.

## Step 2 — Let friends log in with a username

The app turns each username into a hidden email address. Supabase must therefore not try to send confirmation emails.

1. In Supabase, open **Authentication** → **Sign In / Providers** (on some dashboards it's called **Providers** → **Email**).
2. Turn **Confirm email** **OFF** and save.
3. Leave **Allow new users to sign up** **ON** for now. *(See Step 7.)*

## Step 3 — Copy your two keys

1. In Supabase, click **Connect** at the top, or go to **Project Settings** → **API** / **API Keys**.
2. Note down:
   - **Project URL**, which looks like `https://abcdxyz.supabase.co`
   - **anon public** key, which is a long text. Newer dashboards call it the **publishable** key. Either one works.

Never use the **service_role** / **secret** key in this app.

## Step 4 — Preview it on your computer (before going live)

This runs the app on your own computer so you can click around and spot problems before anything goes online. It uses your real Supabase database, so anything you add here is saved for real.

**4.1 Unzip the project.** Unzip `korea-trip.zip` somewhere easy to find, e.g. your **Desktop**. You'll get a folder called `korea-trip`.

**4.2 Open a terminal in that folder.**
- **Windows:** open the `korea-trip` folder in File Explorer, click the address bar, type `cmd` and press **Enter**.
- **Mac:** open **Terminal** (Cmd+Space, type *Terminal*), type `cd ` (with a space after it), drag the `korea-trip` folder into the Terminal window, and press **Enter**.

To check you're in the right place, type `dir` (Windows) or `ls` (Mac) and press Enter. You should see `package.json`, `app` and `components` listed.

**4.3 Check Node.js works.** Type this and press Enter:
```bash
node -v
```
You should see a version number such as `v20.11.0`. Anything from **v18.17** up is fine. If you see "not recognized" or "command not found", close the terminal, reopen it and try again. If it still fails, reinstall Node.js from nodejs.org (the **LTS** version).

**4.4 Install the app's building blocks.** This is needed once only, and again whenever `package.json` changes. It takes 1–3 minutes and creates a `node_modules` folder.
```bash
npm install
```
Warnings in yellow are normal. Red **ERR!** lines are not: copy them to me if you see any.

**4.5 Add your two keys.** Make a copy of `.env.example` named `.env.local`:
- **Windows:** `copy .env.example .env.local`
- **Mac:** `cp .env.example .env.local`

Then open `.env.local` in a text editor (Notepad on Windows, TextEdit on Mac) and replace the two placeholder values with your **Project URL** and **anon / publishable key** from Step 3. There should be no spaces or quotes around them. Save the file.

> On a Mac, files starting with a dot are hidden in Finder. Press **Cmd+Shift+.** to show them, or run `open -e .env.local` in Terminal to open it in TextEdit.

**4.6 Start the preview.**
```bash
npm run dev
```
After a few seconds you'll see `Local: http://localhost:3000`. Open that address in your browser. You should see the login page. Create your account and try everything out.

**4.7 Making changes while previewing.** Leave the terminal running. Every time you save a file in the `korea-trip` folder, the page in your browser updates within a second or two. If something breaks, the error appears both in the browser and in the terminal.

**4.8 Test the real build (optional, recommended before going live).** Vercel runs a stricter "production build" than the preview does. Stop the preview with **Ctrl+C**, then run:
```bash
npm run build
```
If it ends with a list of routes and no red errors, it will build on Vercel too. You can then try that exact version with `npm start` and open http://localhost:3000 again.

**4.9 Stop the preview.** Click the terminal and press **Ctrl+C**. If it asks *Terminate batch job (Y/N)?*, type `Y`.

**Common problems**
| You see | Fix |
|---|---|
| A "Setup needed … Missing NEXT_PUBLIC_SUPABASE_URL" page | `.env.local` is missing, misnamed (e.g. saved as `.env.local.txt`) or not in the `korea-trip` folder. Fix it, then stop (Ctrl+C) and run `npm run dev` again: key changes only load on restart. |
| `Port 3000 is in use` | Another preview is still running. Close the other terminal, or open the address it prints instead (e.g. `localhost:3001`). |
| `npm: command not found` / `'npm' is not recognized` | Node.js isn't installed or the terminal was open before you installed it. Reopen the terminal (see 4.3). |
| `Module not found: Can't resolve 'maplibre-gl'` | Run `npm install` again (`package.json` has changed). |
| Login says "Confirm email is still on" | Redo Step 2. |

`.env.local` and `node_modules` stay on your computer: never upload them to GitHub. The included `.gitignore` already keeps them out if you use Git.

## Step 5 — Put the code on GitHub

1. Go to **github.com** → **+** (top right) → **New repository**.
   - Name: `korea-trip`
   - **Private** is fine
   - Click **Create repository**.
2. On the new, empty repository page, click **uploading an existing file**.
3. Open the `korea-trip` folder from Step 4. Select **everything inside it** (`app`, `components`, `lib`, `supabase`, `package.json`, and so on) and drag it all onto the GitHub page.
   - **Don't** upload the `node_modules` folder, the `.next` folder or `.env.local`. Step 4 created them, and they stay on your computer.
   - On a Mac, press Cmd+Shift+. to show hidden files so `.gitignore` gets uploaded too. It's optional.
4. Click **Commit changes**.

## Step 6 — Put it online (Vercel Hobby, free)

1. Go to **vercel.com** → **Sign Up** → choose **Hobby** → **Continue with GitHub**.
2. Click **Add New…** → **Project**, find `korea-trip`, and click **Import**. If GitHub asks, allow Vercel to see that repository.
3. Click **Deploy**. On the import page, the **Environment Variables** section may be folded away or missing. That's fine: you add the keys in the next step. The first deploy will show "Setup needed" until then.
4. After the deploy finishes, open the project and go to **Settings** → **Environment Variables**. Add these two, ticking **Production**, **Preview** and **Development** for each:
   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL from Step 3 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon / publishable key from Step 3 |

   Both are **public config, not secrets**. Anything starting with `NEXT_PUBLIC_` is sent to every visitor's browser. The anon/publishable key is designed for that: the security rules in `schema.sql` decide what each logged-in user can do. Leave Vercel's **Sensitive** switch off.
5. Redeploy so the site picks up the keys:
   - Go to the **Deployments** tab and click **⋯** next to the latest deployment → **Redeploy**.
   - Untick **Use existing Build Cache** if it's shown, then confirm. The keys are built into the site, so the site must be rebuilt for them to take effect.
6. When it finishes, open your free address, like `https://korea-trip-xxxx.vercel.app`. Click **Create an account**, then pick your username and password.

## Step 7 — Invite your friends

1. Send your friends the `.vercel.app` link. Each one creates their own account.
2. Once all 7 of you have signed up, go back to Supabase → **Authentication** → **Sign In / Providers**. Turn **Allow new users to sign up** **OFF**, so nobody else can join.

---

## Update 2: dark theme, collapsible sidebar, Seoul map

If you set the app up before this update:

1. **Supabase → SQL Editor → New query.** Paste `supabase/002_map_pins.sql` and press **Run**. This adds map coordinates to each place.
2. **GitHub → your `korea-trip` repository → Add file → Upload files.** Drag in everything from the new `korea-trip` folder and click **Commit changes**. Files with the same name are replaced.
   - Changed: `package.json`, `app/layout.js`, `app/globals.css`, `components/Dashboard.js`, `components/VisitList.js`, `components/VisitForm.js`, `components/Login.js`
   - New: `components/VisitMap.js`, `components/Icons.js`, `lib/geocode.js`, `supabase/002_map_pins.sql`
3. Vercel rebuilds by itself. It installs the map library (MapLibre) automatically because `package.json` changed.

**Putting your places on the map.** The map starts empty. In **List of Visits** there are three ways to add pins:
- **Auto-locate from address** looks up every place that has an address, one per second, using OpenStreetMap's free search. Some romanised addresses won't be found.
- **Place a pin by hand** lets you pick a place and then click its spot on the map. To fix a wrong pin, select it and click **Move pin**.
- **Edit → Map pin** lets you paste coordinates. In Google Maps, right-click the place, then click the numbers at the top to copy them (e.g. `37.5571, 126.9368`).

The map uses OpenFreeMap's dark style, built from OpenStreetMap data. It's free with **no API key, no sign-up and no usage limit**. The credit shows in the corner.

## Using it

- **List of Visits** → **+ New visit** asks for 5 fields: Name, Category, Address, Postal and Naver link. Any of them can be left blank.
  - Everyone sees a new place straight away and gets a notification.
  - **✕ Remove** shows only for places you added, and for the starter list.
- **Food / Cafe / Shopping**:
  - ☆ marks a favourite.
  - **+ Itinerary** asks for Day (DD-MMM-YY), Start Time (HHMM, 24-hour) and Duration (HHMM).
  - **Edit** lets anyone fill in cost, reviews, waiting time, opening hours and emoji.
- **Itinerary** shows one week at a time. Use **Next week (Mon) ▶** to page through the 4 weeks.
  - Tap a slot to **Delete**, **Move**, or **Invite** someone by username.
  - Slots you were invited to (and accepted) show with a blue edge.
  - Colours:
    - **Red**: the place isn't open then.
    - **Yellow**: the slot starts in the last hour before closing.
    - **Green**: otherwise.
    - **Dashed grey with "hours?"**: the place's opening hours aren't filled in yet. Use **Edit** to add them.
- **🔔** shows who added or removed things and who invited you. Invites have **Accept** and **Decline** buttons.
- **Avg S$** uses the KRW→SGD rate from Frankfurter (European Central Bank data). Until 22-Dec-26 it uses the latest rate. From that day it uses the 22-Dec-26 rate.
- **Weather** comes from Open-Meteo for Yonsei. It reloads every hour, with the past 24 hours and the next 24 hours.

## Changing the code later

The safe routine for any change:
1. Edit the files in your `korea-trip` folder with the preview running (`npm run dev`, see Step 4). Check the result at http://localhost:3000.
2. Optional: run `npm run build` to be sure it will build on Vercel.
3. Upload only the files you changed to GitHub, into the same folders (**Add file → Upload files → Commit changes**). For a one-line fix you can also edit the file directly on GitHub (open the file → ✏️ → **Commit changes**).
4. Vercel redeploys automatically within a minute or two. Check **Deployments** if the site doesn't update.

If `package.json` changed, run `npm install` again before previewing.

## What's in this folder

| Path | What it is |
|---|---|
| `supabase/schema.sql` | Tables, security rules, live updates |
| `supabase/seed.sql` | Your 17 places |
| `app/` | Page shell and styles |
| `components/` | Each dashboard section |
| `lib/` | Helpers: Supabase connection, 24-hour time and colour rules, weather, exchange rate |
