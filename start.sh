#!/bin/bash

# AI Room Decorator - Start Script
# This script handles port cleanup, builds, and starts the application

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_PORT=2424
REDIS_PORT=6379
APP_NAME="realestate-ai"

echo -e "${BLUE}🏠 AI Room Decorator - Starting Application${NC}"
echo "=================================================="

# Function to check if a port is in use
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0  # Port is in use
    else
        return 1  # Port is free
    fi
}

# Function to kill processes on a port
kill_port() {
    local port=$1
    local service_name=$2
    
    if check_port $port; then
        echo -e "${YELLOW}⚠️  $service_name is running on port $port. Stopping...${NC}"
        
        # Get PIDs using the port
        local pids=$(lsof -ti :$port)
        
        if [ ! -z "$pids" ]; then
            echo -e "${YELLOW}   Killing processes: $pids${NC}"
            echo $pids | xargs kill -9 2>/dev/null || true
            sleep 2
            
            # Verify they're killed
            if check_port $port; then
                echo -e "${RED}❌ Failed to kill processes on port $port${NC}"
                echo -e "${YELLOW}   You may need to run: sudo lsof -i :$port${NC}"
                exit 1
            else
                echo -e "${GREEN}✅ Successfully freed port $port${NC}"
            fi
        fi
    else
        echo -e "${GREEN}✅ Port $port is available${NC}"
    fi
}

# Function to check if Redis is running
check_redis() {
    if redis-cli ping >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Redis is running${NC}"
        return 0
    else
        echo -e "${YELLOW}⚠️  Redis is not running${NC}"
        
        # Try to start Redis if it's installed
        if command -v redis-server >/dev/null 2>&1; then
            echo -e "${YELLOW}   Attempting to start Redis...${NC}"
            
            # Try to start Redis with Homebrew
            if command -v brew >/dev/null 2>&1; then
                if brew services start redis >/dev/null 2>&1; then
                    sleep 2
                    if redis-cli ping >/dev/null 2>&1; then
                        echo -e "${GREEN}✅ Redis started successfully${NC}"
                        return 0
                    fi
                fi
            fi
            
            # Try to start Redis directly
            if redis-server --daemonize yes >/dev/null 2>&1; then
                sleep 2
                if redis-cli ping >/dev/null 2>&1; then
                    echo -e "${GREEN}✅ Redis started successfully${NC}"
                    return 0
                fi
            fi
        fi
        
        echo -e "${YELLOW}   Redis could not be started (optional - app will use memory store)${NC}"
        return 1
    fi
}

# Function to check if Node.js is installed
check_node() {
    if command -v node >/dev/null 2>&1; then
        local node_version=$(node --version)
        echo -e "${GREEN}✅ Node.js is installed: $node_version${NC}"
        return 0
    else
        echo -e "${RED}❌ Node.js is not installed${NC}"
        echo -e "${YELLOW}   Please install Node.js: https://nodejs.org/${NC}"
        exit 1
    fi
}

# Function to check if npm is installed
check_npm() {
    if command -v npm >/dev/null 2>&1; then
        local npm_version=$(npm --version)
        echo -e "${GREEN}✅ npm is installed: $npm_version${NC}"
        return 0
    else
        echo -e "${RED}❌ npm is not installed${NC}"
        exit 1
    fi
}

# Function to check if .env file exists
check_env() {
    if [ -f ".env" ]; then
        echo -e "${GREEN}✅ .env file found${NC}"
        
        # Check if required environment variables are set
        if grep -q "OPENAI_API_KEY=" .env && ! grep -q "OPENAI_API_KEY=your_openai_api_key_here" .env; then
            echo -e "${GREEN}✅ OpenAI API key is configured${NC}"
        else
            echo -e "${YELLOW}⚠️  OpenAI API key not configured in .env${NC}"
        fi
        
        if grep -q "GEMINI_API_KEY=" .env && ! grep -q "GEMINI_API_KEY=your_gemini_api_key_here" .env; then
            echo -e "${GREEN}✅ Gemini API key is configured${NC}"
        else
            echo -e "${YELLOW}⚠️  Gemini API key not configured in .env${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  .env file not found${NC}"
        echo -e "${YELLOW}   Copying from .env.example...${NC}"
        if [ -f ".env.example" ]; then
            cp .env.example .env
            echo -e "${YELLOW}   Please edit .env file with your API keys${NC}"
        else
            echo -e "${RED}❌ .env.example file not found${NC}"
            exit 1
        fi
    fi
}

