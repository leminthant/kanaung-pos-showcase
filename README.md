# KANAUNG POS · ကနောင်

**Retail checkout, stock control and reconciliation in Myanmar and English**

A cashier presses **Pay** and the connection drops before a receipt appears. Did the sale post? In a local recovery test, the cashier reloaded the app and retried the pending sale. The result was one receipt and one stock deduction.

[Desktop checkout](images/desktop.png) · [Mobile checkout](images/mobile.png) · [Runnable example](example.mjs)

![Desktop checkout with synthetic products, two selling units and a basket discount](images/desktop.png)

*Local review build with a fictional shop, operator and transactions.*

## One sale across several records

The checkout can find an item by barcode, sell individual pieces or packs, hold a basket and record payment. A completed sale affects inventory and the register. A supervised return records the reversal while retaining the original receipt. Closing the shift compares counted cash with the expected balance.

```mermaid
flowchart LR
  UI[Checkout and back office] --> API[Application service]
  UI --> Queue[Pending transactions]
  Queue --> API
  API --> DB[(PostgreSQL)]
  DB --> Reports[Stock and shift reports]
```

The diagram shows responsibilities at a high level. Businesses contain branches. Products have selling units, purchases link suppliers to incoming stock, and receipts connect sales to payments and returns. Stock movements and till events provide separate evidence for reconciliation.

## Design choices and evidence

| Problem | Implemented approach | Local evidence |
| --- | --- | --- |
| A response is lost | Retry the original operation and reconcile the result. | Browser reload and replay produced one receipt and one stock deduction. |
| Two cashiers want the last unit | Validate availability at posting time. | Concurrent sale and refund scenarios ran against PostgreSQL. |
| A cashier changes branches | Check business, branch and role on the service. | Tests exercised denied operations and cross-branch access. |
| A purchase changes unit cost | Keep historical transaction values and use exact MMK calculations. | Purchasing, unit conversion, returns and register checks ran on synthetic records. |
| An operator uses a small screen | Provide bilingual controls, themes and a compact payment action. | Chrome tests covered multiple widths and both languages. |

<img src="images/mobile.png" width="290" alt="Myanmar checkout in dark mode with a navy header and fixed payment action">

The mobile checkout keeps the payment action in reach below the product grid. Both images come from the Phase 8 synthetic review. The desktop view uses English and the mobile view uses Myanmar in dark mode.

## Scope and limits

- **Implemented locally** · Inventory, supplier purchasing, barcode lookup, sales, refunds, shift reconciliation, role checks, audit events and a progressive web app shell.
- **Offline behavior** · The shell can load from cache. Eligible provisional sales can be queued for recovery. Final posting still requires the service. A branch-host experiment remains a test prototype.
- **Platforms** · The web client and Windows Electron shell have local evidence. Android has a debug build. Physical Android use, iOS operation and installer qualification remain open.
- **Integrations** · The bilingual assistant uses deterministic answers locally. Social identity, speech and notification providers have simulated paths. Live provider operation is unverified.

**Stack** · TypeScript, React 19, Vite, Express 5, PostgreSQL, Prisma 7, Zod, service workers, Electron, Node.js tests and Playwright.

**Verification** · A clean installation of the private review snapshot passed the production build, type check, lint and all 19 tests. The integrated suite ran against an isolated PostgreSQL cluster. It checked tenant isolation, register reconciliation, concurrent refunds, recovery after a lost acknowledgement and encrypted backup restoration. A 10,002-product fixture exercised paged retrieval, barcode lookup and sales. The results describe local synthetic workloads.

Next priorities are physical scanner and printer testing, installer recovery and longer interruption tests. The project is under local review.

## Reproduce a duplicate delivery

[Delivery journal exercise](example.mjs) rebuilds stock and purchase totals from fictional deliveries. Two six-unit packs costing 1,150 each and three single items costing 250 each should yield **15 units and a total of 3,050**. Retry the second delivery and both totals must stay unchanged. Change its price under the same identifier and the exercise rejects the conflict.

Save the example as `example.mjs` or open the repository root. With Node.js 24, run the following command. No installation or database is required.

```sh
node --test example.mjs
```

Expect **9 passing tests**. The example uses integer arithmetic and an in-memory event list. A durable system would also need persistent uniqueness checks and atomic updates under concurrency. The example is independent of the private source, schema and posting rules.
