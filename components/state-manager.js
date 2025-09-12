/**
 * State Manager - Centralized state management for the application
 */
class StateManager {
    constructor() {
        this.state = {
            // Image state
            uploadedImage: null,
            uploadedImageFile: null,
            selectedImage: null,
            originalImage: null,
            selectedRoomType: 'living room',
            chatSelectedMode: 'inspo',
            
            // API configuration
            openaiApiKey: '',
            geminiApiKey: '',
            organizationId: '',
            currentProvider: 'openai',
            
            // Project management
            currentProperty: 'default',
            properties: [],
            generatedSpaces: [],
            
            // Chat state
            chatState: {
                mode: 'inspo', // 'inspo' | 'edit'
                messages: [],
                editHistory: [],
                currentEditIndex: 0,
                isGenerating: false,
                maxMessages: 50,
                maxEditHistory: 20
            },
            
            // Performance optimization
            requestCache: new Map(),
            CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
            imageObserver: null
        };
        
        this.listeners = new Map();
        this.loadFromStorage();
    }
    
    // Get state value
    get(key) {
        return key.split('.').reduce((obj, k) => obj?.[k], this.state);
    }
    
    // Set state value
    set(key, value) {
        const keys = key.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((obj, k) => obj[k] = obj[k] || {}, this.state);
        target[lastKey] = value;
        this.notifyListeners(key, value);
    }
    
    // Update multiple state values
    update(updates) {
        Object.keys(updates).forEach(key => {
            this.set(key, updates[key]);
        });
    }
    
