#!/usr/bin/env bash
# Uploads an already-built dist/ to AWS Amplify Hosting and waits until it is live.
# Used by the CI/CD workflow; also works by hand after `npm run build` with the AWS CLI logged in.
# Rollback: Amplify console > billket-web > main > Deployments > pick an older one > Redeploy.
set -euo pipefail
APP_ID="${AMPLIFY_APP_ID:-d3h518n9awvyey}"
BRANCH="${AMPLIFY_BRANCH:-main}"
REGION="${AWS_REGION:-ap-south-1}"
cd "$(dirname "$0")/.."
[ -f dist/index.html ] || { echo "No dist/ build found" >&2; exit 1; }

ZIP="$(mktemp -d)/site.zip"
# Amplify ignores Netlify-style _redirects; its rewrite rules live in the Amplify app.
node scripts/zip-dist.mjs "$ZIP"

DEPLOYMENT=$(aws amplify create-deployment --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" --output json)
JOB=$(node -e 'console.log(JSON.parse(process.argv[1]).jobId)' "$DEPLOYMENT")
URL=$(node -e 'console.log(JSON.parse(process.argv[1]).zipUploadUrl)' "$DEPLOYMENT")
curl -fsS -T "$ZIP" -H "Content-Type: application/zip" "$URL"
aws amplify start-deployment --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB" > /dev/null

for _ in $(seq 1 90); do
  STATUS=$(aws amplify get-job --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB" --query job.summary.status --output text)
  case "$STATUS" in
    SUCCEED) echo "Live. Amplify deployment job $JOB"; exit 0 ;;
    FAILED|CANCELLED) echo "DEPLOY FAILED: job $JOB is $STATUS" >&2; exit 1 ;;
  esac
  sleep 5
done
echo "Still deploying after 7 minutes; check job $JOB in the Amplify console." >&2; exit 1
