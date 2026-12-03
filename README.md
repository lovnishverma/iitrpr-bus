# IIT Ropar Bus (`iitrpr-bus`) 🚌

**Mobile-first, offline-ready bus schedule and return-journey planner for IIT Ropar.**

> **Live App:** https://www.lovnishverma.in/iitrpr-bus/

Pick where you are and where you want to go. The app immediately shows the next three buses, live countdowns, arrival times, stop-by-stop timelines, and when you can catch a bus back.

> **Disclaimer:** This is an independent project, not an official IIT Ropar product. Timings come from the institute's published bus schedule PDF (effective **27-07-2026**). Always confirm on the [official Institute Bus Facility page](https://www.iitrpr.ac.in/institute-bus-facility). Results are **scheduled timings, not live GPS tracking**, and seats are not guaranteed. Please carry your Institute Identity Card.

---

## Features

- **Mobile-App Experience:** Sticky compact header, connected From/To route picker with one-tap swap, horizontal quick-route chips, toast feedback, and a frosted bottom navigation bar (**Plan**, **Timetable**, **Stops & Info**).
- **Offline PWA Support:** Installable on Android, iOS, and desktop (`manifest.webmanifest` + `sw.js` service worker + app icons). Works offline once loaded and displays an automatic **Offline** status indicator when disconnected.
- **Live IST Clock & Schedule Detection:** Tracks current time in **IST (`Asia/Kolkata`)** and automatically selects the active schedule (**Mon–Thu**, **Friday**, **Saturday & Institute Holidays**, or **Sunday**).
- **Next 3 Onward & Return Buses:** Shows live countdowns, journey duration, time available at destination, total round-trip time, and tap-to-expand stop timelines for every onward and return option.
- **Smart Stop Validation:** Only serves valid boarding/drop-off pairs and enforces pick-up-only (`P`), drop-off-only (`D`), and combined (`B`) stops.
- **Special Services & Fallbacks:** Handles the **Monday-only 5:05 AM** railway station pickup, the **Friday 10:00 PM** first-come-first-served service, manual **Holiday** schedule override, and next-day fallback up to 7 days ahead.
- **Full Bus Timetable:** Segmented day selector pills (`Mon–Thu`, `Friday`, `Sat / Hol`, `Sunday`), route/boarding/destination filters, live status badges (`Completed`, `Next up`, `Scheduled`), and a print-friendly layout.
- **Authorized Stops Directory:** Browse all 9 authorized stops in **Stops & Info** and tap **From** or **To** to jump directly into a trip search.
- **Light & Dark Mode + Local Privacy:** Manual theme toggle with system-preference detection, plus saved routes stored strictly in your browser (`localStorage`). Zero tracking or analytics.

---

## Project Structure

```text
iitrpr-bus/
├── index.html                                  # Single-file app UI, styling, and scheduling engine
├── manifest.webmanifest                        # PWA manifest (relative paths for subpath/root hosting)
├── sw.js                                       # Offline-first service worker
├── icons/                                      # App icons (192x192, 512x512, maskable 512x512)
├── Indian_Institute_of_Technology_Ropar_logo.svg
├── docs/
│   └── iitrpr-bus-schedule-2026-07-27.pdf      # Source official timetable PDF
└── tests/
    └── schedule.test.js                        # Zero-dependency Node unit & data-integrity tests
```

---

## Quick Start

Zero build step required.

```bash
git clone https://github.com/lovnishverma/iitrpr-bus.git
cd iitrpr-bus
```

- **Quick preview:** Open `index.html` directly in your browser.
- **Full PWA / offline testing:** Serve over HTTP (service workers require `http://localhost` or HTTPS):

```bash
python -m http.server 8080
# open http://localhost:8080
```

---

## Running Tests

Requires **Node.js 18+** (no external dependencies):

```bash
node --test tests/schedule.test.js
```

