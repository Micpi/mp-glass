#!/usr/bin/env bash
set -euo pipefail
tag=$1
sha=$2
number='(0|[1-9][0-9]*)'
pattern="^v${number}\\.${number}\\.${number}-beta\\.${number}$"
[[ $tag =~ $pattern && $sha =~ ^[0-9a-f]{40}$ ]]
git merge-base --is-ancestor "$sha" refs/remotes/origin/beta/climat-v15
version=${tag#v}
for file in package.json custom_components/mp_glass/manifest.json; do
  git show "$sha:$file" | jq -e --arg v "$version" '.version == $v' >/dev/null
done
git show "$sha:package-lock.json" | jq -e --arg v "$version" '.version == $v and .packages[""].version == $v' >/dev/null
git show "$sha:custom_components/mp_glass/const.py" | grep -Fx "VERSION = \"$version\"" >/dev/null
git show "$sha:custom_components/mp_glass/www/mp-glass-bootstrap.js" | grep -F "mp-glass.js?v=$version" >/dev/null
git show "$sha:CHANGELOG.md" | grep -F "## $version —" >/dev/null
