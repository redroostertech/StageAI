/**
 * Chat Interface Component - Handles all chat-related functionality
 */
class ChatInterface {
    constructor(stateManager) {
        this.state = stateManager;
        this.messageTimeout = null;
        this.setupEventListeners();
    }
    
    // Setup event listeners
    setupEventListeners() {
        // Send message
        $('#sendMessageBtn').on('click', () => this.sendMessage());
        $('#chatInput').on('keypress', (e) => {
            if (e.which === 13) { // Enter key
                this.sendMessage();
            }
        });
        
        // Mode switching
        $('#inspoModeBtn').on('click', () => this.switchMode('inspo'));
        $('#editModeBtn').on('click', () => this.switchMode('edit'));
        
        // Special commands
        $('#generatePromptBtn').on('click', () => {
            $('#chatInput').val('/generate-prompt ');
            $('#chatInput').focus();
        });
        
        $('#clearChatBtn').on('click', () => this.clearChat());
        $('#exportChatBtn').on('click', () => this.exportChat());
        $('#saveChatBtn').on('click', () => this.saveConversation());
        
        // Setup keyboard shortcuts
        this.setupKeyboardShortcuts();
        
        // Subscribe to state changes
        this.state.subscribe('chatState.messages', (messages) => this.renderMessages());
        this.state.subscribe('chatState.mode', (mode) => this.updateModeUI(mode));
    }
    
    // Send message with debouncing
    sendMessage() {
        const input = $('#chatInput');
        const message = input.val().trim();
        
        if (!message) return;
        
        // Clear any pending timeout
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
        
        // Debounce message sending by 300ms
        this.messageTimeout = setTimeout(() => {
            this.processMessage(message);
        }, 300);
    }
    
    // Process message (actual sending logic)
    processMessage(message) {
        // Clear input
        $('#chatInput').val('');
        
        // Add user message - only add room type prefix for edit mode
        const currentMode = this.state.get('chatState.mode') || 'inspo';
        if (currentMode === 'edit') {
            const selectedRoomType = this.state.get('chatSelectedRoomType') || this.state.get('selectedRoomType') || 'living room';
            const roomTypeMessage = `Transform this ${selectedRoomType} into: ${message}`;
            this.state.addMessage('user', roomTypeMessage);
        } else {
            // For inspo mode, use the original message
            this.state.addMessage('user', message);
        }
        
        // Handle special commands
        if (message.startsWith('/generate-prompt')) {
            this.handleGeneratePromptCommand(message);
            return;
        }
        
        // Auto-switch mode based on user intent
        const modeSwitched = this.autoSwitchModeIfNeeded(message);
        
        // Process message based on current mode
        const messageMode = this.state.get('chatState.mode');
        if (messageMode === 'inspo') {
            this.handleInspoMessage(message);
        } else if (messageMode === 'edit') {
            this.handleEditMessage(message);
        }
    }
    
    // Switch chat mode
    switchMode(mode) {
        this.state.switchChatMode(mode);
        this.addMessage('system', `Switched to ${mode === 'inspo' ? 'Inspiration' : 'Edit'} mode`);
    }
    
    // Update mode UI
    updateModeUI(mode) {
        if (mode === 'inspo') {
            $('#inspoModeBtn').removeClass('inactive').addClass('active');
            $('#editModeBtn').removeClass('active').addClass('inactive');
        } else {
            $('#editModeBtn').removeClass('inactive').addClass('active');
            $('#inspoModeBtn').removeClass('active').addClass('inactive');
        }
    }
    
