// Ticket VAT model. Pure functions, no DOM: used by index.html and test.mjs.
// Prices are gross (VAT included), as a buyer sees them. Costs are net of VAT:
// input VAT on costs is deductible at any ticket rate, so it never changes.
(function (root) {
  const vatIn = (p, v) => p * v / (1 + v);          // VAT inside a gross price
  const netOf = (p, v) => p / (1 + v);              // what the organizer keeps before costs

  // Ticket price after a rate change. pass = share of the change passed to buyers (0..1).
  // pass 0: same shelf price, organizer keeps the difference.
  // pass 1: organizer keeps the same net price, buyer pays less.
  function newPrice(s, v1) {
    return s.price * (1 + s.pass * ((1 + v1) / (1 + s.vat0) - 1));
  }

  // Tickets sold at a given price: constant price elasticity, capped by capacity.
  function demand(s, p) {
    let n = s.tickets * Math.pow(p / s.price, s.elasticity);
    if (s.capacity > 0) n = Math.min(n, Math.max(s.capacity, s.tickets));
    return n;
  }

  function profit(s, n, p, v) {
    return n * (netOf(p, v) - s.fee * p - s.unitCost) - s.fixedCost;
  }

  // Everything the state collects from this event under the model.
  function taxes(s, n, p, v) {
    const vat = n * vatIn(p, v);
    const pr = profit(s, n, p, v);
    const cit = s.distribute * s.cit * Math.max(0, pr);
    const spill = s.spillover * Math.max(0, n - s.tickets);
    return { vat, cit, spill, total: vat + cit + spill, profit: pr };
  }

  // Smallest ticket count where f(n) >= target. f is non-decreasing in n.
  function solve(f, target, hi) {
    if (f(hi) < target) return Infinity;
    let lo = 0;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (f(mid) >= target) hi = mid; else lo = mid;
    }
    return hi;
  }

  function run(s, v1) {
    if (v1 === undefined) v1 = s.vat1;
    const p0 = s.price, n0 = s.tickets;
    const p1 = newPrice(s, v1);
    const n1 = demand(s, p1);
    const before = taxes(s, n0, p0, s.vat0);
    const after = taxes(s, n1, p1, v1);
    const cap = n0 * 1000 + 1e6;
    const margin = (p, v) => netOf(p, v) - s.fee * p - s.unitCost;
    return {
      v1, p0, p1, n0, n1, before, after,
      // tickets at the new price for VAT alone to match today
      needVat: before.vat / vatIn(p1, v1) || 0,
      // tickets at the new price for all modelled taxes to match today
      needTotal: solve(n => taxes(s, n, p1, v1).total, before.total, cap),
      // organizer's own break-even (profit = 0)
      beBefore: margin(p0, s.vat0) > 0 ? s.fixedCost / margin(p0, s.vat0) : Infinity,
      beAfter: margin(p1, v1) > 0 ? s.fixedCost / margin(p1, v1) : Infinity,
    };
  }

  // Lowest rate (in 0.5 pp steps, 0..vat0) at which expected sales keep total tax whole.
  function selfFinancingRate(s) {
    for (let r = 0; r <= s.vat0 * 1000 + 1e-9; r += 5) {
      const v = r / 1000, x = run(s, v);
      if (x.after.total >= x.before.total - 1e-6) return v;
    }
    return s.vat0;
  }

  const api = { vatIn, netOf, newPrice, demand, profit, taxes, run, selfFinancingRate };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Sim = api;
})(this);
