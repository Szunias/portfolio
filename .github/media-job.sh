# Cut the letters of One Means Wait
set -euo pipefail
node scripts/make-letters.cjs "One Means Wait"
git diff --stat
