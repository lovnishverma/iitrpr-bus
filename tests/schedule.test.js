// Run with:  node --test tests/        (Node 18+, no dependencies)
// Optional:  APP_HTML=path/to/file.html node --test tests/
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// ---- Load the engine straight out of index.html (no build step needed) ----
const file = process.env.APP_HTML || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8");
const m = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(m, "No inline <script> found in " + file);

const el = () => ({
  value: "", innerHTML: "", textContent: "", min: "", checked: false,
  classList: { toggle() {} }, setAttribute() {}, addEventListener() {}, dataset: {},
});
const els = {};
const sandbox = {
  document: { getElementById: (id) => (els[id] = els[id] || Object.assign(el(), id === "fd" ? { value: "mt" } : {})) },
  setInterval: () => 0,
  localStorage: { getItem: () => null, setItem() {} },
  print() {}, Intl, Date, JSON, Object, Math, String, Number, Array,
};
vm.createContext(sandbox);
const E = vm.runInContext(
  m[1] + "\n;({D,S,K,find,plan,dayType,pairs,f12,dur,addD,wdOf,routes})",
  sandbox
);
const { D, S, find, plan, dayType, pairs, f12, addD, wdOf, routes } = E;
const t = (h, mi) => h * 60 + mi;

// Reference dates (2026-12-02 is a Wednesday)
const MON = "2026-11-30", TUE = "2026-12-01", WED = "2026-12-02";
const FRI = "2026-12-04", SAT = "2026-12-05", SUN = "2026-12-06";

test("weekday detection and schedule type", () => {
  assert.equal(wdOf(MON), 1);
  assert.equal(wdOf(WED), 3);
  assert.equal(wdOf(FRI), 5);
  assert.equal(wdOf(SAT), 6);
  assert.equal(wdOf(SUN), 0);
  assert.equal(dayType(1, false), "mt");
  assert.equal(dayType(4, false), "mt");
  assert.equal(dayType(5, false), "f");
  assert.equal(dayType(6, false), "sh");
  assert.equal(dayType(0, false), "su");
  assert.equal(dayType(3, true), "sh"); // holiday on a weekday
});

test("date arithmetic across month/year boundaries", () => {
  assert.equal(addD("2026-12-31", 1), "2027-01-01");
  assert.equal(addD("2026-11-30", 1), "2026-12-01");
  assert.equal(addD("2026-12-01", -1), "2026-11-30");
});

test("12-hour time formatting", () => {
  assert.equal(f12(0), "12:00 AM");
  assert.equal(f12(t(5, 5)), "5:05 AM");
  assert.equal(f12(t(12, 0)), "12:00 PM");
  assert.equal(f12(t(22, 15)), "10:15 PM");
});

test("route counts match the official PDF", () => {
  assert.equal(D.mt.length, 7);
  assert.equal(D.f.length, 9);
  assert.equal(D.sh.length, 7);
  assert.equal(D.su.length, 6);
});

test("data integrity: every route in every schedule", () => {
  for (const dt of ["mt", "f", "sh", "su"]) {
    const nums = new Set();
    for (const r of D[dt]) {
      const id = `${dt} route ${r.n}`;
      assert.ok(!nums.has(r.n), `${id}: duplicate route number`);
      nums.add(r.n);
      assert.ok(r.st.length >= 4, `${id}: too few stops`);
      assert.equal(r.st[0].s, "c", `${id}: must start at campus`);
      assert.equal(r.st[0].k, "P", `${id}: campus departure must be P`);
      const last = r.st[r.st.length - 1];
      assert.equal(last.s, "c", `${id}: must end at campus`);
      assert.equal(last.k, "D", `${id}: campus arrival must be D`);
      for (let i = 0; i < r.st.length; i++) {
        assert.ok(S[r.st[i].s], `${id}: unknown stop ${r.st[i].s}`);
        assert.ok("PDB".includes(r.st[i].k), `${id}: bad type`);
        if (i) assert.ok(r.st[i].t >= r.st[i - 1].t, `${id}: times go backwards at stop ${i}`);
      }
    }
  }
});

test("Monday-only railway pickup is respected", () => {
  assert.ok(D.mt[0].mon);
  assert.ok(routes("mt", 1).some((r) => r.n === 1));
  for (const wd of [2, 3, 4]) assert.ok(!routes("mt", wd).some((r) => r.n === 1));
  const mon = plan("c", "rly", MON, 0, false);
  assert.equal(mon.res[0].dep, t(5, 5));
  assert.equal(mon.res[0].arr, t(5, 20));
  const tue = plan("c", "rly", TUE, 0, false);
  assert.equal(tue.res[0].dep, t(8, 15)); // no 5:05 AM bus on Tuesday
});

test("first bus and exact departure minute", () => {
  assert.equal(plan("c", "rly", TUE, 0, false).res[0].dep, t(8, 15));
  // At exactly 08:15 the bus is still listed; one minute later it is gone.
  assert.equal(plan("c", "rly", TUE, t(8, 15), false).res[0].dep, t(8, 15));
  assert.equal(plan("c", "rly", TUE, t(8, 16), false).res[0].dep, t(9, 5));
});

test("already-departed buses are removed", () => {
  const res = plan("c", "rly", TUE, t(12, 0), false).res;
  assert.ok(res.every((o) => o.dep >= t(12, 0)));
});