# Function to install dependencies
install_dependencies() {
    echo -e "${BLUE}📦 Installing dependencies...${NC}"
    
    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}   node_modules not found, running npm install...${NC}"
        npm install
    else
        echo -e "${GREEN}✅ node_modules found${NC}"
        
        # Check if package.json has changed
        if [ "package.json" -nt "node_modules" ]; then
            echo -e "${YELLOW}   package.json is newer than node_modules, updating...${NC}"
            npm install
        fi
    fi
}

# Function to build CSS (if needed)
build_css() {
    echo -e "${BLUE}🎨 Building CSS...${NC}"
    
    if [ -f "tailwind.config.js" ]; then
        if command -v npx >/dev/null 2>&1; then
            echo -e "${YELLOW}   Building Tailwind CSS...${NC}"
            npx tailwindcss -i ./public/css/input.css -o ./public/css/output.css --watch &
            local tailwind_pid=$!
            echo $tailwind_pid > .tailwind.pid
            echo -e "${GREEN}✅ Tailwind CSS build started (PID: $tailwind_pid)${NC}"
        else
            echo -e "${YELLOW}   npx not available, skipping CSS build${NC}"
        fi
    else
        echo -e "${GREEN}✅ No Tailwind config found, skipping CSS build${NC}"
    fi
}

# Function to start the application
start_app() {
    echo -e "${BLUE}🚀 Starting AI Room Decorator...${NC}"
    
    # Set environment variables
    export NODE_ENV=development
    export PORT=$APP_PORT
    
    echo -e "${GREEN}   Server will start on: http://localhost:$APP_PORT${NC}"
    echo -e "${GREEN}   Press Ctrl+C to stop the server${NC}"
    echo ""
    
    # Start the application
    if command -v nodemon >/dev/null 2>&1; then
        echo -e "${YELLOW}   Starting with nodemon (auto-restart on changes)...${NC}"
        nodemon server.js
    else
        echo -e "${YELLOW}   Starting with node...${NC}"
        node server.js
    fi
}

# Function to cleanup on exit
cleanup() {
    echo -e "\n${YELLOW}🛑 Shutting down...${NC}"
    
    # Kill Tailwind CSS process if it exists
    if [ -f ".tailwind.pid" ]; then
        local tailwind_pid=$(cat .tailwind.pid)
        if kill -0 $tailwind_pid 2>/dev/null; then
            echo -e "${YELLOW}   Stopping Tailwind CSS build...${NC}"
            kill $tailwind_pid 2>/dev/null || true
        fi
        rm -f .tailwind.pid
    fi
    
    # Kill any remaining processes on our ports
    kill_port $APP_PORT "AI Room Decorator"
    
    # Note: We don't stop Redis here as it might be used by other applications
    # If you want to stop Redis, run: brew services stop redis
    
    echo -e "${GREEN}✅ Cleanup complete${NC}"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Main execution
main() {
    echo -e "${BLUE}🔍 Pre-flight checks...${NC}"
    
    # Check prerequisites
    check_node
    check_npm
    check_env
    check_redis
    
    echo ""
    echo -e "${BLUE}🧹 Cleaning up ports...${NC}"
    
    # Clean up ports
    kill_port $APP_PORT "AI Room Decorator"
    kill_port $REDIS_PORT "Redis" 2>/dev/null || true
    
    echo ""
    echo -e "${BLUE}📋 Setting up application...${NC}"
    
    # Install dependencies and build
    install_dependencies
    build_css
    
    echo ""
    echo -e "${GREEN}🎉 All checks passed! Starting application...${NC}"
    echo ""
    
    # Start the application
    start_app
}

# Run main function
main "$@"
