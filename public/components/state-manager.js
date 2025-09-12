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
            
            // API configuration (now handled by backend)
            currentProvider: 'openai',
            backendStatus: {
                openai: { configured: false, status: 'not_configured' },
                gemini: { configured: false, status: 'not_configured' }
            },
            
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
        this.checkBackendStatus();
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
    
    // Subscribe to state changes
    subscribe(key, callback) {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, []);
        }
        this.listeners.get(key).push(callback);
    }
    
    // Unsubscribe from state changes
    unsubscribe(key, callback) {
        if (this.listeners.has(key)) {
            const callbacks = this.listeners.get(key);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }
    
    // Notify listeners of state changes
    notifyListeners(key, value) {
        if (this.listeners.has(key)) {
            this.listeners.get(key).forEach(callback => {
                try {
                    callback(value);
                } catch (error) {
                    console.error('Error in state listener:', error);
                }
            });
        }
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
            
            const storedProvider = localStorage.getItem('currentProvider');
            if (storedProvider) {
                this.state.currentProvider = storedProvider;
            }
            
            const storedRoomType = localStorage.getItem('selectedRoomType');
            if (storedRoomType) {
                this.state.selectedRoomType = storedRoomType;
            }
            
            const storedChatMode = localStorage.getItem('chatSelectedMode');
            if (storedChatMode) {
                this.state.chatSelectedMode = storedChatMode;
            }
        } catch (error) {
            console.error('Error loading from storage:', error);
        }
    }
    
    // Save state to localStorage (excluding generatedSpaces - now stored in backend)
    saveToStorage() {
        try {
            localStorage.setItem('roomDecoratorProperties', JSON.stringify(this.state.properties));
            // Don't save generatedSpaces to localStorage - they're stored in backend database
            localStorage.setItem('currentProvider', this.state.currentProvider);
            localStorage.setItem('selectedRoomType', this.state.selectedRoomType);
            localStorage.setItem('chatSelectedMode', this.state.chatSelectedMode);
        } catch (error) {
            console.error('Error saving to storage:', error);
        }
    }
    
    // Check backend status
    async checkBackendStatus() {
        try {
            const response = await fetch('/api/status');
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    this.set('backendStatus', data.data.services);
                }
            }
        } catch (error) {
            console.error('Error checking backend status:', error);
        }
    }
    
    // Get current API provider status
    getCurrentProviderStatus() {
        const provider = this.state.currentProvider;
        return this.state.backendStatus[provider] || { configured: false, status: 'not_configured' };
    }
    
    // Check if current provider is available
    isCurrentProviderAvailable() {
        const status = this.getCurrentProviderStatus();
        return status.configured && status.status === 'connected';
    }
    
    // Get available providers
    getAvailableProviders() {
        const providers = [];
        if (this.state.backendStatus.openai.configured && this.state.backendStatus.openai.status === 'connected') {
            providers.push('openai');
        }
        if (this.state.backendStatus.gemini.configured && this.state.backendStatus.gemini.status === 'connected') {
            providers.push('gemini');
        }
        return providers;
    }
    
    // Switch provider
    switchProvider(provider) {
        if (['openai', 'gemini'].includes(provider)) {
            this.set('currentProvider', provider);
            this.saveToStorage();
        }
    }
    
    // Add message to chat
    addMessage(sender, content) {
        const messages = this.get('chatState.messages') || [];
        messages.push({
            sender,
            content,
            timestamp: new Date().toISOString()
        });
        
        // Limit message history
        const maxMessages = this.get('chatState.maxMessages') || 50;
        if (messages.length > maxMessages) {
            messages.splice(0, messages.length - maxMessages);
        }
        
        this.set('chatState.messages', messages);
    }
    
    // Switch chat mode
    switchChatMode(mode) {
        if (['inspo', 'edit'].includes(mode)) {
            this.set('chatState.mode', mode);
            this.set('chatSelectedMode', mode);
            this.saveToStorage();
        }
    }
    
    // Add generated space
    addGeneratedSpace(space) {
        const spaces = this.get('generatedSpaces') || [];
        spaces.unshift(space);
        this.set('generatedSpaces', spaces);
        this.saveToStorage();
    }
    
    // Add property
    addProperty(property) {
        const properties = this.get('properties') || [];
        properties.unshift(property);
        this.set('properties', properties);
        this.saveToStorage();
    }
    
    // Update property
    updateProperty(propertyId, updates) {
        const properties = this.get('properties') || [];
        const index = properties.findIndex(p => p.id === propertyId);
        if (index !== -1) {
            properties[index] = { ...properties[index], ...updates };
            this.set('properties', properties);
            this.saveToStorage();
        }
    }
    
    // Remove property
    removeProperty(propertyId) {
        const properties = this.get('properties') || [];
        const filtered = properties.filter(p => p.id !== propertyId);
        this.set('properties', filtered);
        this.saveToStorage();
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
        if (cached && (Date.now() - cached.timestamp) < this.state.CACHE_DURATION) {
            return cached.value;
        }
        return null;
    }
    
    // Clear cache
    clearCache() {
        this.state.requestCache.clear();
    }
    
    // Memory cleanup
    performMemoryCleanup() {
        // Clear old cache entries
        const now = Date.now();
        for (const [key, cached] of this.state.requestCache.entries()) {
            if (now - cached.timestamp > this.state.CACHE_DURATION) {
                this.state.requestCache.delete(key);
            }
        }
        
        // Limit message history
        const messages = this.get('chatState.messages') || [];
        const maxMessages = this.get('chatState.maxMessages') || 50;
        if (messages.length > maxMessages) {
            this.set('chatState.messages', messages.slice(-maxMessages));
        }
        
        // Limit edit history
        const editHistory = this.get('chatState.editHistory') || [];
        const maxEditHistory = this.get('chatState.maxEditHistory') || 20;
        if (editHistory.length > maxEditHistory) {
            this.set('chatState.editHistory', editHistory.slice(-maxEditHistory));
        }
    }
    
    // Reset state
    reset() {
        this.state = {
            // Image state
            uploadedImage: null,
            uploadedImageFile: null,
            selectedImage: null,
            originalImage: null,
            selectedRoomType: 'living room',
            chatSelectedMode: 'inspo',
            
            // API configuration
            currentProvider: 'openai',
            backendStatus: {
                openai: { configured: false, status: 'not_configured' },
                gemini: { configured: false, status: 'not_configured' }
            },
            
            // Project management
            currentProperty: 'default',
            properties: [],
            generatedSpaces: [],
            
            // Chat state
            chatState: {
                mode: 'inspo',
                messages: [],
                editHistory: [],
                currentEditIndex: 0,
                isGenerating: false,
                maxMessages: 50,
                maxEditHistory: 20
            },
            
            // Performance optimization
            requestCache: new Map(),
            CACHE_DURATION: 5 * 60 * 1000,
            imageObserver: null
        };
        
        this.saveToStorage();
        this.checkBackendStatus();
    }
}

// Create global instance
window.stateManager = new StateManager();