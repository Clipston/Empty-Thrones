#!/usr/bin/env bash
# The recordings the band is made of, about 3 GB, into dev/audio/samples (or the folder given). All public domain (CC0).
set -euo pipefail
to="${1:-$(cd "$(dirname "$0")/../.." && pwd)/dev/audio/samples}"; mkdir -p "$to"; cd "$to"; export GIT_LFS_SKIP_SMUDGE=1
get() { # folder, repository, paths to keep
  [ -d "$1" ] && return; git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$2" "$1.part"; git -C "$1.part" sparse-checkout init --no-cone; printf '%s\n' "${@:3}" > "$1.part/.git/info/sparse-checkout"; git -C "$1.part" checkout -q; mv "$1.part" "$1"; echo "$1"; }
get meta facebookincubator/Meta-open-sound '/systems/instruments/meta-steel-guitar' '/systems/instruments/meta-electric-bass' '/LICENSE'
get vcsl sgossner/vcsl '/Aerophones/Edge-blown Aerophones/Baroque*' '/LICENSE'
get electric-guitar-FSBS-direct freepats/electric-guitar-FSBS-direct '/samples' '/LICENSE.txt'
get virtuosity_drums sfzinstruments/virtuosity_drums '/Samples/kickmic/kick' '/Samples/snaremic/snare' '/Samples/oh' '/Samples/mid' '/Samples/room' '/LICENSE'
