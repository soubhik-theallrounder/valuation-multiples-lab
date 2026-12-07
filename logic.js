// Valuation maths. No dependencies. Works in the browser and in node.
const SECTORS = {
  // Illustrative starting points only. Edit them in the app to match current market data.
  "IT services":      { evEbitda: 18, pe: 26, evSales: 4.0 },
  "Software / SaaS":  { evEbitda: 24, pe: 38, evSales: 7.0 },
  "FMCG":             { evEbitda: 30, pe: 45, evSales: 6.0 },
  "Pharma":           { evEbitda: 18, pe: 28, evSales: 4.5 },
  "Automobiles":      { evEbitda: 14, pe: 22, evSales: 1.8 },
  "Capital goods":    { evEbitda: 20, pe: 32, evSales: 2.5 },
  "Real estate":      { evEbitda: 16, pe: 24, evSales: 4.0 },
  "Retail":           { evEbitda: 22, pe: 40, evSales: 2.2 },
  "Energy / utilities": { evEbitda: 8, pe: 12, evSales: 1.6 },
  "Metals":           { evEbitda: 6, pe: 11, evSales: 1.1 },
};

function equityFromEV(ev, netDebt) { return ev - netDebt; }
function perShare(equity, shares) { return shares > 0 ? equity / shares : NaN; }

function dcfEV(fcf0, growth, years, wacc, terminalGrowth) {
  // Growth fades linearly from `growth` to `terminalGrowth` over the explicit period.
  if (wacc <= terminalGrowth) throw new Error("WACC must be above terminal growth");
  let f = fcf0, pv = 0;
  for (let t = 1; t <= years; t++) {
    const g = growth + (terminalGrowth - growth) * ((t - 1) / Math.max(years - 1, 1));
    f *= 1 + g;
    pv += f / Math.pow(1 + wacc, t);
  }
  const tv = (f * (1 + terminalGrowth)) / (wacc - terminalGrowth);
  return { ev: pv + tv / Math.pow(1 + wacc, years), pvExplicit: pv, pvTerminal: tv / Math.pow(1 + wacc, years) };
}

// Move a sector multiple up or down for growth above or below a reference of 12%.
function growthAdjust(multiple, growthPct, ref = 12, sensitivity = 0.012) {
  const adj = 1 + (growthPct - ref) * sensitivity;
  return multiple * Math.min(Math.max(adj, 0.6), 1.6);
}

function range(value, spread = 0.2) { return { low: value * (1 - spread), mid: value, high: value * (1 + spread) }; }

function valueCompany(inp, mult) {
  const m = {
    evEbitda: growthAdjust(mult.evEbitda, inp.growth),
    pe: growthAdjust(mult.pe, inp.growth),
    evSales: growthAdjust(mult.evSales, inp.growth),
  };
  const out = {};
  const toShare = ev => perShare(equityFromEV(ev, inp.netDebt), inp.shares);
  if (inp.ebitda > 0) out["EV / EBITDA"] = rangeShare(inp.ebitda * m.evEbitda, toShare);
  if (inp.netIncome > 0) out["P / E"] = range(perShare(inp.netIncome * m.pe, inp.shares));
  if (inp.revenue > 0) out["EV / Sales"] = rangeShare(inp.revenue * m.evSales, toShare);
  if (inp.fcf > 0) {
    const d = dcfEV(inp.fcf, inp.growth / 100, inp.years, inp.wacc / 100, inp.terminal / 100);
    out["DCF"] = rangeShare(d.ev, toShare, 0.15);
  }
  const mids = Object.values(out).map(r => r.mid).filter(Number.isFinite);
  const blended = mids.length ? mids.reduce((a, b) => a + b, 0) / mids.length : NaN;
  return { methods: out, blended, adjusted: m };
}
function rangeShare(ev, toShare, spread = 0.2) {
  return { low: toShare(ev * (1 - spread)), mid: toShare(ev), high: toShare(ev * (1 + spread)) };
}

function impliedMultiples(inp, price) {
  const mcap = price * inp.shares, ev = mcap + inp.netDebt;
  return {
    marketCap: mcap, ev,
    evEbitda: inp.ebitda > 0 ? ev / inp.ebitda : NaN,
    pe: inp.netIncome > 0 ? mcap / inp.netIncome : NaN,
    evSales: inp.revenue > 0 ? ev / inp.revenue : NaN,
  };
}

if (typeof module !== "undefined") module.exports = { SECTORS, equityFromEV, perShare, dcfEV, growthAdjust, range, valueCompany, impliedMultiples };
