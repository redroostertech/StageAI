#!/bin/bash

# AI Room Decorator Setup Script
echo "🏠 Setting up AI Room Decorator..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first:"
    echo "   macOS: brew install node"
    echo "   Ubuntu: curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs"
    echo "   Windows: Download from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm found: $(npm --version)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp env.example .env
    echo "⚠️  Please edit .env file with your API keys before running the application"
else
    echo "✅ .env file already exists"
fi

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p uploads
mkdir -p data
mkdir -p logs
mkdir -p public/images
mkdir -p public/js

# Check if Redis is available (optional)
if command -v redis-server &> /dev/null; then
    echo "✅ Redis found: $(redis-server --version | head -n1)"
    echo "💡 To start Redis: brew services start redis (macOS) or sudo systemctl start redis-server (Linux)"
else
    echo "⚠️  Redis not found. The app will work without it, but queues won't function."
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your API keys:"
echo "   - OPENAI_API_KEY=your-openai-key"
echo "   - GEMINI_API_KEY=your-gemini-key (optional)"
echo "   - JWT_SECRET=your-secret-key"
echo ""
echo "2. Start the application:"
echo "   npm run dev"
echo ""
echo "3. Open your browser to:"
echo "   http://localhost:2424"
echo ""
echo "Happy decorating! 🎨"
