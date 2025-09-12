/**
 * Mode Manager Component - Handles mode switching and intelligent detection
 */
class ModeManager {
    constructor(stateManager) {
        this.state = stateManager;
        this.setupEventListeners();
    }
    
    // Setup event listeners
    setupEventListeners() {
        // Subscribe to mode changes
        this.state.subscribe('chatState.mode', (mode) => this.updateModeUI(mode));
    }
    
    // Switch mode
    switchMode(mode) {
        if (mode === 'inspo' || mode === 'edit') {
            this.state.switchChatMode(mode);
            this.state.addMessage('system', `Switched to ${mode === 'inspo' ? 'Inspiration' : 'Edit'} mode`);
        }
    }
    
    // Update mode UI
    updateModeUI(mode) {
        if (mode === 'inspo') {
            $('#inspoModeBtn').removeClass('inactive').addClass('active');
            $('#editModeBtn').removeClass('active').addClass('inactive');
        } else if (mode === 'edit') {
            $('#editModeBtn').removeClass('inactive').addClass('active');
            $('#inspoModeBtn').removeClass('active').addClass('inactive');
        }
    }
    
    // Detect user intent for mode switching
    detectUserIntent(message) {
        const lowerMessage = message.toLowerCase();
        
        // Edit mode indicators
        const editKeywords = [
            'change', 'modify', 'edit', 'update', 'fix', 'adjust', 'remove', 'add',
            'generate', 'create', 'make', 'design', 'decorate', 'furnish', 'style',
            'color', 'furniture', 'lighting', 'wall', 'floor', 'window', 'door'
        ];
        
        // Inspiration mode indicators
        const inspoKeywords = [
            'idea', 'suggest', 'recommend', 'inspire', 'style', 'theme', 'mood',
            'feel', 'look', 'vibe', 'aesthetic', 'trend', 'modern', 'classic',
            'what', 'how', 'why', 'explain', 'tell me', 'show me'
        ];
        
        // Decline/negative indicators
        const declineKeywords = [
            'no', 'not', 'don\'t', 'dislike', 'hate', 'wrong', 'bad', 'ugly',
            'remove', 'delete', 'undo', 'revert', 'back', 'previous'
        ];
        
        const editScore = editKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
        const inspoScore = inspoKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
        const declineScore = declineKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
        
        // Auto-switch logic
        if (declineScore > 0 && this.state.get('chatState.mode') === 'edit') {
            return { 
                suggestedMode: 'inspo', 
                confidence: 'high', 
                reason: 'User declined edit' 
            };
        }
        
        if (editScore > inspoScore && editScore > 0) {
            return { 
                suggestedMode: 'edit', 
                confidence: editScore > 2 ? 'high' : 'medium', 
                reason: 'Edit keywords detected' 
            };
        }
        
        if (inspoScore > editScore && inspoScore > 0) {
            return { 
                suggestedMode: 'inspo', 
                confidence: inspoScore > 2 ? 'high' : 'medium', 
                reason: 'Inspiration keywords detected' 
            };
        }
        
        return { 
            suggestedMode: null, 
            confidence: 'low', 
            reason: 'Unclear intent' 
        };
    }
    
    // Auto-switch mode based on user intent
    autoSwitchModeIfNeeded(message) {
        const intent = this.detectUserIntent(message);
        
        if (intent.suggestedMode && 
            intent.suggestedMode !== this.state.get('chatState.mode') && 
            intent.confidence === 'high') {
            
            this.switchMode(intent.suggestedMode);
            this.state.addMessage('system', 
                `I've switched to ${intent.suggestedMode === 'inspo' ? 'Inspiration' : 'Edit'} mode based on your request. ${intent.reason}.`);
            return true;
        }
        
        return false;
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
        const generateKeywords = [
            'generate', 'create', 'make', 'design', 'variation', 'new image', 'edit the image'
        ];
        return generateKeywords.some(keyword => response.toLowerCase().includes(keyword));
    }
    
    // Get mode-specific context
    getModeContext(mode) {
        if (mode === 'inspo') {
            return {
                description: 'Inspiration mode',
                purpose: 'help users explore design ideas, discuss styles, colors, furniture, lighting, and brainstorm concepts',
                tone: 'creative and inspiring',
                suggestions: [
                    'What style are you going for?',
                    'Tell me about your ideal color scheme',
                    'What mood do you want to create?',
                    'What furniture pieces are you considering?'
                ]
            };
        } else if (mode === 'edit') {
            return {
                description: 'Edit mode',
                purpose: 'help users make specific changes to their room designs, generate new variations, and refine existing designs',
                tone: 'practical and solution-focused',
                suggestions: [
                    'What specific changes would you like?',
                    'Should I adjust the lighting?',
                    'Would you like different furniture?',
                    'What colors should I change?'
                ]
            };
        }
        
        return null;
    }
    
    // Get mode-specific response template
    getResponseTemplate(mode, userMessage) {
        const context = this.getModeContext(mode);
        
        if (!context) {
            return null;
        }
        
        let template = `You are an AI interior design assistant in ${context.description}. `;
        template += `Your purpose is to ${context.purpose}. `;
        template += `Be ${context.tone}. `;
        
        if (mode === 'inspo') {
            template += `Ask questions about their preferences, suggest design concepts, and help them explore different styles and ideas. `;
            template += `You can discuss trends, color theory, furniture placement, lighting design, and overall aesthetics.`;
        } else if (mode === 'edit') {
            template += `Focus on specific, actionable changes they can make to their current design. `;
            template += `You can suggest modifications to furniture, colors, lighting, layout, or decorative elements. `;
            template += `If they want to generate a new variation, offer to do so.`;
        }
        
        return template;
    }
    
    // Handle mode-specific message processing
    async processModeMessage(message, mode) {
        const context = this.getModeContext(mode);
        
        if (!context) {
            throw new Error(`Unknown mode: ${mode}`);
        }
        
        // Add mode-specific context to the message
        const contextualMessage = `${context.description}: ${message}`;
        
        return contextualMessage;
    }
    
    // Get mode statistics
    getModeStats() {
        const messages = this.state.get('chatState.messages');
        const modeCounts = { inspo: 0, edit: 0 };
        
        messages.forEach(msg => {
            if (msg.sender === 'user') {
                const intent = this.detectUserIntent(msg.content);
                if (intent.suggestedMode) {
                    modeCounts[intent.suggestedMode]++;
                }
            }
        });
        
        return {
            totalMessages: messages.length,
            modeCounts,
            currentMode: this.state.get('chatState.mode'),
            modeSwitches: this.getModeSwitchCount()
        };
    }
    
    // Get mode switch count (placeholder for future implementation)
    getModeSwitchCount() {
        // This would track actual mode switches in a real implementation
        return 0;
    }
    
    // Reset mode to default
    resetToDefault() {
        this.switchMode('inspo');
    }
    
    // Get mode help text
    getModeHelp(mode) {
        const context = this.getModeContext(mode);
        
        if (!context) {
            return 'Unknown mode';
        }
        
        let help = `**${context.description}**\n\n`;
        help += `**Purpose:** ${context.purpose}\n\n`;
        help += `**Tone:** ${context.tone}\n\n`;
        help += `**Suggestions:**\n`;
        context.suggestions.forEach(suggestion => {
            help += `- ${suggestion}\n`;
        });
        
        return help;
    }
}

// Create global mode manager instance
window.modeManager = new ModeManager(window.stateManager);
