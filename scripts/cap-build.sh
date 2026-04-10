#!/bin/bash
set -e
echo "Building web app..."
npm run build
echo "Syncing to native projects..."
npx cap sync
echo "Done! Web assets synced to iOS and Android projects."