The test suite (`21` tests) extracts the scheduling engine directly from `index.html` and verifies weekday/holiday routing, Monday-only pickup rules, pickup/drop-off enforcement, return journeys, next-day rollovers, and timetable data integrity (increasing timestamps and valid stop codes).

---

## Deploy on GitHub Pages

1. Push the repository (`index.html`, `manifest.webmanifest`, `sw.js`, `icons/`, and `Indian_Institute_of_Technology_Ropar_logo.svg`) to the `main` branch.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
4. Your app will be live at `https://<username>.github.io/iitrpr-bus/`.

Any static host (Netlify, Vercel, Cloudflare Pages) works out of the box—relative paths in `manifest.webmanifest` and `sw.js` support both root domains and subpaths.

---

## How the Planner Works

1. Read the current date and time in IST (`Asia/Kolkata`) and select the day's schedule (or Saturday/Holiday if **Holiday** is toggled on).
2. Filter out Monday-only routes (`mon: true`) on other weekdays.
3. For each route, locate the boarding stop (where pick-up is allowed) followed later by the destination stop (where drop-off is allowed).
4. Filter out already-departed buses and sort remaining options by departure time.
5. For the selected onward bus, run the reverse search starting from its arrival time to find return options and calculate stay duration.
6. If no service remains today, scan up to the next 7 days and highlight the next operating date.

---

## Updating the Timetable

All timings live in one compact data block at the top of `<script>` in `index.html`. Each route uses `stop HH:MM type` entries:

```js
R(2, "Local Round Trip", "",
  "c 08:15 P; nbs 08:27 B; rly 08:30 B; pol 08:37 B; surjit 08:42 P; over 08:45 P; c 08:50 D")
```

| Stop code | Stop |
|---|---|
| `c` | Main Campus |
| `nbs` | New Bus Stand |
| `rly` | Old Bus Stand / Railway Station |
| `pol` | Police Lines |
| `surjit` | Surjit Hospital Light Point |
| `over` | Overbridge |
| `bela` | Bela Chowk |
| `gs` | GS Resort (Near HMT) |
| `ogs` | Opposite GS Resort (Near HMT) |

| Type | Meaning |
|---|---|
| `P` | Pick-up only |
| `D` | Drop-off only |
| `B` | Pick-up and drop-off |

Times use 24-hour format. The Sunday schedule reuses Saturday/Holiday routes 2–7, which are identical in the PDF. After any edit, run `node --test tests/schedule.test.js` and bump `CACHE_NAME` in `sw.js` so offline users receive the updated timetable.

---

## Known Data Issues (Please Verify)

These come from ambiguities in the source PDF and are highlighted in amber on the affected routes:

- **Saturday/Holiday Route 2 and Sunday Route 1:** `10:48`, `10:50`, and `10:58` are printed as "PM" in the PDF; they are treated as AM by sequence.
- **Friday Route 8:** The PDF lists 7 times for 6 stop labels; `19:45` is assumed to be the Surjit Hospital pickup.
- **Mon–Thu Route 7:** The pickup is listed as "GS Resort" rather than "Opposite GS Resort"; kept as written.

If you have a corrected official timetable, please open an issue or pull request with the source attached.

---

## Roadmap

- [x] Data integrity & scheduling unit tests (`node --test tests/schedule.test.js`)
- [x] Mobile-app UI/UX redesign with Light/Dark theme and bottom navigation
- [x] Installable PWA with offline support (`manifest.webmanifest` + `sw.js`)
- [ ] End-to-end Playwright browser test suite
- [ ] Editable institute holiday calendar and announcement banner
- [ ] Walking-time buffer and train-arrival input for the Monday railway pickup
- [ ] Hindi and Punjabi interface

---

## Contributing

Issues and pull requests are welcome, especially for timetable updates or corrections. Please attach or link the official IIT Ropar notice/PDF with any schedule change.

## License

`MIT LICENSE` — see [LICENSE](LICENSE). Timetable data belongs to IIT Ropar.
