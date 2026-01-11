#!/bin/bash

# Validation script for Nx Vite Module Federation Demo
# This script starts all apps and validates they are working correctly

set -e

echo "=========================================="
echo "Nx Vite Module Federation Validation"
echo "=========================================="

# Create logs directory
mkdir -p logs

# Function to check if port is in use
check_port() {
    local port=$1
    if lsof -ti:$port > /dev/null 2>&1; then
        return 0  # Port is in use
    else
        return 1  # Port is free
    fi
}

# Function to kill process on port
kill_port() {
    local port=$1
    local pids=$(lsof -ti:$port 2>/dev/null)
    if [ -n "$pids" ]; then
        echo "  Killing process(es) on port $port: $pids"
        echo "$pids" | xargs kill -9 2>/dev/null || true
    fi
}

echo ""
echo "Step 0: Checking and cleaning up ports..."
echo "=========================================="

PORTS_CLEANED=0

if check_port 4200; then
    echo "  Port 4200 is in use"
    kill_port 4200
    ((PORTS_CLEANED++))
else
    echo "  Port 4200 is free"
fi

if check_port 4201; then
    echo "  Port 4201 is in use"
    kill_port 4201
    ((PORTS_CLEANED++))
else
    echo "  Port 4201 is free"
fi

if check_port 4202; then
    echo "  Port 4202 is in use"
    kill_port 4202
    ((PORTS_CLEANED++))
else
    echo "  Port 4202 is free"
fi

if [ $PORTS_CLEANED -gt 0 ]; then
    echo "  Cleaned up $PORTS_CLEANED port(s). Waiting for cleanup..."
    sleep 3
fi

# Verify ports are now free
echo ""
echo "Verifying ports are free..."
PORTS_BLOCKED=0

if check_port 4200; then
    echo "  ❌ Port 4200 is still in use!"
    ((PORTS_BLOCKED++))
else
    echo "  ✅ Port 4200 is free"
fi

if check_port 4201; then
    echo "  ❌ Port 4201 is still in use!"
    ((PORTS_BLOCKED++))
else
    echo "  ✅ Port 4201 is free"
fi

if check_port 4202; then
    echo "  ❌ Port 4202 is still in use!"
    ((PORTS_BLOCKED++))
else
    echo "  ✅ Port 4202 is free"
fi

if [ $PORTS_BLOCKED -gt 0 ]; then
    echo ""
    echo "❌ Cannot proceed - $PORTS_BLOCKED port(s) are still blocked"
    echo "   Please manually kill the processes and try again"
    exit 1
fi

echo ""
echo "Step 1: Starting remote-react on port 4202..."
npx nx serve remote-react > logs/remote-react.log 2>&1 &
REACT_PID=$!
echo "  PID: $REACT_PID"

echo ""
echo "Step 2: Starting remote-ng on port 4201..."
npx nx serve remote-ng > logs/remote-ng.log 2>&1 &
NG_PID=$!
echo "  PID: $NG_PID"

echo ""
echo "Step 3: Starting host on port 4200..."
npx nx serve host > logs/host.log 2>&1 &
HOST_PID=$!
echo "  PID: $HOST_PID"

echo ""
echo "Waiting for apps to start (30 seconds)..."
sleep 30

echo ""
echo "=========================================="
echo "Step 4: Validating endpoints..."
echo "=========================================="

# Function to check endpoint
check_endpoint() {
    local url=$1
    local name=$2
    local response=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null || echo "000")
    if [ "$response" = "200" ]; then
        echo "  ✅ $name ($url) - HTTP $response"
        return 0
    else
        echo "  ❌ $name ($url) - HTTP $response"
        return 1
    fi
}

ERRORS=0

# Check main app endpoints
check_endpoint "http://localhost:4200" "Host App" || ((ERRORS++))
check_endpoint "http://localhost:4201" "Remote NG App" || ((ERRORS++))
check_endpoint "http://localhost:4202" "Remote React App" || ((ERRORS++))

echo ""
echo "=========================================="
echo "Step 5: Validating remoteEntry.js files..."
echo "=========================================="

# Check remoteEntry.js files
check_endpoint "http://localhost:4201/remoteEntry.js" "Remote NG Entry" || ((ERRORS++))
check_endpoint "http://localhost:4202/remoteEntry.js" "Remote React Entry" || ((ERRORS++))

echo ""
echo "=========================================="
echo "Step 6: Checking log files for errors..."
echo "=========================================="

# Check for errors in logs
check_log_errors() {
    local file=$1
    local name=$2
    if [ -f "$file" ]; then
        # Look for critical errors but ignore some common non-critical messages
        local errors=$(grep -i "error\|failed\|exception" "$file" | grep -v "Pre-transform error" | grep -v "optimized dependencies" | head -5)
        if [ -n "$errors" ]; then
            echo "  ⚠️  $name has potential issues:"
            echo "$errors" | sed 's/^/      /'
            return 1
        else
            echo "  ✅ $name - No critical errors found"
            return 0
        fi
    else
        echo "  ❌ $name - Log file not found"
        return 1
    fi
}

check_log_errors "logs/remote-react.log" "Remote React" || ((ERRORS++))
check_log_errors "logs/remote-ng.log" "Remote NG" || ((ERRORS++))
check_log_errors "logs/host.log" "Host" || ((ERRORS++))

echo ""
echo "=========================================="
echo "Log file contents (last 20 lines each):"
echo "=========================================="

echo ""
echo "--- logs/remote-react.log ---"
tail -20 logs/remote-react.log 2>/dev/null || echo "  (empty or not found)"

echo ""
echo "--- logs/remote-ng.log ---"
tail -20 logs/remote-ng.log 2>/dev/null || echo "  (empty or not found)"

echo ""
echo "--- logs/host.log ---"
tail -20 logs/host.log 2>/dev/null || echo "  (empty or not found)"

echo ""
echo "=========================================="
echo "Summary"
echo "=========================================="

if [ $ERRORS -eq 0 ]; then
    echo "✅ All validations passed!"
    echo ""
    echo "Apps are running:"
    echo "  - Host:         http://localhost:4200"
    echo "  - Remote NG:    http://localhost:4201"
    echo "  - Remote React: http://localhost:4202"
    echo ""
    echo "MFE Demo Page:    http://localhost:4200/mfe"
    echo ""
    echo "To stop all apps, run:"
    echo "  kill $HOST_PID $NG_PID $REACT_PID"
else
    echo "❌ $ERRORS validation(s) failed"
    echo ""
    echo "Check the log files in ./logs/ for details"
fi

echo ""
echo "Process IDs (for cleanup):"
echo "  HOST_PID=$HOST_PID"
echo "  NG_PID=$NG_PID"
echo "  REACT_PID=$REACT_PID"
echo ""
echo "To stop all: kill $HOST_PID $NG_PID $REACT_PID"

# Save PIDs to file for easy cleanup
echo "$HOST_PID $NG_PID $REACT_PID" > logs/pids.txt
echo ""
echo "PIDs saved to logs/pids.txt"
echo "To stop all apps: kill \$(cat logs/pids.txt)"