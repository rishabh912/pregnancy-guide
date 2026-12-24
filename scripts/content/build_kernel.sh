#!/bin/bash
# Rebuilds src/search/model/kernel.wasm from scripts/content/kernel.c. Needs clang and wasm-ld (Ubuntu: clang lld).
set -e; cd "$(dirname "$0")/../.."
clang --target=wasm32 -O3 -msimd128 -nostdlib -ffreestanding -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=4096 -o src/search/model/kernel.wasm scripts/content/kernel.c
