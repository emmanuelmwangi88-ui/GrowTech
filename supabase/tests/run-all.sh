#!/usr/bin/env bash
# Runs every test in the project. Requires: npm i -D esbuild jsdom @electric-sql/pglite
set -e
cd "$(dirname "$0")/../.."
echo "=== database (schema, RLS, RPCs) ==="
node supabase/tests/db.test.mjs
echo
echo "=== supabase adapter (hydration + write-through) ==="
node ../tools/cloud-test.mjs
echo
echo "=== app smoke test (34 UI assertions) ==="
node ../tools/smoke-test.mjs
echo
echo "=== module graph (boot order / TDZ) ==="
node ../tools/imports-test.mjs
