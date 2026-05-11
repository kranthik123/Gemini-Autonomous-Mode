#!/usr/bin/env bash
set -e
EXTENSION_DIR="${HOME}/.gemini/extensions/autonomous-mode"
echo "Uninstalling Gemini Autonomous Mode..."
if [ -d "$EXTENSION_DIR" ]; then
  rm -rf "$EXTENSION_DIR"
  echo "Extension directory removed"
else
  echo "Extension directory not found"
fi
echo "Done. To reinstall: npm run install-extension"
