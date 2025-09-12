# AI Room Decorator - Architecture Documentation

## Overview
The AI Room Decorator has been refactored into a modular, component-based architecture following the Single Responsibility Principle. The application is now organized into separate, focused modules that handle specific aspects of the functionality.

## File Structure

```
/realestate-ai/
├── index.html                 # Main HTML file
├── styles/
│   ├── chat.css              # Chat interface styles
│   ├── comparison.css        # Image comparison view styles
│   └── components.css        # Reusable component styles
├── components/
│   ├── state-manager.js      # Centralized state management
│   ├── chat-interface.js     # Chat functionality
│   ├── image-comparison.js   # Image selection and comparison
│   ├── mode-manager.js       # Mode switching and intent detection
│   ├── edit-history.js       # Edit history management
│   └── app.js               # Main application coordinator
└── script.js.backup         # Backup of original monolithic file
```

## Component Architecture

### 1. State Manager (`state-manager.js`)
**Responsibility**: Centralized state management and data persistence

**Key Features**:
- Centralized state storage
- State change notifications
- Memory management and cleanup
- Local storage persistence
- Request caching
- Memory usage monitoring

**API**:
```javascript
// Get state value
stateManager.get('key.subkey')

// Set state value
stateManager.set('key.subkey', value)

// Subscribe to changes
stateManager.subscribe('key', callback)

// Add message with memory management
stateManager.addMessage(sender, content, type)

// Cache management
stateManager.setCache(key, value)
stateManager.getCache(key)
```

### 2. Chat Interface (`chat-interface.js`)
**Responsibility**: All chat-related functionality

**Key Features**:
- Message sending and receiving
- Typing indicators
- Message reactions
- Conversation export/save
- Keyboard shortcuts
- Gemini API integration
- Input sanitization
- Auto-mode switching

**API**:
```javascript
// Send message
chatInterface.sendMessage()

// Switch mode
chatInterface.switchMode('inspo' | 'edit')

// Add message
chatInterface.addMessage(sender, content, type)

// Export conversation
chatInterface.exportChat()

// Save conversation
chatInterface.saveConversation()
```

### 3. Image Comparison (`image-comparison.js`)
**Responsibility**: Image selection and comparison view

**Key Features**:
- Image selection from generated variations
- Before/after comparison view
- Full-screen image viewer
- Image download and sharing
- Approval workflow (approve/decline/modify)
- Edit history display

**API**:
```javascript
// Select image
imageComparison.selectImage(variationIndex, imageUrl, prompt)

// View larger image
imageComparison.viewLarger('original' | 'selected')

// Open fullscreen viewer
imageComparison.openFullscreenViewer(imageUrl, title)

// Download image
imageComparison.downloadImage(url, filename)

// Share image
imageComparison.shareImage(imageUrl)
```

### 4. Mode Manager (`mode-manager.js`)
**Responsibility**: Mode switching and intelligent intent detection

**Key Features**:
- Intelligent mode detection based on user input
- Auto-switching between inspo/edit modes
- Mode-specific context building
- Intent analysis and scoring
- Mode statistics and help

**API**:
```javascript
// Switch mode
modeManager.switchMode('inspo' | 'edit')

// Detect user intent
modeManager.detectUserIntent(message)

// Auto-switch based on intent
modeManager.autoSwitchModeIfNeeded(message)

// Get mode context
modeManager.getModeContext(mode)

// Get mode statistics
modeManager.getModeStats()
```

### 5. Edit History (`edit-history.js`)
**Responsibility**: Edit history and timeline management

**Key Features**:
- Edit history tracking
- Timeline navigation
- Edit approval/rejection
- History search and filtering
- Export functionality
- Statistics and analytics

**API**:
```javascript
// Add edit to history
editHistory.addEdit(editData)

// Navigate to edit
editHistory.navigateToEdit(index)

// Get current edit
editHistory.getCurrentEdit()

// Search edits
editHistory.searchEdits(query)

// Export history
editHistory.exportHistory()

// Get statistics
editHistory.getStats()
```

### 6. Main App (`app.js`)
**Responsibility**: Application coordination and initialization

**Key Features**:
- Component initialization
- Global event handling
- API key management
- File upload handling
- Image generation coordination
- Error handling
- Memory management

**API**:
```javascript
// Initialize app
new App()

// Handle file upload
app.handleFile(file)

// Generate images
app.generateDecoratedRooms()

// Select image
app.selectImage(variationIndex, imageUrl, prompt)

// Download image
app.downloadImage(url, filename)
```

## Data Flow

1. **User Action** → **App** → **State Manager** → **Component Updates**
2. **State Change** → **State Manager** → **Subscribed Components** → **UI Update**
3. **API Call** → **Component** → **State Manager** → **Cache** → **Response**
4. **Memory Cleanup** → **State Manager** → **Periodic Cleanup** → **Garbage Collection**

## Key Benefits

### 1. **Single Responsibility Principle**
Each component has one clear purpose and responsibility.

### 2. **Loose Coupling**
Components communicate through the state manager, not directly with each other.

### 3. **High Cohesion**
Related functionality is grouped together in the same component.

### 4. **Easy Testing**
Each component can be tested independently.

### 5. **Maintainability**
Changes to one component don't affect others.

### 6. **Reusability**
Components can be reused in different contexts.

### 7. **Memory Efficiency**
Centralized memory management and cleanup.

### 8. **Performance**
Request caching and optimized rendering.

## Memory Management

The application implements several memory optimization strategies:

- **Message Limits**: Chat messages limited to 50
- **Edit History Limits**: Edit history limited to 20 entries
- **Request Caching**: API responses cached for 5 minutes
- **Periodic Cleanup**: Memory cleanup every 5 minutes
- **DOM Management**: Efficient DOM updates and cleanup
- **Garbage Collection**: Hints for garbage collection

## Error Handling

Comprehensive error handling is implemented throughout:

- **API Errors**: Network, rate limiting, authentication errors
- **Input Validation**: Sanitization and validation of user input
- **State Validation**: Validation of state changes
- **Graceful Degradation**: Fallbacks for failed operations
- **User Feedback**: Clear error messages to users

## Performance Optimizations

- **Debounced Input**: 300ms debounce on message sending
- **Lazy Loading**: Images loaded only when needed
- **Efficient Rendering**: Only render new/changed content
- **Memory Monitoring**: Real-time memory usage tracking
- **Request Caching**: Avoid duplicate API calls
- **Smart Scrolling**: Only scroll when user is near bottom

## Future Enhancements

The modular architecture makes it easy to add new features:

1. **New Components**: Add new components for specific functionality
2. **Enhanced State**: Extend state manager for new data types
3. **Additional APIs**: Add new API integrations
4. **UI Improvements**: Enhance individual components
5. **Performance**: Add more optimization strategies

## Migration from Monolithic Structure

The original `script.js` (2367 lines) has been refactored into:

- **6 focused components** (average ~400 lines each)
- **3 CSS files** for better organization
- **Clear separation of concerns**
- **Improved maintainability**
- **Better performance**
- **Easier testing and debugging**

This refactoring maintains all existing functionality while providing a much more maintainable and scalable codebase.
