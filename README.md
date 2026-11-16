# Korea Trip Dashboard — setup guide

A shared trip board for you and your friends:

- **List of Visits.** Anyone can add or remove a place.
- **Food, Cafe and Shopping tables.** These include ★ favourites, ₩ cost, cost in S$, reviews, waiting time, opening hours and Naver links.
- **Itinerary.** Each person gets their own 7-day calendar covering 21-Dec-26 to 11-Jan-27. You can add, move or delete a slot, or invite a friend to it. Each slot is coloured red, yellow or green by the place's opening hours.
- **Notifications.** You see who added or removed things, and who invited you.
- **Weather.** Hourly weather for Yonsei.

**Cost: S$0.** It uses the Supabase **Free** plan and Vercel **Hobby** plan, with no custom web address.
One thing to know: a free Supabase project **pauses after 7 days with no activity**. Open the app at least once a week before the trip. If it does pause, press "Restore" in the Supabase dashboard.

You need: your GitHub account, Node.js (already installed), and about 30 minutes.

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
3. Leave **Allow new users to sign up** **ON** for now. *(See Step 6.)*

## Step 3 — Copy your two keys

1. In Supabase, click **Connect** at the top, or go to **Project Settings** → **API** / **API Keys**.
2. Note down:
   - **Project URL**, which looks like `https://abcdxyz.supabase.co`
   - **anon public** key, which is a long text. Newer dashboards call it the **publishable** key. Either one works.

Never use the **service_role** / **secret** key in this app.

## Step 4 — Put the code on GitHub

1. Go to **github.com** → **+** (top right) → **New repository**.
   - Name: `korea-trip`
   - **Private** is fine
   - Click **Create repository**.
2. On the new, empty repository page, click **uploading an existing file**.
3. Unzip `korea-trip.zip` on your computer. Open the `korea-trip` folder, select **everything inside it** (`app`, `components`, `lib`, `supabase`, `package.json`, and so on), and drag it all onto the GitHub page.
   - Don't upload a `node_modules` folder if you have one.
   - On a Mac, press Cmd+Shift+. to show hidden files so `.gitignore` gets uploaded too. It's optional.
4. Click **Commit changes**.

## Step 5 — Put it online (Vercel Hobby, free)

1. Go to **vercel.com** → **Sign Up** → choose **Hobby** → **Continue with GitHub**.
2. Click **Add New…** → **Project**, find `korea-trip`, and click **Import**. If GitHub asks, allow Vercel to see that repository.
3. Before deploying, open **Environment Variables** and add these two:
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL from Step 3 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon / publishable key from Step 3 |
4. Click **Deploy**. After a minute or two you get a free address like `https://korea-trip-xxxx.vercel.app`.
5. Open it, click **Create an account**, and pick your username and password.

## Step 6 — Invite your friends

1. Send your friends the `.vercel.app` link. Each one creates their own account.
2. Once all 7 of you have signed up, go back to Supabase → **Authentication** → **Sign In / Providers**. Turn **Allow new users to sign up** **OFF**, so nobody else can join.

---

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

Edit a file on GitHub (open the file → ✏️ → **Commit changes**). Vercel redeploys automatically within a minute or two.

### Optional: run it on your own computer first

```bash
cd korea-trip
npm install
cp .env.example .env.local     # then paste your two keys into .env.local
npm run dev                     # open http://localhost:3000
```

## What's in this folder

| Path | What it is |
|---|---|
| `supabase/schema.sql` | Tables, security rules, live updates |
| `supabase/seed.sql` | Your 17 places |
| `app/` | Page shell and styles |
| `components/` | Each dashboard section |
| `lib/` | Helpers: Supabase connection, 24-hour time and colour rules, weather, exchange rate |
