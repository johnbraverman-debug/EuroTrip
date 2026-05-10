# 🇫🇷 Paris → Nice 2026 Trip Planner

A collaborative 10-day trip planner with AI chat, group notes, trains, and a booking checklist.

---

## Deploy in 15 minutes

### Step 1 — Supabase (free database for group notes)

1. Go to [supabase.com](https://supabase.com) → **Start for free**
2. Create a new project (name it anything, pick a region near Europe)
3. Once created, go to **SQL Editor** and run this:

```sql
create table notes (
  id uuid default gen_random_uuid() primary key,
  stop_id text not null,
  author text not null,
  text text not null,
  type text not null,
  created_at timestamptz default now()
);

alter table notes enable row level security;

create policy "Anyone can read notes"
  on notes for select using (true);

create policy "Anyone can insert notes"
  on notes for insert with check (true);
```

4. Go to **Project Settings → API**
5. Copy your **Project URL** and **anon public key** — you'll need these in Step 3.

---

### Step 2 — Anthropic API Key (for the AI chat tab)

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an account and go to **API Keys**
3. Create a new key — copy it

---

### Step 3 — Deploy to Vercel (free hosting)

1. Go to [vercel.com](https://vercel.com) → **Sign up with GitHub**
2. Click **Add New → Project**
3. **Upload this folder** (drag and drop, or connect via GitHub)
4. Before clicking Deploy, add these **Environment Variables**:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon key |
| `ANTHROPIC_API_KEY` | Your Anthropic API key |

5. Click **Deploy** — takes about 60 seconds
6. Vercel gives you a URL like `paris-trip.vercel.app`

**Send that URL to your group. Done.**

---

## Sharing with your group

- Anyone with the URL can view the itinerary
- They set their name in the bar at the top to post notes
- No account needed — just the link
- Group notes are shared in real-time across all devices

---

## Running locally (optional)

```bash
npm install
cp .env.example .env.local
# fill in .env.local with your keys
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)
