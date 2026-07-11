# 🎰 Bunch — Restaurant Loyalty & Review Engine

A mobile-first web application that helps restaurants collect Google reviews and drive repeat visits through a gamified "spin-to-win" experience. Customers scan a QR code at their table, leave a review, spin a prize wheel, and receive a claimable reward — all backed by a real-time database and a restaurant-facing dashboard.

## 🎯 The Concept

1. **Scan** — The customer scans a QR code on the table or menu.
2. **Review** — They're invited to leave a Google review for the restaurant.
3. **Spin** — After reviewing, they spin the prize wheel (free fries, dessert, etc.).
4. **Win** — Winners receive a unique QR code, delivered by email and displayed on screen.
5. **24h Delay** — The reward QR becomes usable only after 24 hours, encouraging a return visit.
6. **Redeem** — On their next visit, staff scan the reward QR from the dashboard. Each QR can only be claimed **once**.

## ✨ Features

- **Spin-to-win wheel** with smooth animations, sound effects, and configurable prizes
- **Review gate** — players unlock the game after leaving a Google review
- **Unique QR tokens** generated per winner (UUID-based, single-use)
- **24-hour activation delay** to drive repeat visits
- **Email delivery** of the reward QR code
- **Restaurant dashboard** with live stats (plays, wins, redemptions)
- **QR scanner** (camera-based) for staff to validate and redeem rewards
- **Double-redemption protection** — a claimed reward can never be reused
- **Mobile-only enforcement** to keep the experience fair and consistent

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| Database | Supabase (PostgreSQL) |
| Auth & security | Supabase Row Level Security |
| QR scanning | jsQR (camera stream) |
| QR generation | qrcode.react |
| Email | EmailJS |
| Icons | Lucide React |

## 📁 Project Structure

```
bunch-roulette/
├── App.tsx                      # Main app + routing (game / dashboard / scan)
├── components/
│   ├── Wheel.tsx                # Animated prize wheel (SVG)
│   ├── FormModal.tsx            # Customer info form
│   ├── ReviewGate.tsx           # Google review step before playing
│   ├── Timer.tsx                # 24h countdown display
│   ├── Dashboard.tsx            # Restaurant stats dashboard
│   └── ScanPage.tsx             # Camera QR scanner for staff
├── services/
│   ├── supabaseClient.ts        # Supabase connection
│   ├── playService.ts           # DB operations (create, read, claim)
│   └── emailService.ts          # Email delivery via EmailJS
├── constants.ts                 # Prize configuration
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

Row Level Security is enabled on the table.

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A free Supabase project

### Installation

```bash
# Install dependencies
npm install

# Run the schema (supabase_schema.sql) in your Supabase SQL Editor

# Configure your Supabase URL and anon key in services/supabaseClient.ts

# Start the dev server
npm run dev
```

### Routes

| URL | View |
|-----|------|
| `/` | Customer game (review → spin → win) |
| `/?view=dashboard` | Restaurant dashboard |
| `/?view=scan` | Staff QR scanner |

## 🔐 Security Notes

- Only the **anon** Supabase key is used client-side, protected by Row Level Security.
- Reward tokens are UUIDs — non-guessable and single-use.
- The redemption check happens server-side (via the database), preventing reuse.

## 📸 Configuration

Before going live, update:
- `GOOGLE_REVIEW_URL` in `components/ReviewGate.tsx` (your restaurant's Google review link)
- `PRIZES` in `constants.ts` (your reward list and win/loss ratio)
- EmailJS credentials in `services/emailService.ts`

## 📄 License

MIT

---

Built as a full-stack portfolio project demonstrating React, TypeScript, PostgreSQL, and real-time data handling.