    // Intelligent mode detection
    detectUserIntent(message) {
        const lowerMessage = message.toLowerCase();
        
        const editKeywords = [
            'change', 'modify', 'edit', 'update', 'fix', 'adjust', 'remove', 'add',
            'generate', 'create', 'make', 'design', 'decorate', 'furnish', 'style',
            'color', 'furniture', 'lighting', 'wall', 'floor', 'window', 'door'
        ];
        
        const inspoKeywords = [
            'idea', 'suggest', 'recommend', 'inspire', 'style', 'theme', 'mood',
            'feel', 'look', 'vibe', 'aesthetic', 'trend', 'modern', 'classic',
            'what', 'how', 'why', 'explain', 'tell me', 'show me'
        ];
        
        const declineKeywords = [
            'no', 'not', 'don\'t', 'dislike', 'hate', 'wrong', 'bad', 'ugly',
            'remove', 'delete', 'undo', 'revert', 'back', 'previous'
        ];
        
        const editScore = editKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
        const inspoScore = inspoKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
        const declineScore = declineKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
        
        if (declineScore > 0 && this.state.get('chatState.mode') === 'edit') {
            return { suggestedMode: 'inspo', confidence: 'high', reason: 'User declined edit' };
        }
        
        if (editScore > inspoScore && editScore > 0) {
            return { suggestedMode: 'edit', confidence: editScore > 2 ? 'high' : 'medium', reason: 'Edit keywords detected' };
        }
        
        if (inspoScore > editScore && inspoScore > 0) {
            return { suggestedMode: 'inspo', confidence: inspoScore > 2 ? 'high' : 'medium', reason: 'Inspiration keywords detected' };
        }
        
        return { suggestedMode: null, confidence: 'low', reason: 'Unclear intent' };
    }
    
    // Auto-switch mode based on user intent
    autoSwitchModeIfNeeded(message) {
        const intent = this.detectUserIntent(message);
        
        if (intent.suggestedMode && intent.suggestedMode !== this.state.get('chatState.mode') && intent.confidence === 'high') {
            this.switchMode(intent.suggestedMode);
            this.addMessage('system', `I've switched to ${intent.suggestedMode === 'inspo' ? 'Inspiration' : 'Edit'} mode based on your request. ${intent.reason}.`);
            return true;
        }
        
        return false;
    }
    
    // Handle inspiration mode messages
    async handleInspoMessage(message) {
        try {
            this.showTypingIndicator();
            const response = await this.callGeminiChat(message, 'inspo');
            this.hideTypingIndicator();
            this.addMessage('ai', response);
        } catch (error) {
            this.hideTypingIndicator();
            console.error('Error in inspiration mode:', error);
            this.addMessage('ai', 'Sorry, I encountered an error processing your inspiration request. Please try again.');
        }
    }
    
    // Handle edit mode messages
    async handleEditMessage(message) {
        try {
            if (this.isImageGenerationRequest(message)) {
                this.addMessage('user', message);
                await this.generateImageFromChat(message);
                return;
            }
            
            this.showTypingIndicator();
            const response = await this.callGeminiChat(message, 'edit');
            this.hideTypingIndicator();
            this.addMessage('ai', response);
            
            if (this.shouldGenerateImage(response)) {
                this.addMessage('system', 'Would you like me to generate a new variation based on your request?');
            }
        } catch (error) {
            this.hideTypingIndicator();
            console.error('Error in edit mode:', error);
            this.addMessage('ai', 'Sorry, I encountered an error processing your edit request. Please try again.');
        }
    }
    
    // Check if message is a direct image generation request
    isImageGenerationRequest(message) {
        const generationKeywords = [
            'generate', 'create', 'make', 'design', 'add', 'change', 'modify', 
            'update', 'edit', 'transform', 'decorate', 'furnish', 'style'
        ];
        
        const lowerMessage = message.toLowerCase();
        return generationKeywords.some(keyword => lowerMessage.includes(keyword)) && 
               (lowerMessage.includes('room') || lowerMessage.includes('space') || lowerMessage.includes('image'));
    }
    
    // Check if response suggests generating an image
    shouldGenerateImage(response) {
        const generateKeywords = ['generate', 'create', 'make', 'design', 'variation', 'new image', 'edit the image'];
        return generateKeywords.some(keyword => response.toLowerCase().includes(keyword));
    }
    
