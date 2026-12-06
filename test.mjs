// node test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const Sim = createRequire(import.meta.url)('./sim.js');

const base = {
  tickets: 100, price: 30, vat0: 0.24, vat1: 0.09, pass: 0, elasticity: -1,
  capacity: 0, fee: 0, unitCost: 0, fixedCost: 0, cit: 0.22, distribute: 0, spillover: 0,
};
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);

// Same shelf price: VAT per ticket falls from 30*.24/1.24 to 30*.09/1.09.
let r = Sim.run(base);
near(r.p1, 30);
near(r.n1, 100);
near(r.needVat, 100 * (0.24 / 1.24) / (0.09 / 1.09));     // ≈ 234.4
near(r.needTotal, r.needVat, 1e-4);

// Full pass-through: organizer's net price unchanged, buyer price drops.
r = Sim.run({ ...base, pass: 1 });
near(r.p1, 30 * 1.09 / 1.24);
near(Sim.netOf(r.p1, 0.09), Sim.netOf(30, 0.24));
near(r.n1, 100 * 1.24 / 1.09);                            // elasticity -1
near(r.needVat, 100 * 30 * (0.24 / 1.24) / (r.p1 * 0.09 / 1.09));

// No rate change: nothing moves.
r = Sim.run({ ...base, vat1: 0.24, pass: 1 });
near(r.p1, 30); near(r.n1, 100); near(r.needVat, 100);

// Capacity caps demand.
r = Sim.run({ ...base, pass: 1, elasticity: -3, capacity: 120 });
near(r.n1, 120);

// Organizer break-even.
r = Sim.run({ ...base, fixedCost: 1000, unitCost: 2, fee: 0.05 });
near(r.beBefore, 1000 / (30 / 1.24 - 1.5 - 2));

// Profit tax counts toward the state's take.
r = Sim.run({ ...base, distribute: 1 });
near(r.before.cit, 0.22 * 100 * 30 / 1.24);
assert.ok(r.needTotal < r.needVat);

// With very elastic demand a cut pays for itself somewhere below 24 %.
const v = Sim.selfFinancingRate({ ...base, pass: 1, elasticity: -6 });
assert.ok(v < 0.24, `rate ${v}`);

console.log('all tests pass');
