#!/bin/bash
set -e

npm install --prefer-offline --no-audit --no-fund
npx drizzle-kit push --force
