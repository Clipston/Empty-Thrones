#!/usr/bin/env bash
# The recordings the orchestra is made of, about 3.5 GB, into dev/audio/samples (or the folder given). All public domain (CC0).
set -euo pipefail
to="${1:-$(cd "$(dirname "$0")/../.." && pwd)/dev/audio/samples}"; mkdir -p "$to"; cd "$to"; export GIT_LFS_SKIP_SMUDGE=1
get() { # folder, repository, paths to keep
  [ -d "$1" ] && return; git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$2" "$1.part"; git -C "$1.part" sparse-checkout init --no-cone; printf '%s\n' "${@:3}" > "$1.part/.git/info/sparse-checkout"; git -C "$1.part" checkout -q; mv "$1.part" "$1"; echo "$1"; }
drums='/Membranophones/Struck Membranophones'; metal='/Idiophones/Struck Idiophones'
get vsco2 sgossner/VSCO-2-CE /Strings '/Brass/F Horn' '/Brass/Tenor Trombone' /Brass/Trumpet /Brass/Tuba /Woodwinds '/VSCO 1 Percussion/drums/other/ethnic/giant' '/VSCO 1 Percussion/varMetal/Gong' /Percussion /LICENSE
get vcsl sgossner/vcsl '/Aerophones/Edge-blown Aerophones/Baroque*' '/Aerophones/Edge-blown Aerophones/Pipe Organ' '/Chordophones/Composite Chordophones/Concert Harp' '/Chordophones/Zithers/Dan Tranh' '/Chordophones/Zithers/Psaltery, Bowed and Plucked' \
  "$metal/Anvil" "$metal/Hand Bells*" "$metal/Brake Drum" "$metal/Clash*" "$metal/Suspended*" "$metal/Finger*" "$metal/Tambourine*" "$metal/Shaker*" "$metal/Tubular Bells*" "$metal/Claves" "$metal/Claps" "$drums/Bass*" "$drums/Darbuka" "$drums/Frame Drum" "$drums/Timpani*" "$drums/Tom*" "$drums/Snare Drum, Rope Tension" '/Membranophones/Other*' /LICENSE
get nylon freepats/spanish-classical-guitar '/samples' /LICENSE