    // Call Gemini chat API
    async callGeminiChat(message, mode) {
        const geminiApiKey = this.state.get('geminiApiKey');
        if (!geminiApiKey) {
            throw new Error('Gemini API key is required for chat functionality');
        }
        
        // Check cache first
        const cacheKey = `chat_${mode}_${message}`;
        const cached = this.state.getCache(cacheKey);
        if (cached) {
            return cached;
        }
        
        const context = this.buildChatContext(mode);
        const sanitizedMessage = this.sanitizeInput(message);
        
        const requestBody = {
            contents: [{
                parts: [{ text: `${context}\n\nUser message: ${sanitizedMessage}` }]
            }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1024,
                topP: 0.8,
                topK: 40
            }
        };
        
        try {
            const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
                method: 'POST',
                headers: {
                    'X-goog-api-key': geminiApiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Gemini chat failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
            }
            
            const data = await response.json();
            
            if (!data.candidates || data.candidates.length === 0) {
                throw new Error('No response from Gemini');
            }
            
            const result = data.candidates[0].content.parts[0].text;
            
            // Cache the result
            this.state.setCache(cacheKey, result);
            
            return result;
            
        } catch (error) {
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('Network error: Please check your internet connection');
            } else if (error.message.includes('429')) {
                throw new Error('Rate limit exceeded: Please wait a moment before trying again');
            } else if (error.message.includes('401')) {
                throw new Error('API key invalid: Please check your Gemini API key in settings');
            } else if (error.message.includes('403')) {
                throw new Error('API access denied: Please check your API key permissions');
            } else {
                throw error;
            }
        }
    }
    
    // Build context for chat
    buildChatContext(mode) {
        let context = `You are an AI interior design assistant. You are currently in ${mode === 'inspo' ? 'inspiration' : 'edit'} mode.`;
        
        if (mode === 'inspo') {
            context += ` In inspiration mode, help users explore design ideas, discuss styles, colors, furniture, lighting, and brainstorm concepts. Be creative and inspiring.`;
        } else {
            context += ` In edit mode, help users make specific changes to their room designs, generate new variations, and refine existing designs. Be practical and solution-focused.`;
        }
        
        const selectedImage = this.state.get('selectedImage');
        if (selectedImage) {
            context += `\n\nCurrent selected image description: "${selectedImage.prompt}"`;
        }
        
        const originalImage = this.state.get('originalImage');
        if (originalImage) {
            context += `\n\nOriginal image context: This is the starting point for the design.`;
        }
        
        const messages = this.state.get('chatState.messages');
        if (messages && messages.length > 1) {
            const recentMessages = messages.slice(-6);
            context += `\n\nRecent conversation:\n`;
            recentMessages.forEach(msg => {
                if (msg.sender === 'user') {
                    context += `User: ${msg.content}\n`;
                } else if (msg.sender === 'ai') {
                    const truncatedContent = msg.content.length > 200 ? 
                        msg.content.substring(0, 200) + '...' : msg.content;
                    context += `Assistant: ${truncatedContent}\n`;
                }
            });
        }
        
        return context;
    }
    
    // Sanitize user input
    sanitizeInput(input) {
        if (!input || typeof input !== 'string') {
            return '';
        }
        
        return input
            .replace(/[<>]/g, '')
            .replace(/javascript:/gi, '')
            .replace(/on\w+=/gi, '')
            .trim()
            .substring(0, 1000);
    }
    
    // Show typing indicator
    showTypingIndicator() {
        this.hideTypingIndicator();
        
        const typingHtml = `
            <div id="typingIndicator" class="typing-indicator flex">
                <div class="message-bubble ai">
                    <div class="flex items-center space-x-2">
                        <div class="typing-dots">
                            <div class="typing-dot"></div>
                            <div class="typing-dot"></div>
                            <div class="typing-dot"></div>
                        </div>
                        <span class="text-sm text-gray-500">AI is thinking...</span>
                    </div>
                </div>
            </div>
        `;
        $('#chatMessages').append(typingHtml);
        this.scrollToBottom();
    }
    
    // Hide typing indicator
    hideTypingIndicator() {
        $('#typingIndicator').remove();
    }
    
    // Render messages
    renderMessages() {
        const messages = this.state.get('chatState.messages');
        const container = $('#chatMessages');
        
        // Only render new messages to avoid re-rendering everything
        const existingMessageIds = container.find('[id^="message-"]').map((i, el) => el.id).get();
        const newMessages = messages.filter(msg => !existingMessageIds.includes(`message-${msg.id}`));
        
        newMessages.forEach(message => {
            this.renderMessage(message);
        });
        
        this.scrollToBottom();
    }
    
    // Simple markdown parser for system messages
    parseMarkdown(text) {
        return text
            // Bold text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            // Italic text
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            // Code blocks
            .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1 py-0.5 rounded text-xs font-mono">$1</code>')
            // Line breaks
            .replace(/\n/g, '<br>')
            // Links
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-600 hover:text-blue-800 underline" target="_blank">$1</a>');
    }

    // Render individual message
    renderMessage(message) {
        // Determine message styling based on sender
        let messageClass, bubbleClass, contentClass;
        
        if (message.sender === 'user') {
            messageClass = 'user';
            bubbleClass = 'user';
            contentClass = 'text-sm';
        } else if (message.sender === 'system') {
            messageClass = 'system';
            bubbleClass = 'system';
            contentClass = 'text-sm text-gray-600';
        } else {
            messageClass = 'ai';
            bubbleClass = 'ai';
            contentClass = 'text-sm';
        }
        
        // Parse content for system messages (markdown support)
        const content = message.sender === 'system' ? this.parseMarkdown(message.content) : message.content;
        
        const messageHtml = `
            <div id="message-${message.id}" class="chat-message ${messageClass} group flex">
                <div class="message-bubble ${bubbleClass}">
                    <div class="${contentClass}">${content}</div>
                    <div class="flex items-center justify-between mt-1">
                        <div class="message-timestamp">${new Date(message.timestamp).toLocaleTimeString()}</div>
                        ${message.sender === 'ai' ? `
                            <div class="message-reactions">
                                <button onclick="chatInterface.reactToMessage('${message.id}', 'like')" class="reaction-button" title="Like">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"></path>
                                    </svg>
                                </button>
                                <button onclick="chatInterface.reactToMessage('${message.id}', 'dislike')" class="reaction-button" title="Dislike">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.737 3h4.018c.163 0 .326.02.485.06L17 4m-7 10v2a2 2 0 002 2h.096c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5"></path>
                                    </svg>
                                </button>
                                <button onclick="chatInterface.reactToMessage('${message.id}', 'love')" class="reaction-button" title="Love">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                                    </svg>
                                </button>
                            </div>
                        ` : ''}
                    </div>
                    ${message.reactions ? `<div class="mt-1 text-xs">${Object.entries(message.reactions).map(([reaction, count]) => `${reaction} ${count}`).join(' ')}</div>` : ''}
                </div>
            </div>
        `;
        
        $('#chatMessages').append(messageHtml);
    }
    
    // React to message
    reactToMessage(messageId, emoji) {
        const messages = this.state.get('chatState.messages');
        const message = messages.find(msg => msg.id === messageId);
        
        if (message) {
            if (!message.reactions) {
                message.reactions = {};
            }
            message.reactions[emoji] = (message.reactions[emoji] || 0) + 1;
            
            // Re-render the message
            $(`#message-${messageId}`).remove();
            this.renderMessage(message);
        }
    }
    
    // Scroll to bottom of chat
    scrollToBottom() {
        const container = $('#chatMessages')[0];
        if (container) {
            const isNearBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 100;
            if (isNearBottom) {
                container.scrollTop = container.scrollHeight;
            }
        }
    }
    
    // Clear chat
    clearChat() {
        this.state.clearChat();
        $('#chatMessages').empty();
        this.addMessage('system', 'Chat cleared. How can I help you with your design?');
    }
    
    // Export chat
    exportChat() {
        const chatData = {
            exportedAt: new Date().toISOString(),
            mode: this.state.get('chatState.mode'),
            messages: this.state.get('chatState.messages'),
            selectedImage: this.state.get('selectedImage'),
            originalImage: this.state.get('originalImage'),
            editHistory: this.state.get('chatState.editHistory')
        };
        
        const dataStr = JSON.stringify(chatData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `chat-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.addMessage('system', 'Chat conversation exported successfully!');
    }
    
    // Save conversation
    saveConversation() {
        const conversationData = {
            id: Date.now().toString(),
            savedAt: new Date().toISOString(),
            mode: this.state.get('chatState.mode'),
            messages: this.state.get('chatState.messages').slice(-20),
            selectedImage: this.state.get('selectedImage'),
            originalImage: this.state.get('originalImage'),
            editHistory: this.state.get('chatState.editHistory')
        };
        
        const savedConversations = JSON.parse(localStorage.getItem('savedConversations') || '[]');
        savedConversations.unshift(conversationData);
        
        if (savedConversations.length > 10) {
            savedConversations.splice(10);
        }
        
        localStorage.setItem('savedConversations', JSON.stringify(savedConversations));
        this.addMessage('system', 'Conversation saved successfully!');
    }
    
    // Handle generate prompt command
    handleGeneratePromptCommand(message) {
        const prompt = message.replace('/generate-prompt', '').trim();
        if (prompt) {
            this.addMessage('ai', `Here's a refined prompt for your image generation: "${prompt}". Would you like me to generate a new variation using this prompt?`);
        } else {
            this.addMessage('ai', 'Please provide a description after /generate-prompt to create a refined prompt for image generation.');
        }
    }
    
    // Generate image from chat
    async generateImageFromChat(prompt) {
        if (!this.state.get('selectedImage')) {
            this.addMessage('ai', 'Please select an image first before generating variations.');
            return;
        }
        
        const apiKey = this.state.getCurrentApiKey();
        if (!apiKey) {
            this.addMessage('ai', 'API key is required for image generation. Please check your settings.');
            return;
        }
        
        try {
            this.addMessage('system', '**Generating new image variation...**');
            
            const selectedImage = this.state.get('selectedImage');
            const originalImage = this.state.get('originalImage');
            
            // Determine which API to use based on current provider
            const currentProvider = this.state.get('selectedProvider') || 'openai';
            
            if (currentProvider === 'gemini') {
                await this.generateImageWithGemini(prompt, selectedImage, originalImage, apiKey);
            } else {
                // For OpenAI, we can only do text-to-image, so we'll use the prompt as-is
                await this.generateImageWithOpenAI(prompt, apiKey);
            }
            
        } catch (error) {
            console.error('Error generating image from chat:', error);
            this.addMessage('ai', 'Sorry, I encountered an error generating the new variation. Please try again.');
        }
    }
    
    // Generate image with Gemini (supports image editing)
    async generateImageWithGemini(prompt, selectedImage, originalImage, apiKey) {
        try {
            // Use the original image for editing context
            const baseImage = originalImage?.url || selectedImage?.url;
            
            if (!baseImage) {
                this.addMessage('ai', 'No base image available for editing. Please select an image first.');
                return;
            }
            
            // Convert base64 data URL to base64 string
            const base64Data = baseImage.includes('data:') ? baseImage.split(',')[1] : baseImage;
            
            const requestBody = {
                contents: [
                    {
                        parts: [
                            { text: prompt },
                            {
                                inlineData: {
                                    mimeType: "image/jpeg",
                                    data: base64Data
                                }
                            }
                        ]
                    }
                ]
            };
            
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Gemini image generation failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
            }
            
            const data = await response.json();
            
            if (data.candidates && data.candidates[0] && data.candidates[0].content.parts) {
                for (const part of data.candidates[0].content.parts) {
                    if (part.inlineData) {
                        // Create new image URL from generated data
                        const newImageUrl = `data:image/jpeg;base64,${part.inlineData.data}`;
                        
                        // Create new selected image
                        const newSelectedImage = {
                            url: newImageUrl,
                            prompt: prompt,
                            variationIndex: -1,
                            selectedAt: new Date().toISOString()
                        };
                        
                        // Update state with new image
                        this.state.set('selectedImage', newSelectedImage);
                        
                        // Update the comparison view
                        if (window.imageComparison) {
                            window.imageComparison.updateComparisonImages();
                        }
                        
                        this.addMessage('ai', '**New image variation generated successfully!** The image has been updated in the comparison view.');
                        return;
                    }
                }
            }
            
            this.addMessage('ai', 'No image was generated. Please try a different prompt.');
            
        } catch (error) {
            console.error('Error with Gemini image generation:', error);
            this.addMessage('ai', `**Error generating image with Gemini:** ${error.message}`);
        }
    }
    
    // Generate image with OpenAI (text-to-image only)
    async generateImageWithOpenAI(prompt, apiKey) {
        try {
            const response = await fetch('https://api.openai.com/v1/images/generations', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'dall-e-3',
                    prompt: prompt,
                    n: 1,
                    size: '1024x1024',
                    quality: 'standard'
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`OpenAI image generation failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
            }
            
            const data = await response.json();
            
            if (data.data && data.data[0] && data.data[0].url) {
                // Create new selected image
                const newSelectedImage = {
                    url: data.data[0].url,
                    prompt: prompt,
                    variationIndex: -1,
                    selectedAt: new Date().toISOString()
                };
                
                // Update state with new image
                this.state.set('selectedImage', newSelectedImage);
                
                // Update the comparison view
                if (window.imageComparison) {
                    window.imageComparison.updateComparisonImages();
                }
                
                this.addMessage('ai', '**New image generated successfully!** The image has been updated in the comparison view.');
            } else {
                this.addMessage('ai', 'No image was generated. Please try a different prompt.');
            }
            
        } catch (error) {
            console.error('Error with OpenAI image generation:', error);
            this.addMessage('ai', `**Error generating image with OpenAI:** ${error.message}`);
        }
    }
    
    // Setup keyboard shortcuts
    setupKeyboardShortcuts() {
        $(document).on('keydown', (e) => {
            if ($(e.target).is('input, textarea')) {
                return;
            }
            
            if (e.key === 'Escape') {
                // Close modals
                $('.modal').addClass('hidden');
            }
            
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                if ($('#saveChatBtn').is(':visible')) {
                    this.saveConversation();
                }
            }
            
            if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
                e.preventDefault();
                if ($('#exportChatBtn').is(':visible')) {
                    this.exportChat();
                }
            }
            
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                if ($('#clearChatBtn').is(':visible')) {
                    this.clearChat();
                }
            }
            
            if (e.key === '1' && !e.ctrlKey && !e.metaKey) {
                if ($('#inspoModeBtn').is(':visible')) {
                    this.switchMode('inspo');
                }
            }
            
            if (e.key === '2' && !e.ctrlKey && !e.metaKey) {
                if ($('#editModeBtn').is(':visible')) {
                    this.switchMode('edit');
                }
            }
            
            if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
                if ($('#chatInput').is(':visible')) {
                    e.preventDefault();
                    $('#chatInput').focus();
                    $('#chatInput').val('/');
                }
            }
        });
    }
    
    // Add message helper
    addMessage(sender, content, type = 'text') {
        this.state.addMessage(sender, content, type);
    }
}

// Make ChatInterface globally available
window.ChatInterface = ChatInterface;
