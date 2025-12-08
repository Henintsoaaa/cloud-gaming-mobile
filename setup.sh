#!/bin/bash

# Cloud Gaming Mobile Client - Setup Script
# This script automates the setup process

set -e

echo "🎮 Cloud Gaming Mobile Client - Setup"
echo "======================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running in mobile directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: Please run this script from the mobile directory${NC}"
    exit 1
fi

# Step 1: Install dependencies
echo -e "${YELLOW}[1/4] Installing dependencies...${NC}"
npm install
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

# Step 2: Check for server configuration
echo -e "${YELLOW}[2/4] Checking server configuration...${NC}"
if grep -q "192.168.1.100" src/screens/GameStreamingScreen.tsx; then
    echo -e "${YELLOW}⚠ Warning: Server IP is still set to default (192.168.1.100)${NC}"
    echo "Please update SERVER_CONFIG in src/screens/GameStreamingScreen.tsx"
    echo ""
fi

# Step 3: Generate native projects
echo -e "${YELLOW}[3/4] Generating native projects (this may take a few minutes)...${NC}"
npx expo prebuild --clean
echo -e "${GREEN}✓ Native projects generated${NC}"
echo ""

# Step 4: Final instructions
echo -e "${YELLOW}[4/4] Setup complete!${NC}"
echo ""
echo "======================================"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo "======================================"
echo ""
echo "Next steps:"
echo ""
echo "1. Update server configuration:"
echo "   Edit src/screens/GameStreamingScreen.tsx"
echo "   Change serverAddress and wsUrl to your server"
echo ""
echo "2. Run the app:"
echo "   For Android: npm run android"
echo "   For iOS: npm run ios"
echo ""
echo "3. Read the documentation:"
echo "   - QUICKSTART.md for quick start guide"
echo "   - README.md for detailed documentation"
echo "   - SERVER_INTEGRATION.md for server setup"
echo ""
echo "======================================"
