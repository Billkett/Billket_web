# Billket web

The Billket website and web app, live at:

- **https://www.billket.com**: home page, pricing, docs (`/docs`) and legal pages
- **https://app.billket.com**: the web app (sign-in, dashboard, billing, reports)

Both come from this one React + Vite build. It talks to the API at `https://api.billket.com`. The API and the Android app live in the main Billket repository.

## Develop

```bash
npm ci
echo "VITE_API_BASE_URL=http://localhost:4000" > .env.local   # optional: use a local API
npm run dev
```

Checks (the same ones CI runs):

```bash
npm run docs:check && npm run typecheck && npm run lint && npm test && npm run build
```

## CI/CD

`.github/workflows/ci-cd.yml`:

- **Every pull request and push:** docs check, type check, lint, tests, production build, and a check that the build points only at `https://api.billket.com`.
- **Push to `main`:** the same, then the site is uploaded to AWS Amplify (app `billket-web`, region ap-south-1). The job waits until it is live and checks www, app and docs.

AWS access uses GitHub's OIDC sign-in to the IAM role in the `AWS_DEPLOY_ROLE_ARN` secret (`billket-web-github-deploy`). That role can only deploy this site, and only from `main`, so no AWS keys are stored in GitHub.

To deploy by hand (AWS CLI logged in): `npm run build`, then `bash scripts/check-build.sh && bash scripts/deploy-amplify.sh`.

**Rollback:** Amplify console > billket-web > main > Deployments > choose an earlier deployment > Redeploy.

## Money maths lives on the server

The web does no bill or report maths of its own. GST, discounts, rounding, totals, balances, statements,
reports, GST returns, Home figures and Tally exports are all worked out by the API server
(`backend/src/reportlib` in the main Billket repo) and the web shows what it returns:

- **Forms** (new bill, estimates/orders/notes, purchases, payment split) send what is typed to
  `POST /api/v1/calc` a moment after typing stops, and once more on save. The saved record carries exactly
  the server's figures. See `src/lib/calc.ts`.
- **Lists** come ready-made: `/api/v1/lists/purchases`, `payments`, `documents`, `invoice-balances`,
  `parties`, `party-statement`, `invoices`.
- **Reports** come from `/api/v1/reports/:id` and Home from `/api/v1/reports/dashboard`.

To change how something is calculated, change it on the server only. The web picks it up with no change here.

What the web still keeps: labels and state names (`src/lib/billing.ts`), reading typed rupees into paise,
report date ranges and CSV export (`src/lib/reports.ts`), and the cash/bank balances on the Bank page
(worked out by the server: `backend/src/reportlib/banking.ts`, `GET /api/v1/reports/cashbank`).

## Hosting notes

- `billket.com` (no www) is redirected to www by nginx on the API server, because Hostinger DNS can't point a bare domain at Amplify.
- Unknown paths return a real 404. App paths opened on www move to app.billket.com (`src/lib/sites.ts`).
