#!/usr/bin/env bash
set -euo pipefail
shopt -s dotglob nullglob

start=$SECONDS
target=${GEMINI_ORCHESTRATOR_TARGET_DIR:-}
while (($#)); do
  case $1 in
    --target-dir)
      if (($# < 2)) || [[ -z $2 || $2 == --* ]]; then
        printf '%s\n' 'Specify a directory after --target-dir.' >&2
        exit 1
      fi
      target=$2
      shift 2
      ;;
    --target-dir=*) target=${1#*=}; shift ;;
    --help|-h) printf '%s\n' 'Usage: install.sh [--target-dir <directory>]'; exit 0 ;;
    *) printf 'Unknown option: %s\n' "$1" >&2; exit 1 ;;
  esac
done

target=${target:-"$HOME/.gemini/config/plugins/gemini-orchestrator"}
while [[ $target == */ && $target != / ]]; do target=${target%/}; done
leaf=${target##*/}
case $leaf in
  ''|.|..|[Cc][Oo][Nn][Ff][Ii][Gg].[Jj][Ss][Oo][Nn]|.gemini-orchestrator|.gemini-orchestrator-install-lock|.gemini-orchestrator-staging-*|.gemini-orchestrator-previous-*)
    printf 'Invalid plugin directory: %s\n' "$target" >&2
    exit 1
    ;;
esac

stage=
previous=
download=
lock_held=0
cleanup() {
  if [[ -n $previous && -d $previous && ! -e $target && ! -L $target ]]; then
    mv -- "$previous" "$target" || printf 'Restore the previous installation from %s.\n' "$previous" >&2
  fi
  if ((lock_held)); then rmdir -- "$lock" || :; fi
  if [[ -n $stage ]]; then rm -rf -- "$stage" || :; fi
  if [[ -n $download ]]; then rm -rf -- "$download" || :; fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

has_manifest() { [[ ! -L $1/plugin.json && -f $1/plugin.json ]]; }

source_dir=${GEMINI_ORCHESTRATOR_LOCAL_SOURCE:-}
if [[ -n $source_dir ]]; then
  if ! has_manifest "$source_dir"; then
    printf 'No plugin.json found in %s.\n' "$source_dir" >&2
    exit 1
  fi
else
  script_checkout=
  if [[ -n ${BASH_SOURCE[0]:-} ]]; then
    script_checkout=$(dirname -- "${BASH_SOURCE[0]}")/..
  fi
  for candidate in "$script_checkout" "$PWD" "$PWD/.."; do
    if [[ -n $candidate ]] && has_manifest "$candidate"; then
      source_dir=$candidate
      break
    fi
  done
fi

if [[ -z $source_dir ]]; then
  download=$(mktemp -d "${TMPDIR:-/tmp}/gemini-orchestrator.XXXXXXXX")
  curl -fsSL "https://github.com/${GEMINI_ORCHESTRATOR_REPO:-gemini-orchestrator/gemini-orchestrator}/archive/refs/heads/${GEMINI_ORCHESTRATOR_REF:-main}.tar.gz" |
    tar -xz -C "$download"
  for candidate in "$download"/*/; do
    if has_manifest "$candidate"; then
      source_dir=$candidate
      break
    fi
  done
  if [[ -z $source_dir ]]; then
    printf '%s\n' 'The downloaded archive does not contain plugin.json.' >&2
    exit 1
  fi
fi
source_dir=$(cd -P -- "$source_dir" && pwd)

parent=$(dirname -- "$target")
if [[ ! -d $parent ]]; then mkdir -p -- "$parent"; fi
parent=$(cd -P -- "$parent" && pwd)
target=${parent%/}/$leaf
profile=$HOME
if [[ -d $profile ]]; then profile=$(cd -P -- "$profile" && pwd); fi
shopt -s nocasematch
case "$target" in
  */.gemini|*/.gemini/config) printf 'Invalid plugin directory: %s\n' "$target" >&2; exit 1 ;;
esac
case "${profile%/}/.gemini/config/config.json" in
  "$target"|"$target/"*) printf 'Invalid plugin directory: %s\n' "$target" >&2; exit 1 ;;
esac
shopt -u nocasematch

stage_path=$parent/.gemini-orchestrator-staging-$$
mkdir -- "$stage_path"
stage=$stage_path

