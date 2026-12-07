# valuation-multiples-lab

A small web app that values a company from its financials. Put in revenue, EBITDA, net income, free cash flow, net debt and shares, pick a sector, and it shows what each method says per share: EV/EBITDA, P/E, EV/Sales and a DCF. If you enter the current share price, it also shows what multiples the market is paying.

**Live app:** https://soubhik-theallrounder.github.io/valuation-multiples-lab/

## How it works

- Each sector has a starting set of multiples. They are rough illustrations, so change them to current peer numbers.
- The multiples are nudged up or down for growth above or below 12 percent, with a cap so a high growth number cannot run away.
- The DCF fades growth to a terminal rate over the forecast years and discounts at your WACC.
- Every method gives a low, mid and high value (±20 percent for multiples, ±15 percent for DCF), and the blended number is the average of the midpoints.
- Loss-making companies drop the earnings based methods and fall back to EV/Sales.

## Run it
Open `index.html` in a browser. The maths is in `logic.js`, and `node test.js` runs the tests.

This is a learning and screening tool, not investment advice.

MIT licensed.


## Detail mode
Instrument, ticker, exchange, currency, valuation date, risk rating and analyst notes. A yearly timeline shows estimated past years, the current year and forecast years, with exit prices, present values, and a 12-month target, value at horizon and fair value today.
