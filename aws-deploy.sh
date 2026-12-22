#!/usr/bin/env bash

set -euo pipefail
set -a
source .env.aws
set +a

pnpm run build

S3_TARGET="s3://$S3_BUCKET"

aws s3 rm "$S3_TARGET" --recursive --region "$AWS_REGION"

aws s3 cp --recursive dist/ "$S3_TARGET" --region "$AWS_REGION"

aws cloudfront create-invalidation --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" --paths "/*"
