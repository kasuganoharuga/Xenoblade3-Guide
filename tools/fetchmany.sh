#!/bin/bash
# usage: fetchmany.sh <listfile of site paths> <outdir> [parallel]
# file name = path with '/' replaced by '__'
T="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$2"
P=${3:-4}
while IFS= read -r p; do
  [ -z "$p" ] && continue
  f="$2/$(printf '%s' "$p" | sed 's#/#__#g').rsc"
  printf '%s\t%s\n' "$p" "$f"
done < "$1" | xargs -P "$P" -d '\n' -n 1 bash -c 'p="${0%%	*}"; f="${0#*	}"; bash "'"$T"'/get.sh" "$p" "$f" >/dev/null'
ls "$2" | wc -l
