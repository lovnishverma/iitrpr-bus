# iitrpr-bus 🚌

**Next-bus and return-journey planner for the IIT Ropar institute bus schedule.**

Pick where you are and where you want to go. The app shows the next bus, when you arrive, and when you can get back.

> **Disclaimer:** This is an independent project, not an official IIT Ropar product. Timings come from the institute's published bus schedule PDF (effective **27-07-2026**). Always confirm on the [official Institute Bus Facility page](https://www.iitrpr.ac.in/institute-bus-facility). Results are **scheduled timings, not live GPS tracking**, and seats are not guaranteed. Please carry your Institute Identity Card.

## Features

- Live clock in **IST (Asia/Kolkata)**, with automatic date, weekday and schedule type (Mon–Thu, Friday, Saturday/Holiday, Sunday)
- **Next three buses** from your boarding point, with a live countdown, arrival time and journey duration
- **Return journey planner**: next three return buses, time available at the destination, and total round-trip time
- Stop-by-stop timeline for each bus
- Only valid stop pairs are offered. Pickup-only, drop-off-only and combined stops are respected.
- Handles the **Monday-only** railway station pickup and the **Friday 10 PM first-come-first-served** service
- Falls back to the next operating day when no bus is left today, and warns that you may need other transport
- Manual **institute holiday** switch (uses the Saturday/Holiday schedule)
- **Full Bus Schedule** page with filters for day, route, boarding point and destination, and a print-friendly layout
- One-click Campus → City and City → Campus, swap, reset, and saved routes (stored in your browser only)
- Responsive, keyboard-accessible, light and dark mode. No login, no tracking, no personal data collected.

## Quick start

It is a single static file with no build step.

```bash
git clone https://github.com/lovnishverma/iitrpr-bus.git
cd iitrpr-bus
# open index.html in your browser
```

(If the file is still named `iit-ropar-bus-planner.html`, rename it to `index.html`.)

## Deploy on GitHub Pages

1. Push `index.html` to the `main` branch.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. Your site will be live at `https://lovnishverma.github.io/iitrpr-bus/`.

Any static host (Netlify, Vercel, Cloudflare Pages) also works. Just serve the file.

## How the planner works

1. Read the current date and time in IST and pick the day's schedule.
2. Keep routes that run that day (the 5:05 AM railway pickup runs on Mondays only).
3. For each route, find your boarding stop (pickup allowed) followed later by your destination stop (drop-off allowed).
4. Remove departures that have already left, then sort by departure time.
5. For the return trip, run the same search in reverse, starting from your arrival time.
6. If nothing is left today, search up to the next 7 days.

## Updating the timetable

All timings live in one data block at the top of the `<script>`, not in the display code.

Each route is written as a list of `stop time type` entries:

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

Times use 24-hour format. The Sunday schedule reuses Saturday/Holiday routes 2–7, which are identical in the PDF.

## Known data issues (please verify)

These come from ambiguities in the source PDF. The app marks them in orange on the affected routes.

- **Saturday/Holiday Route 2 and Sunday Route 1:** 10:48, 10:50 and 10:58 are printed as "PM". They are read as AM.
- **Friday Route 8:** the PDF has 7 times for 6 stop labels. The 7:45 PM stop is assumed to be the Surjit Hospital pickup.
- **Mon–Thu Route 7:** the pickup is listed as "GS Resort", not "Opposite GS Resort". It is kept as written.

If you have a corrected official timetable, please open an issue or pull request.

## Roadmap

- [ ] Automated tests (Vitest, Playwright) for every day type, first and last bus, return trips, next-day fallback and holidays
- [ ] Data validator (times increase along each route, authorized stops only)
- [ ] Rebuild with Next.js, TypeScript and Tailwind, with the scheduling engine as a separate module
- [ ] Editable holiday calendar and notice banner
- [ ] Walking-time buffer and train-arrival input for the Monday railway pickup
- [ ] Installable PWA with offline support
- [ ] Hindi and Punjabi interface
- [ ] Official logo and branding, if permitted

## Contributing

Issues and pull requests are welcome, especially for timetable corrections. Please attach or link the official source with any data change.

## License

Add a license of your choice (for example MIT) in a `LICENSE` file. The timetable data belongs to IIT Ropar.
