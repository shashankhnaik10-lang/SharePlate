# SharePlate

**Good food deserves a good next stop.**

SharePlate is a complete, responsive hackathon web application that connects local businesses, cafeterias, bakeries, and event organizers with nearby people and NGOs to reduce food waste by sharing surplus food.

> **Prototype Disclaimer:** SharePlate runs entirely without databases, paid APIs, API keys, or external authentication. Listings, reservations, simulated NGO alerts, read/unread state, and demo reports are persisted in your browser's `localStorage` and are **not shared** with other users. NGO directory entries and alerts are **fictional / simulated in-app only**.

---

## Features

- **Warm Community UI**: Responsive mobile, tablet, and desktop layout crafted with forest green, cream, soft sage, and amber tones, rounded cards, subtle shadows, and custom inline SVG food illustrations.
- **Find Food Marketplace**:
  - Realistic sample listings load immediately with zero setup (including one intentionally expired sample listing).
  - Food-name search and category filters (`All`, `Meals`, `Bakery`, `Produce`).
  - Optional **Use my current location** sorting (never requested automatically on page load) plus seeded Bengaluru demo pickup area fallbacks.
  - Every card shows illustration/photo, food name, category, donor, portions remaining, pickup address/area, pickup window, **food expiry date & time**, allergens, optional storage instructions, NGO match count, and actions (`Reserve`, `Report`, `Mark as collected`, `View nearby NGOs`).
  - Expired, collected, and fully reserved listings cannot be reserved.
- **Share Food Form**:
  - Captures food details, photo URL or local SVG illustration selector, pickup window, **required food expiry date & time**, allergens, optional storage instructions, and confirmed pickup coordinates.
  - Inline + server-side validation (`POST /api/listings/validate`) ensuring expiry is required, in the future, and at or after the pickup end time.
  - Live **NGO Proximity Preview** showing the top 3 nearest NGOs and a compact schematic radar as coordinates change.
- **NGO Directory & Interactive SVG Proximity Radar**:
  - 8 fictional Bengaluru NGOs with clearly labeled demo contact information.
  - Distances computed in Node.js using the **Haversine formula** and sorted nearest to farthest.
  - Interactive concentric-circle schematic radar with connecting lines, clickable/keyboard-focusable markers, NGO names, and distances — explicitly labeled **Schematic demo view — not a street map**.
- **Simulated NGO Demo Alerts & Notification Bell**:
  - Submitting a valid listing triggers `POST /api/alerts/demo` for the 3 nearest NGOs.
  - Adds simulated in-app alerts to the notification drawer, increments the unread badge, shows a success toast naming matched NGOs, and supports marking alerts as read.
- **Reservations & My Reservations**:
  - Choose portions to reserve, confirm, update remaining portions immediately, and inspect pickup window, expiry, and status.
- **Our Impact Dashboard**:
  - Live demo statistics (`Total portions shared`, `Listings collected`, `Active donors`, `NGO demo alerts created`) plus category breakdown bars.
- **Visual Demo Sign In & Reports**:
  - Display-name/role demo switcher (no passwords/auth) and demo report modal stored in `localStorage`.
  - One-click **Reset demo data** button in the footer.

---

## Technology Stack

- **Frontend:** Python **Flask** (`frontend/app.py`) serving a single self-contained HTML template (`frontend/templates/index.html`) with **Tailwind CSS via CDN** and **vanilla JavaScript**.
- **Backend:** Stateless **Node.js** HTTP handler (`backend/index.js`) with zero external npm dependencies (uses Node built-ins `http`, `url`, `node:test`, `node:assert`).
- **Deployment:** **Vercel Services** multi-service configuration (`vercel.json`) routing normal page requests to Flask and `/api/*` requests to Node.js.
- **Persistence:** Browser `localStorage` only.

---

## Folder Structure

```text
shareplate/
├── vercel.json                 # Vercel multi-service config using `services` + `rewrites`
├── README.md                   # Setup, API, privacy, deployment, and testing documentation
├── backend/
│   ├── package.json            # Node.js scripts (no external runtime dependencies needed)
│   ├── index.js                # Stateless Node.js API handler & Haversine/validation logic
│   ├── server.js               # Local development HTTP server wrapper (default port 3001)
│   └── api.test.js             # Automated Node.js test suite (`node --test`)
└── frontend/
    ├── requirements.txt        # Python dependency (Flask)
    ├── app.py                  # Flask server + local /api/* proxy to Node.js backend
    └── templates/
        └── index.html          # Complete self-contained UI (Tailwind CDN + vanilla JS + SVGs)
```

