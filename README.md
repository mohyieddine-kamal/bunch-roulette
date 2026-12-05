# 🎰 Bunch: Restaurant Loyalty Engine

A mobile-first web application that helps restaurants drive repeat visits through a gamified "spin-to-win" experience. Customers scan a QR code at their table, spin a prize wheel and receive a reward they can claim on their next visit, backed by a PostgreSQL database and a staff dashboard.

**🔗 Live demo: [bunch-roulette.vercel.app](https://bunch-roulette.vercel.app)** (demo mode: playable on desktop, no real rewards, use a test email)

## 🎯 The Concept

1. **Scan**: the customer scans a QR code on the table or menu.
2. **Spin**: they enter their first name and email (phone and marketing consent are optional), then spin the prize wheel (one play per email).
3. **Win**: winners receive a unique QR code, delivered by email and displayed on screen.
4. **24h delay**: the reward QR becomes usable only after 24 hours, encouraging a return visit.
5. **Redeem**: on their next visit, a staff member scans the reward QR. Each QR can only be claimed **once**.

After playing, customers see an optional invitation to leave a Google review. It is not tied to the game or to any reward, in line with Google's policy on incentivized reviews.

## ✨ Features

- **Spin-to-win wheel** with smooth animations, sound effects and configurable prizes
- **Server-side draw**: the prize, the QR token and the activation date are decided by a PostgreSQL function, never by the browser
- **Unique QR tokens** (UUID, single-use) and **one play per email**
- **24-hour activation delay** to drive repeat visits
- **Email delivery** of the reward QR code
- **Staff area** behind Supabase Auth: dashboard with stats (plays, wins, redemptions) and a camera-based QR scanner
- **Atomic redemption**: the check and the update happen in a single SQL statement, so a reward can never be claimed twice, even by two simultaneous scans
- **Mobile-only game** to keep the experience fair and consistent (a demo mode opens it on desktop)
- **Small customer bundle**: the staff pages (dashboard, QR scanner) are loaded only when a staff member opens them

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS (PostCSS build) |
| Database | Supabase (PostgreSQL) |
| Auth & security | Supabase Auth, Row Level Security, PL/pgSQL functions |
| QR scanning | jsQR (camera stream) |
| QR generation | qrcode.react |
| Email | EmailJS |
| Icons | Lucide React |
| Hosting | Vercel (static site + daily cron function) |

## 📁 Project Structure

```
bunch-roulette/
├── App.tsx                      # Main app + routing (game / dashboard / scan)
├── index.css                    # Tailwind entry point
├── components/
│   ├── Wheel.tsx                # Animated prize wheel (SVG)
│   ├── FormModal.tsx            # Customer info form
│   ├── ReviewPrompt.tsx         # Optional Google review invitation (after playing)
│   ├── StaffLogin.tsx           # Staff sign-in (dashboard and scanner)
│   ├── Timer.tsx                # 24h countdown display
│   ├── Dashboard.tsx            # Restaurant stats dashboard
│   └── ScanPage.tsx             # Camera QR scanner for staff
├── services/
│   ├── supabaseClient.ts        # Supabase connection
│   ├── playService.ts           # Calls to play_wheel / claim_prize, dashboard query
│   └── emailService.ts          # Email delivery via EmailJS
├── api/
│   └── keep-alive.ts            # Daily cron: keeps the free Supabase project active
├── supabase_schema.sql          # Table, RLS policies, grants and SQL functions (safe to re-run)
├── vercel.json                  # Cron schedule
├── constants.ts                 # Prizes shown on the wheel
└── types.ts                     # TypeScript types
```

## 🗄️ Database Schema

A single `plays` table tracks each game:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `first_name`, `email`, `phone` | text | Customer info |
| `prize_label` | text | Prize won |
| `is_win` | boolean | Win or loss |
| `qr_token` | text (unique) | Single-use reward token |
| `activation_time` | timestamptz | When the QR becomes usable (24h) |
| `is_claimed` | boolean | Whether the reward was redeemed |
| `claimed_at` | timestamptz | Redemption timestamp |

Row Level Security is enabled and the browser never reads or writes the table directly:

| Function | Who can call it | What it does |
|----------|-----------------|--------------|
| `play_wheel(first_name, email, phone, opt_in)` | anyone (anon) | Validates the input, refuses a second play with the same email, draws the result, creates the QR token and activation date, inserts the play |
| `claim_prize(token)` | signed-in staff | Marks the reward as claimed only if it is a win, active and not yet claimed, in one `UPDATE ... WHERE` statement |
| `keep_alive()` | anon | Returns 1. Called once a day by the Vercel cron so the free Supabase project is not paused for inactivity |

Staff accounts can also read the table for the dashboard (`SELECT` grant and policy for the `authenticated` role). Grants are written explicitly, since new Supabase projects no longer expose tables to the API automatically.

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A free Supabase project

### Installation

```bash
# Install dependencies
npm install

# Create the table, policies and functions:
# run supabase_schema.sql in Supabase > SQL Editor
# (the script can be re-run, it also upgrades a database created with an older version)

# Configure the environment
cp .env.example .env   # then fill in your Supabase URL and anon (publishable) key

# Create a staff account in Supabase > Authentication > Users

# Start the dev server
npm run dev
```

### Routes

| URL | View |
|-----|------|
| `/` | Customer game (form → spin → reward) |
| `/?view=dashboard` | Restaurant dashboard (staff sign-in) |
| `/?view=scan` | Staff QR scanner (staff sign-in) |

### Deploy on Vercel

1. Import the repository in Vercel (the Vite preset is detected automatically).
2. Add the variables from `.env.example` in Project Settings > Environment Variables. Set `VITE_DEMO_MODE=true` for a public portfolio demo.
3. Deploy. The cron in `vercel.json` calls `/api/keep-alive` once a day.

In demo mode the game also works on desktop, a banner says that no real reward is given, and a button lets visitors play again with another email.

## 🔐 Security Notes

- The anon key is public by design. With it, a visitor can only call `play_wheel`: the table itself has no policy for the `anon` role, so customer data can't be read or changed from the browser.
- The result of a play is decided in the database, so a modified client can't choose its prize.
- Redemption and the dashboard require a signed-in staff account. Disable public sign-ups in Supabase (Authentication > Sign In / Providers) so only accounts you create can sign in.
- Marketing consent is opt-in: the checkbox is unchecked by default and is not required to play.

## 📸 Configuration

Before going live, update:
- `.env`: Supabase URL and anon key, your restaurant's Google review link and, to email the reward QR code, the EmailJS IDs
- `PRIZES` in `constants.ts` and the matching prize list and win rate in `play_wheel` (`supabase_schema.sql`)

---

Built as a full-stack portfolio project demonstrating React, TypeScript, PostgreSQL and Supabase.