copy_bundle_item() {
  local from=$1 to=$2 child
  case ${from##*/} in
    .git|node_modules|website|tests) return ;;
  esac
  if [[ $from == "$stage" ]]; then
    printf '%s\n' 'Choose a plugin directory outside the source bundle.' >&2
    return 1
  fi
  if [[ -L $from ]]; then return; fi
  if [[ -d $from ]]; then
    mkdir -- "$to"
    for child in "$from"/*; do copy_bundle_item "$child" "$to/${child##*/}"; done
  elif [[ -f $from ]]; then
    cp -p -- "$from" "$to"
  fi
}

for name in plugin.json README.md LICENSE assets scripts agents skills; do
  copy_bundle_item "$source_dir/$name" "$stage/$name"
done
if ! has_manifest "$stage"; then
  printf '%s\n' 'Staged bundle is missing plugin.json.' >&2
  exit 1
fi
for script in "$stage"/scripts/*; do
  if [[ -f $script ]]; then
    case $script in
      *.mjs|*.sh) chmod 0755 "$script" ;;
      *) chmod +x "$script" ;;
    esac
  fi
done

lock=$parent/.gemini-orchestrator-install-lock
for ((attempt=0; ; attempt++)); do
  if mkdir -- "$lock" 2>/dev/null; then
    lock_held=1
    break
  fi
  if [[ ! -e $lock ]] || ((attempt >= 49)); then
    printf 'Unable to acquire installation lock at %s.\n' "$lock" >&2
    exit 1
  fi
  sleep 0.1
done
if [[ -L $target || ( -e $target && ! -d $target ) ]]; then
  printf 'Expected a directory at %s.\n' "$target" >&2
  exit 1
fi
if [[ -d $target ]]; then
  backup=$parent/.gemini-orchestrator-previous-$$
  if [[ -e $backup || -L $backup ]]; then
    printf 'Backup path already exists: %s\n' "$backup" >&2
    exit 1
  fi
  previous=$backup
  mv -- "$target" "$previous"
fi
mv -- "$stage" "$target"
stage=
if [[ -n $previous ]]; then rm -rf -- "$previous"; previous=; fi
rmdir -- "$lock"
lock_held=0

agy_install() { curl -fsSL https://antigravity.google/cli/install.sh | bash; }
if ! command -v agy >/dev/null && [[ ! -x $HOME/.local/bin/agy ]]; then
  if [[ ${GEMINI_ORCHESTRATOR_INSTALL_AGY:-} == 1 ]] && ! agy_install; then
    printf '%s\n' 'Antigravity CLI setup failed.' >&2
  fi
  if ! command -v agy >/dev/null && [[ ! -x $HOME/.local/bin/agy ]]; then
    printf '%s\n' 'Optional Antigravity CLI for headless Claude Opus 5.5 on your Antigravity quota. curl -fsSL https://antigravity.google/cli/install.sh | bash'
  fi
fi

runner=$target/scripts/orchestrator_runner.mjs
if command -v node >/dev/null && [[ -f $runner ]]; then
  case $target in
    */.gemini/config/plugins/gemini-orchestrator) runner_home=${target%/.gemini/config/plugins/gemini-orchestrator} ;;
    *) runner_home=$parent ;;
  esac
  runner_path=$PATH
  if ! command -v agy >/dev/null && [[ -x $HOME/.local/bin/agy ]]; then
    runner_path=$HOME/.local/bin:$PATH
  fi
  if [[ $OSTYPE == msys* ]]; then
    runner_home=$(cygpath -aw -- "$runner_home")
    runner=$(cygpath -aw -- "$runner")
  fi
  if ! HOME="$runner_home" USERPROFILE="$runner_home" PATH="$runner_path" node "$runner" --doctor --refresh; then
    printf '%s\n' 'Capability refresh failed. Run gemini-orchestrator doctor --refresh to retry.' >&2
  fi
fi

printf '\nGemini Orchestrator installed in %ss\n%s\n' "$((SECONDS - start))" "$target"
printf '%s\n' '/gemini-orchestrator  /gemini-orchestrator-pro  /gemini-orchestrator-research'
printf '%s\n' '/gemini-orchestrator Review this project and propose three concrete improvements.'
