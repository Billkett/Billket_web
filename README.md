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

## Shared calculation code

`shared/reportlib/` holds the report, dashboard, ledger and GST maths. The API server uses the same code (`backend/src/reportlib` in the main Billket repo), so the web shows exactly the figures the server and the phone app work out. **When you change a file here, make the same change on the server, and the other way round.** Otherwise the web and the app will show different numbers.

## Hosting notes

- `billket.com` (no www) is redirected to www by nginx on the API server, because Hostinger DNS can't point a bare domain at Amplify.
- Unknown paths return a real 404. App paths opened on www move to app.billket.com (`src/lib/sites.ts`).
