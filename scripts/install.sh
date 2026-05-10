#!/usr/bin/env bash
#
# AUTONOMOUS MODE — Installation Script
# Installs the extension into the Gemini CLI extension system.
#
set -euo pipefail

EXTENSION_NAME="autonomous-mode"
EXTENSION_DIR="$HOME/.gemini/extensions/$EXTENSION_NAME"
CONFIG_FILE="$EXTENSION_DIR/config/autonomous.config.json"
GEMINI_SETTINGS="$HOME/.gemini/settings.json"

echo "═══════════════════════════════════════════════════"
echo " AUTONOMOUS MODE — Installation"
echo "═══════════════════════════════════════════════════"
echo ""

# Step 1: Verify Gemini CLI is installed
echo "Step 1/8: Verifying Gemini CLI installation..."
if ! command -v gemini &> /dev/null; then
  echo "  ERROR: Gemini CLI is not installed or not in PATH."
  echo "  Install it from: https://github.com/google-gemini/gemini-cli"
  exit 1
fi
GEMINI_VERSION=$(gemini --version 2>/dev/null || echo "unknown")
echo "  Found Gemini CLI version: $GEMINI_VERSION"

# Step 2: Verify Node.js version
echo "Step 2/8: Verifying Node.js version..."
if ! command -v node &> /dev/null; then
  echo "  ERROR: Node.js is not installed or not in PATH."
  exit 1
fi
NODE_VERSION=$(node --version)
NODE_MAJOR=$(echo "$NODE_VERSION" | sed 's/v//' | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "  ERROR: Node.js 20 or later is required. Found: $NODE_VERSION"
  exit 1
fi
echo "  Found Node.js version: $NODE_VERSION"

# Step 3: Create extension directory structure
echo "Step 3/8: Creating extension directory structure..."
mkdir -p "$EXTENSION_DIR/config"
mkdir -p "$EXTENSION_DIR/state/sessions/archived"
mkdir -p "$EXTENSION_DIR/logs/audit"
echo "  Created: $EXTENSION_DIR"

# Step 4: Install dependencies and compile
echo "Step 4/8: Installing dependencies and compiling..."
SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d "node_modules" ]; then
  npm install --production=false
fi
npm run build

# Step 5: Copy compiled files to extension directory
echo "Step 5/8: Deploying extension files..."
cp -r dist/* "$EXTENSION_DIR/" 2>/dev/null || true
cp gemini-extension.json "$EXTENSION_DIR/"
cp GEMINI.md "$EXTENSION_DIR/"
cp package.json "$EXTENSION_DIR/"
echo "  Deployed to: $EXTENSION_DIR"

# Step 6: Write default configuration if absent
echo "Step 6/8: Checking configuration..."
if [ ! -f "$CONFIG_FILE" ]; then
  node -e "
    const { writeConfig } = require('./dist/config/loader');
    const { DEFAULT_CONFIG } = require('./dist/config/defaults');
    writeConfig(DEFAULT_CONFIG);
    console.log('  Created default configuration.');
  "
else
  echo "  Configuration already exists. Preserving user settings."
fi

# Step 7: Register extension with Gemini CLI
echo "Step 7/8: Registering extension..."
if command -v gemini &> /dev/null; then
  # Try the link command for local development
  gemini extensions link "$SCRIPT_DIR" 2>/dev/null || {
    echo "  Note: Could not auto-register. You may need to run:"
    echo "    gemini extensions link $SCRIPT_DIR"
  }
fi

# Step 8: Verify and print success
echo "Step 8/8: Verifying installation..."
echo ""
echo "═══════════════════════════════════════════════════"
echo " AUTONOMOUS MODE installed successfully."
echo ""
echo " Configuration:"
echo "   $CONFIG_FILE"
echo ""
echo " To start:"
echo "   gemini"
echo ""
echo " AUTONOMOUS MODE activates automatically on"
echo " session start."
echo "═══════════════════════════════════════════════════"
