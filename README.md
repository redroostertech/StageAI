# AI Room Decorator

A full-stack web application that uses AI to analyze and decorate empty rooms based on your style preferences. Upload an image of an empty room, describe your desired style, and get multiple AI-generated decorated variations that maintain the room's architectural features.

## Features

- **Drag & Drop Upload**: Easy image upload with drag-and-drop functionality
- **AI Room Analysis**: Uses OpenAI Vision API and Gemini to analyze room features
- **Style Presets**: Quick selection from popular interior design styles
- **Custom Prompts**: Detailed description of your desired decoration
- **Multiple Variations**: Generate different decorated versions
- **Individual Regeneration**: Regenerate specific variations with new prompts
- **AI Refinement**: Use multi-turn API to refine and improve specific variations
- **User Authentication**: Secure user accounts and data management
- **Property Management**: Organize rooms by properties
- **Chat Interface**: Conversational AI for design assistance
- **Edit History**: Track all your design iterations
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: SQLite with Sequelize ORM
- **Caching**: Redis (optional, with graceful fallback)
- **Queue**: Bull for background AI processing
- **Frontend**: EJS Templates, Tailwind CSS, jQuery
- **AI Services**: OpenAI API + Google Gemini API
- **Authentication**: JWT tokens
- **File Storage**: Local file system
- **Templating**: EJS for server-side rendering

## Prerequisites

Before running this project, make sure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)
- **Redis** (optional, for caching and queues)

### Installing Prerequisites

#### macOS (using Homebrew):
```bash
# Install Node.js
brew install node

# Install Redis (optional)
brew install redis

# Start Redis (if installed)
brew services start redis
```

#### Ubuntu/Debian:
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Redis (optional)
sudo apt-get install redis-server
sudo systemctl start redis-server
```

#### Windows:
1. Download and install Node.js from [nodejs.org](https://nodejs.org/)
2. Download and install Redis from [redis.io](https://redis.io/download) (optional)

## Setup Instructions

### 1. Clone the Repository
```bash
git clone <repository-url>
cd realestate-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Server Configuration
NODE_ENV=development
PORT=2424
JWT_SECRET=your-super-secret-jwt-key-here

# Database (SQLite - no additional config needed)
# Database file will be created automatically at data/realestate_ai.db

# Redis (optional - app works without it)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# AI Services
OPENAI_API_KEY=your-openai-api-key-here
GEMINI_API_KEY=your-gemini-api-key-here

# File Upload
MAX_FILE_SIZE=25MB
UPLOAD_PATH=uploads
```

### 4. Get API Keys

#### OpenAI API Key:
1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create an account and generate an API key
3. Add it to your `.env` file

#### Gemini API Key (optional):
1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create an API key
3. Add it to your `.env` file

### 5. Start the Application

#### Quick Start (Recommended):
```bash
./start.sh
```

This script will:
- Check all prerequisites
- Clean up any processes using required ports
- Install dependencies if needed
- Build CSS assets
- Start the application with auto-restart

#### Manual Start:

##### Development Mode:
```bash
npm run dev
```

##### Production Mode:
```bash
npm start
```

The server will start on `http://localhost:2424`

### 6. Start Script Features

The `start.sh` script provides a comprehensive startup experience:

- **🔍 Pre-flight Checks**: Verifies Node.js, npm, and environment setup
- **🧹 Port Cleanup**: Automatically kills processes using required ports
- **📦 Dependency Management**: Installs/updates npm packages as needed
- **🎨 CSS Building**: Compiles Tailwind CSS with watch mode
- **🚀 Smart Startup**: Uses nodemon for development with auto-restart
- **🛑 Graceful Shutdown**: Properly cleans up processes on exit
- **📊 Status Reporting**: Color-coded output for easy troubleshooting

### 7. Access the Application

Open your browser and navigate to:
- **Main App**: http://localhost:2424
- **API Health**: http://localhost:2424/api/health

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Properties
- `GET /api/properties` - Get user's properties
- `POST /api/properties` - Create new property
- `GET /api/properties/:id` - Get specific property
- `PUT /api/properties/:id` - Update property
- `DELETE /api/properties/:id` - Delete property

