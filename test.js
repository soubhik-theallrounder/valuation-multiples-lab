const assert = require("assert");
const L = require("./logic.js");
const close = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} vs ${b}`);

// equity bridge
close(L.equityFromEV(1000, 200), 800);
close(L.perShare(800, 10), 80);

// DCF: flat 0% growth perpetuity equals fcf / wacc
const flat = L.dcfEV(100, 0, 5, 0.10, 0);
close(flat.ev, 1000, 1e-6);
// higher growth, higher value
assert(L.dcfEV(100, 0.15, 5, 0.12, 0.04).ev > L.dcfEV(100, 0.05, 5, 0.12, 0.04).ev);
// higher wacc, lower value
assert(L.dcfEV(100, 0.1, 5, 0.14, 0.04).ev < L.dcfEV(100, 0.1, 5, 0.10, 0.04).ev);
assert.throws(() => L.dcfEV(100, 0.1, 5, 0.04, 0.05));

// growth adjustment is capped
close(L.growthAdjust(20, 12), 20);
assert(L.growthAdjust(20, 100) <= 20 * 1.6 + 1e-9);
assert(L.growthAdjust(20, -50) >= 20 * 0.6 - 1e-9);

// full valuation
const inp = { revenue: 1000, ebitda: 250, netIncome: 150, fcf: 120, netDebt: 100, shares: 10, growth: 12, wacc: 12, terminal: 4, years: 5 };
const v = L.valueCompany(inp, { evEbitda: 16, pe: 25, evSales: 3 });
close(v.methods["EV / EBITDA"].mid, (250 * 16 - 100) / 10);
close(v.methods["P / E"].mid, 150 * 25 / 10);
assert(v.methods["EV / EBITDA"].low < v.methods["EV / EBITDA"].high);
assert(Number.isFinite(v.blended));

// loss-making company drops the earnings based methods
const loss = L.valueCompany({ ...inp, ebitda: -5, netIncome: -10, fcf: -3 }, { evEbitda: 16, pe: 25, evSales: 3 });
assert.deepStrictEqual(Object.keys(loss.methods), ["EV / Sales"]);

// implied multiples
const im = L.impliedMultiples(inp, 100);
close(im.marketCap, 1000); close(im.ev, 1100); close(im.evEbitda, 4.4); close(im.pe, 1000 / 150);
// timeline
const tl = L.buildTimeline(inp, { evEbitda: 16, pe: 25, evSales: 3 }, { pastYears: 3, pastGrowth: 10, horizon: 5, startYear: 2026 });
assert.strictEqual(tl.rows.length, 3 + 1 + 5);
assert.strictEqual(tl.rows[0].label, "FY2023"); assert.strictEqual(tl.rows[3].type, "actual");
const f1r = tl.rows.find(r => r.label === "FY2027");
close(f1r.netDebt, 100 - f1r.fcf, 1e-6);
const adjEv = L.growthAdjust(16, 12);
close(f1r.exitPrice, (f1r.ebitda * adjEv - f1r.netDebt) / 10, 1e-6);
close(tl.fairValueToday, tl.rows[tl.rows.length - 1].exitPrice / Math.pow(1.12, 5), 1e-6);
assert(tl.rows[0].revenue < inp.revenue);
console.log("all valuation tests passed");
