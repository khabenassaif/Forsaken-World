#!/usr/bin/env bash
set -euo pipefail
src="${1:?Pass the path to the recastnavigation checkout}/Recast"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
g++ -std=c++17 -O2 -I"$src/Include" scripts/bake-navigation.cpp "$src"/Source/*.cpp -o "$work/bake"
node --import tsx --input-type=module -e 'import {solids} from "./src/view3d/arena.ts"; for(const p of solids)console.log(...p)' | "$work/bake" > "$work/nav"
cp "$work/nav" src/view3d/arenaNav.ts
