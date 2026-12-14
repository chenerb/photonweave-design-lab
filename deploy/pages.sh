#!/usr/bin/env bash
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
umask 077
printf '%s\n' "$PAGES_DEPLOY_KEY" > "$dir/key"
unset PAGES_DEPLOY_KEY
curl -fsSL --retry 3 https://api.github.com/meta | jq -er '.ssh_keys[] | "github.com "+.' > "$dir/hosts"
export GIT_SSH_COMMAND="ssh -i $dir/key -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$dir/hosts"
remote=git@github.com:chenerb/photonweave-demo.git
tree=$(git rev-parse "$GITHUB_SHA:dist")
# Public commits have only public history as parents.
parent=()
ref=$(git ls-remote --heads "$remote" refs/heads/main)
if [[ -n "$ref" ]]; then
  git fetch -q --no-tags "$remote" refs/heads/main
  last=$(git log -1 --format=%s FETCH_HEAD)
  if [[ "$last" =~ ^Website\ release\ ([0-9]+)$ ]] && (( BASH_REMATCH[1] > GITHUB_RUN_ID )); then
    echo 'A newer tested release is already public.'
    exit 0
  fi
  if [[ "$(git rev-parse FETCH_HEAD^{tree})" == "$tree" && "$last" == "Website release $GITHUB_RUN_ID" ]]; then
    exit 0
  fi
  parent=(-p FETCH_HEAD)
fi
commit=$(git -c user.name='PhotonWeave Pages' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit-tree "$tree" "${parent[@]}" -m "Website release $GITHUB_RUN_ID")
git push "$remote" "$commit:refs/heads/main"
