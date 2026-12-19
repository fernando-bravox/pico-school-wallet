# Pico · School wallet

**Next.js · React · Node.js · PostgreSQL**

Post a $10 lunch expense and verify the balance drops from $493.50 to $483.50. Try spending more than the remaining balance.

[Open live demo ↗](https://fernando-bravox.github.io/fernando-bravox/pico.html) · [All seven projects](https://fernando-bravox.github.io/fernando-bravox/)

![Pico application](preview.jpg)

## Try it

Refund individual purchases once, add funds and export the ledger. The interface starts in English. Choose ES for Spanish or EN to switch back. The browser remembers your selection.

Download [index.html](https://github.com/fernando-bravox/pico-school-wallet/raw/refs/heads/main/index.html) and open it locally in a desktop browser. The standalone demo saves changes in browser storage and uses fictional data. The API edition runs separately.

## Server edition

Use Node.js 24. Run the following from this repository.

```sh
npm ci
npm test
npm run build
npm start -- -H 127.0.0.1
```

Open http://127.0.0.1:3000. Run `npm run offline` to regenerate the standalone file. The default server uses embedded PostgreSQL via PGlite in memory. Set DATABASE_URL to a dedicated PostgreSQL instance for persistence.

POST JSON to /api/demo using `{"school":"oak"}` to load a workspace. Reuse the visitor cookie and add an action with the current version to submit an update. See [examples](tests/domain.mjs) and [database transactions](app/store.js). Concurrent updates are serialized by workspace. Anonymous demo cookies are unsuitable for production authorization.