---

## Prerequisites (Installation Requirements)

1. **Python 3.10+** (with `pip`)
   - Windows: Download from https://www.python.org/downloads/ (check *"Add Python to PATH"* during installation) or run `winget install Python.Python.3.12`.
   - macOS: `brew install python`
   - Linux (Ubuntu/Debian): `sudo apt install python3 python3-pip python3-venv`
2. **Node.js 18+** (LTS recommended; includes `npm` and built-in `node --test`)
   - Windows: Download from https://nodejs.org/ or run `winget install OpenJS.NodeJS.LTS`.
   - macOS: `brew install node`
   - Linux: Install Node.js LTS via https://nodejs.org/ or `nvm`.

Verify installations:

```bash
python --version   # or python3 --version
node --version
npm --version
```

---

## Local Setup & Run Commands

During local development, run the **Node.js API** on port `3001` and the **Flask frontend** on port `5000`. Flask automatically proxies same-origin `/api/*` requests to `NODE_API_BASE_URL` (default `http://127.0.0.1:3001`), matching the production Vercel routing behavior.

### Terminal 1 — Start the Node.js Backend

```bash
cd shareplate/backend
npm start
# Or directly:
node server.js
```

You should see: `SharePlate Node.js API listening at http://127.0.0.1:3001`

### Terminal 2 — Install Flask & Start the Frontend

**Windows (PowerShell):**

```powershell
cd shareplate\frontend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

**macOS / Linux:**

```bash
cd shareplate/frontend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

Open **http://127.0.0.1:5000** in your browser.

---

## API Endpoints

All endpoints are stateless, accept/return JSON, and are called by the frontend using same-origin `/api/*` URLs.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check returning `{ "status": "ok", "service": "shareplate-backend" }`. |
| `GET` | `/api/ngos` | Returns the fictional Bengaluru NGO directory and seeded demo pickup areas. |
| `POST` | `/api/location/match-ngos` | Validates `{ latitude, longitude }` (`-90..90`, `-180..180`), calculates Haversine distances + bearings, and returns NGOs sorted nearest to farthest. |
| `POST` | `/api/listings/validate` | Validates all required fields, category (`Meals`, `Bakery`, `Produce`), integer portion count (`1..1000`), safe photo URL, coordinates, pickup window, and food expiry (`required`, `future`, `pickupEnd <= foodExpiry`). Returns field-specific errors on HTTP `400`. |
| `POST` | `/api/alerts/demo` | Validates the listing and returns up to **3 simulated in-app alerts** for the nearest NGOs, including food name, portions, pickup window, expiry, NGO name, and distance. |

### Example `curl` Checks

```bash
curl http://127.0.0.1:3001/api/ngos

curl -X POST http://127.0.0.1:3001/api/location/match-ngos \
  -H "Content-Type: application/json" \
  -d '{"latitude": 12.9784, "longitude": 77.6408}'
```

---

## Location Permission Behavior

- SharePlate **never** requests geolocation automatically on page load.
- Clicking **Use my current location** in Find Food or Share Food invokes the browser's native `navigator.geolocation.getCurrentPosition`.
- Clear inline status messages communicate **Location detected**, **Location permission denied**, or **Location unavailable**.
- **Browsing coordinates** (Find Food) are held **in memory only** for the active page session and never saved to `localStorage`.
- **Donor coordinates** (Share Food) are **not reverse-geocoded** into invented street addresses; donors supply their own pickup label and must check *"I confirm these coordinates are the actual pickup location"* before coordinates are saved with the submitted listing.
- When location access is denied or unavailable, users can choose from seeded Bengaluru demo pickup areas (Indiranagar, Koramangala, Jayanagar, MG Road, Malleswaram, HSR Layout, Whitefield).

---

## Food Expiry Validation

The **Food expiry date and time** field:

