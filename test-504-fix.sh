#!/bin/bash

# Test script for 504 Outdated Optimize Dep fix
# This script builds the fork, starts the servers, and runs Playwright tests to check for 504 errors
# Stateless: kills any previous servers before starting

set -e

echo "=== 504 Fix Test Script ==="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to kill all related processes
kill_servers() {
    echo "Killing any existing servers..."
    pkill -f "vite" 2>/dev/null || true
    pkill -f "nx.*serve" 2>/dev/null || true
    pkill -f "node.*vite" 2>/dev/null || true
    pkill -f "esbuild" 2>/dev/null || true
    # Wait for ports to be released
    sleep 2
}

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Cleaning up..."
    if [ -n "$SERVER_PID" ]; then
        kill $SERVER_PID 2>/dev/null || true
    fi
    kill_servers
}
trap cleanup EXIT

# Step 0: Kill any existing servers (stateless)
kill_servers

# Reset NX daemon to avoid stale state
echo -e "${YELLOW}Resetting NX...${NC}"
npx nx reset 2>/dev/null || true

# Step 1: Build the fork
echo -e "${YELLOW}Step 1: Building the fork...${NC}"
cd module-federation-vite-fork && npm run build 2>&1 | tail -3
cd ..
echo -e "${GREEN}✓ Fork built successfully${NC}"
echo ""

# Step 2: Clear the cache
echo -e "${YELLOW}Step 2: Clearing cache...${NC}"
rm -rf node_modules/.vite node_modules/.cache
rm -rf host/node_modules/.vite remote-ng/node_modules/.vite remote-react/node_modules/.vite
echo -e "${GREEN}✓ Cache cleared${NC}"
echo ""

# Step 3: Start the servers in background
echo -e "${YELLOW}Step 3: Starting servers...${NC}"
LOG_FILE="/tmp/mf-test-output-$$.log"

# Start servers in background
NX_TUI=false npx nx run-many --target=serve --projects=host,remote-ng,remote-react > "$LOG_FILE" 2>&1 &
SERVER_PID=$!

# Wait for servers to be ready
echo "Waiting for servers to start..."
MAX_WAIT=120
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    if curl -s http://localhost:4200 > /dev/null 2>&1 && \
       curl -s http://localhost:4201 > /dev/null 2>&1 && \
       curl -s http://localhost:4202 > /dev/null 2>&1; then
        echo -e "${GREEN}✓ All servers are ready${NC}"
        break
    fi
    sleep 2
    WAITED=$((WAITED + 2))
    echo "  Waiting... ($WAITED/$MAX_WAIT seconds)"
done

if [ $WAITED -ge $MAX_WAIT ]; then
    echo -e "${RED}✗ Servers did not start in time${NC}"
    echo "Server log:"
    tail -50 "$LOG_FILE"
    exit 1
fi

# Give extra time for optimization to complete
echo "Waiting for dependency optimization to complete..."
sleep 15

echo ""
echo -e "${YELLOW}Step 4: Running Playwright tests...${NC}"
echo ""

# Run the Playwright test (using the host-e2e config but with our specific test file)
npx playwright test host-e2e/src/test-504-fix.spec.ts --config=host-e2e/playwright.config.ts --project=chromium --reporter=list 2>&1
TEST_EXIT_CODE=$?

echo ""
echo -e "${YELLOW}Step 5: Checking server logs...${NC}"

# Check server logs for dynamic discovery (warning)
if grep -q "new dependencies optimized" "$LOG_FILE"; then
    echo -e "${YELLOW}⚠ Warning: New dependencies were discovered dynamically${NC}"
    echo "  This may cause 504 errors when the browser requests them."
    grep "new dependencies optimized" "$LOG_FILE" | head -3
    echo ""
fi

# Check for factory errors
if grep -q "factory is not a function" "$LOG_FILE"; then
    echo -e "${RED}✗ 'factory is not a function' error found in logs${NC}"
fi

# Check for Dynamic require errors
if grep -q "Dynamic require" "$LOG_FILE"; then
    echo -e "${RED}✗ 'Dynamic require' error found in logs${NC}"
fi

echo ""
echo "Full server log saved to: $LOG_FILE"
echo ""

if [ $TEST_EXIT_CODE -eq 0 ]; then
    echo -e "${GREEN}=== Test Result: PASSED ===${NC}"
else
    echo -e "${RED}=== Test Result: FAILED ===${NC}"
fi

exit $TEST_EXIT_CODE