    // Subscribe to state changes
    subscribe(key, callback) {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, new Set());
        }
        this.listeners.get(key).add(callback);
        
        // Return unsubscribe function
        return () => {
            this.listeners.get(key)?.delete(callback);
        };
    }
    
    // Notify listeners of state changes
    notifyListeners(key, value) {
        this.listeners.get(key)?.forEach(callback => {
            try {
                callback(value, key);
            } catch (error) {
                console.error('State listener error:', error);
            }
        });
    }
    
    // Load state from localStorage
    loadFromStorage() {
        try {
            const storedProperties = localStorage.getItem('roomDecoratorProperties');
            if (storedProperties) {
                this.state.properties = JSON.parse(storedProperties);
            }
            
            const storedSpaces = localStorage.getItem('generatedSpaces');
            if (storedSpaces) {
                this.state.generatedSpaces = JSON.parse(storedSpaces);
            }
            
            const storedOpenAIKey = localStorage.getItem('openai_api_key');
            if (storedOpenAIKey) {
                this.state.openaiApiKey = storedOpenAIKey;
            }
            
            const storedGeminiKey = localStorage.getItem('gemini_api_key');
            if (storedGeminiKey) {
                this.state.geminiApiKey = storedGeminiKey;
            }
            
            const storedOrgId = localStorage.getItem('openai_org_id');
            if (storedOrgId) {
                this.state.organizationId = storedOrgId;
            }
        } catch (error) {
            console.error('Error loading state from storage:', error);
        }
    }
    
    // Save state to localStorage
    saveToStorage() {
        try {
            localStorage.setItem('roomDecoratorProperties', JSON.stringify(this.state.properties));
            localStorage.setItem('generatedSpaces', JSON.stringify(this.state.generatedSpaces));
            
            if (this.state.openaiApiKey) {
                localStorage.setItem('openai_api_key', this.state.openaiApiKey);
            }
            
            if (this.state.geminiApiKey) {
                localStorage.setItem('gemini_api_key', this.state.geminiApiKey);
            }
            
            if (this.state.organizationId) {
                localStorage.setItem('openai_org_id', this.state.organizationId);
            }
        } catch (error) {
            console.error('Error saving state to storage:', error);
            
            // If quota exceeded, try to clear old data and save again
            if (error.name === 'QuotaExceededError') {
                console.warn('localStorage quota exceeded, attempting to clear old data...');
                try {
                    // Clear old generated spaces (keep only last 10)
                    const spaces = this.state.generatedSpaces;
                    if (spaces.length > 10) {
                        this.state.generatedSpaces = spaces.slice(0, 10);
                        localStorage.setItem('generatedSpaces', JSON.stringify(this.state.generatedSpaces));
                        console.log('Cleared old spaces, kept only last 10');
                    }
                } catch (retryError) {
                    console.error('Failed to save even after clearing old data:', retryError);
                    alert('Storage is full. Please clear some data or use a different browser.');
                }
            }
        }
    }
    
    // Add message to chat with memory management
    addMessage(sender, content, type = 'text') {
        const message = {
            id: Date.now().toString(),
            sender,
            content,
            type,
            timestamp: new Date().toISOString()
        };
        
        this.state.chatState.messages.push(message);
        
        // Enforce memory limit
        if (this.state.chatState.messages.length > this.state.chatState.maxMessages) {
            const removedMessages = this.state.chatState.messages.splice(
                0, 
                this.state.chatState.messages.length - this.state.chatState.maxMessages
            );
            // Clean up DOM elements for removed messages
            removedMessages.forEach(msg => {
                $(`#message-${msg.id}`).remove();
            });
        }
        
        this.notifyListeners('chatState.messages', this.state.chatState.messages);
    }
    
    // Add edit to history with memory management
    addEdit(editData) {
        this.state.chatState.editHistory.push(editData);
        
        // Enforce memory limit
        if (this.state.chatState.editHistory.length > this.state.chatState.maxEditHistory) {
            this.state.chatState.editHistory.splice(
                0, 
                this.state.chatState.editHistory.length - this.state.chatState.maxEditHistory
            );
        }
        
        this.state.chatState.currentEditIndex = this.state.chatState.editHistory.length - 1;
        this.notifyListeners('chatState.editHistory', this.state.chatState.editHistory);
    }
    
    // Clear chat
    clearChat() {
        this.state.chatState.messages = [];
        this.notifyListeners('chatState.messages', this.state.chatState.messages);
    }
    
    // Clear all data
    clearAll() {
        // Reset to initial state
        this.state = {
            // Image state
            uploadedImage: null,
            uploadedImageFile: null,
            selectedImage: null,
            originalImage: null,
            selectedRoomType: 'living room',
            chatSelectedMode: 'inspo',
            
            // API configuration
            openaiApiKey: '',
            geminiApiKey: '',
            organizationId: '',
            currentProvider: 'openai',
            
            // Project management
            currentProperty: 'default',
            properties: [],
            generatedSpaces: [],
            
            // Chat state
            chatState: {
                mode: 'inspo', // 'inspo' | 'edit'
                messages: [],
                editHistory: [],
                currentEditIndex: 0,
                isGenerating: false,
                maxMessages: 50,
                maxEditHistory: 20
            },
            
            // Performance optimization
            requestCache: new Map(),
            CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
            imageObserver: null
        };
        
        // Clear localStorage
        localStorage.clear();
        
        // Notify all listeners of the reset
        this.notifyListeners('*', this.state);
    }
    
    // Switch chat mode
    switchChatMode(mode) {
        this.state.chatState.mode = mode;
        this.notifyListeners('chatState.mode', mode);
    }
    
    // Get current API key
    getCurrentApiKey() {
        return this.state.currentProvider === 'openai' ? 
            this.state.openaiApiKey : this.state.geminiApiKey;
    }
    
    // Cache management
    setCache(key, value) {
        this.state.requestCache.set(key, {
            value,
            timestamp: Date.now()
        });
    }
    
    getCache(key) {
        const cached = this.state.requestCache.get(key);
        if (cached && Date.now() - cached.timestamp < this.state.CACHE_DURATION) {
            return cached.value;
        }
        this.state.requestCache.delete(key);
        return null;
    }
    
    // Memory cleanup
    performMemoryCleanup() {
        // Clean up old messages
        if (this.state.chatState.messages.length > this.state.chatState.maxMessages) {
            const excessMessages = this.state.chatState.messages.splice(
                0, 
                this.state.chatState.messages.length - this.state.chatState.maxMessages
            );
            excessMessages.forEach(msg => {
                $(`#message-${msg.id}`).remove();
            });
        }
        
        // Clean up old edit history
        if (this.state.chatState.editHistory.length > this.state.chatState.maxEditHistory) {
            this.state.chatState.editHistory.splice(
                0, 
                this.state.chatState.editHistory.length - this.state.chatState.maxEditHistory
            );
        }
        
        // Clean up expired cache entries
        const now = Date.now();
        for (const [key, cached] of this.state.requestCache.entries()) {
            if (now - cached.timestamp > this.state.CACHE_DURATION) {
                this.state.requestCache.delete(key);
            }
        }
        
        // Force garbage collection hint
        if (window.gc) {
            window.gc();
        }
    }
}

// Create global state manager instance
window.stateManager = new StateManager();