test("results are sorted by departure time", () => {
  const res = plan("c", "pol", TUE, 0, false).res;
  for (let i = 1; i < res.length; i++) assert.ok(res[i].dep >= res[i - 1].dep);
});

test("last bus of the day and next-day fallback", () => {
  // Friday 10:00 PM first-come-first-served service is the last bus.
  const last = plan("c", "rly", FRI, t(22, 0), false);
  assert.equal(last.k, 0);
  assert.equal(last.res[0].dep, t(22, 0));
  assert.equal(last.res[0].arr, t(22, 15));
  // One minute later: nothing left on Friday, next service is Saturday 08:30.
  const next = plan("c", "rly", FRI, t(22, 1), false);
  assert.equal(next.k, 1);
  assert.equal(next.date, SAT);
  assert.equal(next.dt, "sh");
  assert.equal(next.res[0].dep, t(8, 30));
});

test("Sunday evening falls forward to the Monday-only 5:05 AM bus", () => {
  const p = plan("c", "rly", SUN, t(18, 50), false);
  assert.equal(p.k, 1);
  assert.equal(p.date, "2026-12-07");
  assert.equal(p.dt, "mt");
  assert.equal(p.res[0].dep, t(5, 5));
});

test("special services carry notes", () => {
  assert.match(D.f[8].note, /First come, first served/);
  assert.match(D.f[7].note, /verify/i);
  assert.match(D.sh[1].note, /AM/);
  assert.match(D.mt[0].note, /Mondays only/);
});

test("holiday switch uses the Saturday/Holiday schedule", () => {
  const normal = plan("c", "nbs", WED, 0, false);
  const holiday = plan("c", "nbs", WED, 0, true);
  assert.equal(normal.dt, "mt");
  assert.equal(normal.res[0].dep, t(8, 15));
  assert.equal(holiday.dt, "sh");
  assert.equal(holiday.res[0].dep, t(8, 30));
});

test("pickup-only / drop-off-only stops are enforced", () => {
  // OGS is pick-up only on Mon–Thu, so it can never be a destination.
  assert.equal(find("mt", 2, "c", "ogs", 0).length, 0);
  // On Saturday route 6 it is a drop-off at 17:42.
  const sat = find("sh", 6, "c", "ogs", 0);
  assert.equal(sat[0].dep, t(17, 30));
  assert.equal(sat[0].arr, t(17, 42));
  // GS Resort is drop-off at 15:22 on Mon–Thu, so you cannot board there then.
  const gs = find("mt", 2, "gs", "c", 0);
  assert.ok(gs.every((o) => o.dep !== t(15, 22)));
  assert.ok(gs.some((o) => o.dep === t(19, 33)));
});

test("official example: Bela Chowk 5:18 PM bus to campus", () => {
  const o = find("mt", 2, "bela", "c", t(17, 18))[0];
  assert.equal(o.dep, t(17, 18));
  assert.equal(o.arr, t(17, 31));
  assert.equal(o.r.n, 5);
});

test("return journey: never earlier than arrival", () => {
  const out = plan("c", "bela", TUE, t(15, 0), false).res[0];
  assert.equal(out.dep, t(15, 10));
  assert.equal(out.arr, t(15, 25));
  const back = plan("bela", "c", TUE, out.arr, false);
  assert.equal(back.k, 0);
  assert.ok(back.res.every((o) => o.dep >= out.arr));
  assert.equal(back.res[0].dep, t(16, 30));
  assert.equal(back.res[0].arr, t(16, 43));
  // Time available at destination, as shown in the UI
  assert.equal(back.res[0].dep - out.arr, 65);
});

test("return journey rolls to next day when no bus is left", () => {
  const back = plan("bela", "c", TUE, t(19, 45), false);
  assert.equal(back.k, 1);
  assert.equal(back.date, WED);
});

test("invalid routes", () => {
  assert.equal(plan("c", "nowhere", TUE, 0, false), null);
  assert.equal(plan("nowhere", "c", TUE, 0, false), null);
  assert.equal(find("mt", 2, "ogs", "gs", 0).length, 0);
  for (const a of Object.keys(S)) assert.ok(!pairs[a].includes(a), `${a} paired with itself`);
});

test("every listed pair has at least one scheduled bus", () => {
  for (const a of Object.keys(pairs)) {
    for (const b of pairs[a]) {
      const ok = ["mt", "f", "sh", "su"].some((dt) => find(dt, 1, a, b, 0).length > 0);
      assert.ok(ok, `${a} -> ${b} listed but never served`);
    }
  }
});

test("exhaustive: every valid boarding/drop-off pair in every route is found", () => {
  for (const dt of ["mt", "f", "sh", "su"]) {
    for (const r of D[dt]) {
      for (let i = 0; i < r.st.length; i++) {
        if (r.st[i].k === "D") continue;
        for (let j = i + 1; j < r.st.length; j++) {
          if (r.st[j].k === "P") continue;
          const hits = find(dt, 1, r.st[i].s, r.st[j].s, 0);
          assert.ok(
            hits.some((h) => h.r === r),
            `${dt} route ${r.n}: ${S[r.st[i].s]} -> ${S[r.st[j].s]} not found`
          );
        }
      }
    }
  }
});

test("a bus is never offered with arrival before departure", () => {
  for (const dt of ["mt", "f", "sh", "su"])
    for (const a of Object.keys(S))
      for (const b of Object.keys(S))
        for (const o of find(dt, 1, a, b, 0)) assert.ok(o.arr >= o.dep);
});
