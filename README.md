# Ticket VAT simulator (Estonia)

A static web page that shows what lowering VAT on event tickets from 24 % (today) to, say, 9 % does to:

- the ticket price the buyer pays
- the organizer's take per ticket, profit and break-even ticket count
- the state's tax take (ticket VAT, optionally profit tax and taxes from extra visitors)
- how many tickets must sell at the new rate for the state to collect the same amount
  (100 tickets at 24 % ≈ 235 tickets at 9 % if the price stays the same)

## Run

No build step. Serve the folder and open `index.html`:

```
python3 -m http.server 8000
```

GitHub Pages works as is.

## Files

- `sim.js`: the model, pure functions, used by the page and the tests
- `index.html`: the page
- `data/events.json`: sample events (not real piletilevi.ee data)
- `test.mjs`: `node test.mjs`

## Event data

`data/events.json` holds sample rows with typical Estonian event sizes and prices. Replace them with
real events, or paste semicolon-separated lines on the page under "Load your own events":

```
name;venue;city;date;price;capacity;fill
Arena pop tour;Indoor arena;Tallinn;2027-03-20;65;7000;0.9
```

`price` is the ticket price incl. VAT in euros, `fill` is the share of capacity sold (0–1).
piletilevi.ee shows prices but not sales, so `fill` is an estimate.

## Model

- VAT inside a gross price: `p × v / (1 + v)`
- New price: `p × (1 + pass × ((1 + v1) / (1 + v0) − 1))`, pass = share of the cut passed to buyers
- New sales: `n × (p1 / p0)^elasticity`, capped at venue capacity
- Profit: `n × (p / (1 + v) − fee × p − cost per visitor) − fixed costs` (costs excl. VAT; input VAT is deductible at any rate)
- Profit tax: 22 % of the distributed share of profit