### Spaces
- `GET /api/spaces` - Get spaces
- `POST /api/spaces` - Create new space
- `GET /api/spaces/:id` - Get specific space
- `PUT /api/spaces/:id` - Update space
- `DELETE /api/spaces/:id` - Delete space

### AI Services
- `POST /api/ai/generate` - Generate AI images
- `POST /api/ai/refine` - Refine existing images
- `POST /api/ai/analyze` - Analyze room images

### File Upload
- `POST /api/upload` - Upload images

## Database

The application uses SQLite with Sequelize ORM. The database file is automatically created at `data/realestate_ai.db` when you first run the application.

### Database Schema
- **Users**: User accounts and authentication
- **Properties**: User properties (houses, apartments, etc.)
- **Spaces**: Rooms within properties
- **GeneratedImages**: AI-generated room images
- **ChatSessions**: Chat conversations
- **ChatMessages**: Individual chat messages
- **EditHistory**: Image editing history
- **ApiKeys**: User API keys for AI services

## Development

### Project Structure
```
realestate-ai/
├── src/
│   ├── config/          # Database, Redis, Queue configs
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Authentication, error handling
│   ├── models/          # Sequelize models
│   ├── routes/          # API routes
│   ├── services/        # AI service integrations
│   ├── utils/           # Utilities and helpers
│   └── workers/         # Background job workers
├── views/               # EJS templates
│   ├── layout.ejs       # Main layout template
│   ├── index.ejs        # Home page template
│   └── partials/        # Reusable template components
├── public/              # Static files (CSS, JS, images)
│   ├── components/      # Frontend JavaScript components
│   ├── styles/          # CSS files
│   └── css/             # Tailwind CSS build output
├── uploads/             # Uploaded images
├── data/                # SQLite database
├── logs/                # Application logs
├── start.sh             # Quick start script
└── server.js            # Main server file
```

### Available Scripts
- `./start.sh` - Quick start script (recommended)
- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm test` - Run tests (when implemented)

### EJS Templating

The application uses EJS (Embedded JavaScript) for server-side rendering:

- **Layout System**: `views/layout.ejs` provides the main HTML structure
- **Modular Components**: `views/partials/` contains reusable UI components
- **Dynamic Content**: Server can pass data to templates for dynamic rendering
- **Component Structure**:
  - `sidebar.ejs` - Left navigation sidebar
  - `header.ejs` - Top header with controls
  - `upload-section.ejs` - Image upload interface
  - `prompt-section.ejs` - Style input and presets
  - `chat-sidebar.ejs` - AI chat interface
  - `modals.ejs` - Settings and property modals

### Logging
Application logs are stored in the `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only

## Troubleshooting

### Common Issues

1. **Port already in use**:
   ```bash
   # Use the start script (automatically handles this)
   ./start.sh
   
   # Or manually kill processes
   lsof -ti:2424 | xargs kill -9
   ```

2. **Database connection issues**:
   - Check that the `data/` directory exists and is writable
   - Delete `data/realestate_ai.db` to reset the database

3. **Redis connection issues**:
   - The app works without Redis, but queues won't work
   - Start Redis: `brew services start redis` (macOS) or `sudo systemctl start redis-server` (Linux)

4. **API key issues**:
   - Verify your API keys in the `.env` file
   - Check that you have sufficient credits in your OpenAI account

5. **File upload issues**:
   - Check that the `uploads/` directory exists and is writable
   - Verify file size limits in your `.env` file

### Reset Everything
```bash
# Use the start script (handles cleanup automatically)
./start.sh

# Or manually reset
# Stop the server first, then:
rm -rf data/realestate_ai.db
npm run dev
```

## Production Deployment

For production deployment, consider:

1. **Environment Variables**: Set all required environment variables
2. **Database**: Consider migrating to PostgreSQL for production
3. **File Storage**: Use cloud storage (AWS S3, etc.) for uploaded files
4. **Redis**: Ensure Redis is running and configured
5. **Process Manager**: Use PM2 or similar for process management
6. **Reverse Proxy**: Use Nginx for serving static files and load balancing

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review the logs in the `logs/` directory
3. Create an issue in the repository