- Uses a native `datetime-local` picker.
- Is required on both client and server (`POST /api/listings/validate` & `POST /api/alerts/demo`).
- Validates that expiry is in the future (frontend sends timezone-offset ISO timestamps so UTC servers evaluate accurately).
- Validates that pickup ends **at or before** food expiry.
- Displays clear inline errors next to the field and in the form error summary.
- Appears on food listing cards, reservation cards, and simulated NGO alerts.
- Expired listings are prominently marked `Expired` and have their **Reserve** button disabled.
- **Disclaimer:** Food expiry is donor-supplied and does **not** guarantee food safety.

---

## `localStorage` Persistence & Privacy

Stored in the current browser only:
- `shareplate_listings_v1` — Food listings (sample + user-created)
- `shareplate_reservations_v1` — Reservations & status
- `shareplate_alerts_v1` — Simulated NGO alerts & read/unread state
- `shareplate_reports_v1` — Demo listing reports
- `shareplate_demo_user_v1` — Optional visual demo sign-in display name & role

**Never stored:** Browsing users' current geolocation coordinates.

All food and allergen details are supplied by donors; recipients should contact donors directly for more information.

---

## Vercel Services Deployment

`vercel.json` uses the current Vercel **Services** multi-service configuration:

- `frontend` service (`root: "frontend/"`, `framework: "flask"`, `entrypoint: "app:app"`)
- `backend` service (`root: "backend/"`, `entrypoint: "index.js"`)
- Top-level `rewrites` send `/api/(.*)` to `backend` and all other requests `/(.*)` to `frontend`.

### Manual Vercel Account Setup Steps

1. Push the `shareplate/` repository to GitHub, GitLab, or Bitbucket.
2. Sign in to https://vercel.com and click **Add New… → Project**.
3. Import your repository (keep the Root Directory as the repository root containing `vercel.json`).
4. Ensure **Multi-Service / Vercel Services** is enabled on your Vercel account/project if prompted.
5. No environment variables, databases, or API keys are required (`NODE_API_BASE_URL` is only needed for local Flask proxying).
6. Click **Deploy**. Vercel builds the Python Flask frontend and Node.js backend independently and exposes both on one domain.
7. Optional local multi-service emulation using the Vercel CLI:
   ```bash
   npm i -g vercel
   vercel dev
   ```

---

## Testing Instructions

### Automated Backend API Tests

Run the built-in Node.js test suite (zero external dependencies):

```bash
cd shareplate/backend
npm test
# or:
node --test api.test.js
```

This verifies:
- Haversine distance calculations
- NGO distance sorting (nearest to farthest)
- Invalid coordinate validation
- Valid listing validation
- Missing / past food expiry rejection
- Pickup end after expiry rejection
- Invalid category / non-integer portions / unsafe photo URL rejection
- Creation of exactly 3 simulated NGO alerts with expiry details
- HTTP status codes (`200`, `400`, `404`, `405`) across all API routes

### Python Syntax Check

```bash
cd shareplate/frontend
python -m py_compile app.py
```

### JavaScript Syntax Check

```bash
cd shareplate/backend
node --check index.js
node --check server.js
node --check api.test.js
```

### Manual End-to-End Browser Verification Checklist

1. Load `http://127.0.0.1:5000` and confirm sample listings render immediately with no console errors.
2. Verify header links, visual demo Sign In, and Notification bell unread badge.
3. Confirm geolocation is **not** requested automatically on page load.
4. Search food names and switch `All`, `Meals`, `Bakery`, `Produce` filters.
5. Click **Use my current location** in Find Food (test allow, deny, and demo area fallback).
6. Confirm the expired sample listing is labeled `Expired` with **Reserve** disabled.
7. Submit the Share Food form with missing expiry, past expiry, and pickup end > expiry to verify inline errors.
8. Fill a valid listing, select a demo area, check the coordinate confirmation box, and submit — verify toast names 3 nearest NGOs, unread badge increments by 3, alert drawer shows expiry + details, and **Mark as read** decrements the badge.
9. Reserve portions on an available listing, confirm remaining portions update immediately, inspect **My Reservations**, and mark a listing as collected.
10. Verify **Our Impact** demo stats update live after posting, reserving, and collecting.
11. Click **View nearby NGOs** on a card and test clicking/focusing NGO nodes on the interactive SVG schematic radar.
12. Resize viewport to mobile (`375px`), tablet (`768px`), and desktop (`1280px`) to confirm responsive layout and mobile menu.
