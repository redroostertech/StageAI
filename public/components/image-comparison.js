/**
 * Image Comparison Component - Handles image selection and comparison view
 */
class ImageComparison {
    constructor(stateManager) {
        this.state = stateManager;
        this.setupEventListeners();
        this.setupChatModeDropdown();
    }
    
    // Setup event listeners
    setupEventListeners() {
        // Subscribe to state changes
        this.state.subscribe('selectedImage', (image) => this.updateSelectedImage(image));
        this.state.subscribe('originalImage', (image) => this.updateOriginalImage(image));
        this.state.subscribe('chatState.editHistory', (history) => this.updateEditHistory(history));
        
        // Close chat sidebar
        $(document).on('click', '#closeChatSidebar', () => {
            this.hideComparisonView();
        });
    }
    
    // Select image
    selectImage(variationIndex, imageUrl, prompt) {
        console.log('Selecting image:', variationIndex, imageUrl, prompt);
        
        const selectedImage = {
            url: imageUrl,
            prompt: prompt,
            variationIndex: variationIndex,
            selectedAt: new Date().toISOString()
        };
        
        this.state.set('selectedImage', selectedImage);
        
        // Store original image if not already set
        if (!this.state.get('originalImage') && this.state.get('uploadedImage')) {
            const originalImage = {
                url: this.state.get('uploadedImage'),
                prompt: 'Original uploaded image',
                uploadedAt: new Date().toISOString()
            };
            this.state.set('originalImage', originalImage);
        }
        
        // Show comparison view
        this.showComparisonView();
        
        // Add selection message to chat
        this.state.addMessage('user', `I've selected this image: "${prompt}"`);
        
        console.log('Image selected, state:', this.state.state);
    }
    
    // Show comparison view
    showComparisonView() {
        // Hide the results section
        $('#resultsSection').addClass('hidden');
        
        // Hide the upload section when entering chat flow
        $('#dropZone').closest('.bg-white').addClass('hidden');
        
        // Hide the prompt section when entering chat flow
        $('#customPrompt').closest('.bg-white').addClass('hidden');
        
        // Hide the Recent Spaces section when entering chat flow
        $('#generatedRoomsList').closest('.bg-white').addClass('hidden');
        
        // Show the chat sidebar
        $('#chatSidebar').removeClass('hidden');
        
        // Create image comparison area in main content if it doesn't exist
        this.createImageComparisonArea();
        
        // Update the images in comparison view
        this.updateComparisonImages();
    }
    
    // Hide comparison view
    hideComparisonView() {
        // Hide the chat sidebar
        $('#chatSidebar').addClass('hidden');
        
        // Remove the image comparison area
        $('#imageComparisonArea').remove();
        
        // Show the main view sections
        $('#dropZone').closest('.bg-white').removeClass('hidden');
        $('#customPrompt').closest('.bg-white').removeClass('hidden');
        $('#generatedRoomsList').closest('.bg-white').removeClass('hidden');
    }
    
    // Create image comparison area in main content
    createImageComparisonArea() {
        // Remove existing comparison area if it exists
        $('#imageComparisonArea').remove();
        
        const comparisonHtml = `
            <div id="imageComparisonArea" class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 class="text-lg font-semibold text-gray-800 mb-4">Before & After</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <!-- Original Image -->
                    <div class="space-y-2">
                        <label class="text-sm font-medium text-gray-600">Original</label>
                        <div class="relative">
                            <img id="originalImage" class="w-full h-64 object-cover rounded-lg border border-gray-200" alt="Original image">
                            <div class="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100">
                                <button onclick="imageComparison.viewLarger('original')" class="px-4 py-2 bg-white text-gray-700 rounded-lg shadow-lg hover:bg-gray-50 transition-colors">
                                    View Larger
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Selected Image -->
                    <div class="space-y-2">
                        <label class="text-sm font-medium text-gray-600">Selected Design</label>
                        <div class="relative">
                            <img id="selectedImage" class="w-full h-64 object-cover rounded-lg border border-gray-200" alt="Selected image">
                            <div class="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100">
                                <button onclick="imageComparison.viewLarger('selected')" class="px-4 py-2 bg-white text-gray-700 rounded-lg shadow-lg hover:bg-gray-50 transition-colors">
                                    View Larger
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Insert the comparison area into the main content
        $('.container.mx-auto.px-2.py-8').append(comparisonHtml);
    }
    
    // Create comparison view layout
    createComparisonView() {
        const comparisonHtml = `
            <div id="comparisonView" class="hidden">
                <div class="card">
                    <div class="card-header text-center">
                    </div>
                    
                    <div class="card-body">
                        <div class="comparison-container">
                            <!-- Left Panel: Image Comparison -->
                            <div class="image-panel">
                                <h3 class="text-xl font-semibold text-gray-800 mb-4">Before & After</h3>
                                
                                <!-- Original Image -->
                                <div class="image-section">
                                    <label class="image-label">Original</label>
                                    <div class="image-container">
                                        <img id="originalImage" class="w-full h-64 object-cover" alt="Original image">
                                        <div class="image-overlay">
                                            <button onclick="imageComparison.viewLarger('original')" class="image-overlay-button">
                                                View Larger
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- Selected Image -->
                                <div class="image-section">
                                    <label class="image-label">Selected Design</label>
                                    <div class="image-container">
                                        <img id="selectedImage" class="w-full h-64 object-cover" alt="Selected image">
                                        <div class="image-overlay">
                                            <button onclick="imageComparison.viewLarger('selected')" class="image-overlay-button">
                                                View Larger
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- Edit History -->
                                <div class="edit-history">
                                    <label class="edit-history-label">Edit History</label>
                                    <div id="editHistoryList" class="edit-history-list">
                                        <!-- Edit history items will be populated here -->
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Right Panel: Chat Interface -->
                            <div class="space-y-4">
                                <div class="flex items-center justify-between mb-4">
                                    <h3 class="text-xl font-semibold text-gray-800">AI Chat</h3>
                                </div>
                                
                                <!-- Chat Messages -->
                                <div id="chatMessages" class="chat-container">
                                    <!-- Messages will be populated here -->
                                </div>
                                
                                <!-- Chat Input -->
                                <div class="space-y-2">
                                    <div class="relative">
                                        <textarea id="chatInput" rows="4" class="w-full px-4 py-4 pt-16 pb-16 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-lg relative z-0" placeholder="What's your dream style? Describe your perfect room... (e.g., 'Modern minimalist living room with warm lighting, plants, and cozy furniture in earth tones')"></textarea>
                                        
                                        <!-- Mode Dropdown -->
                                        <div class="absolute top-3 left-3 z-50">
                                            <div class="relative">
                                                <button id="chatModeDropdownBtn" class="flex items-center space-x-2 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm">
                                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                                                    </svg>
                                                    <span id="chatSelectedMode">Inspo</span>
                                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                        
                                        <!-- Dropdown Menu (moved outside to avoid clipping) -->
                                        <div id="chatModeDropdown" class="fixed bg-white border border-gray-200 rounded-lg shadow-lg z-50 hidden" style="z-index: 9999;">
                                            <div class="py-1">
                                                <button class="chat-mode-option w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2" data-mode="inspo">
                                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                                                    </svg>
                                                    <span>Inspo</span>
                                                </button>
                                                <button class="chat-mode-option w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2" data-mode="edit">
                                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                                    </svg>
                                                    <span>Edit</span>
                                                </button>
                                            </div>
                                        </div>
                                        
                                        <!-- Send Button as Icon -->
                                        <button id="sendMessageBtn" class="absolute bottom-3 right-3 w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center justify-center group z-20">
                                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                                            </svg>
                                        </button>
                                    </div>
                                    <div class="chat-controls">
                                        <button id="generatePromptBtn" class="chat-control-button generate">
                                            /generate-prompt
                                        </button>
                                        <button id="exportChatBtn" class="chat-control-button export">
                                            Export
                                        </button>
                                        <button id="saveChatBtn" class="chat-control-button save">
                                            Save
                                        </button>
                                        <button id="clearChatBtn" class="chat-control-button clear">
                                            Clear
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        $('#mainContent .container').append(comparisonHtml);
    }
    
    // Update comparison images
    updateComparisonImages() {
        const originalImage = this.state.get('originalImage');
        const selectedImage = this.state.get('selectedImage');
        
        if (originalImage) {
            $('#originalImage').attr('src', originalImage.url);
        }
        if (selectedImage) {
            $('#selectedImage').attr('src', selectedImage.url);
        }
    }
    
    // Update selected image
    updateSelectedImage(image) {
        if (image) {
            $('#selectedImage').attr('src', image.url);
        }
    }
    
    // Update original image
    updateOriginalImage(image) {
        if (image && image.url) {
            $('#originalImage').attr('src', image.url);
        } else {
            // Show placeholder when original image is not available
            $('#originalImage').attr('src', 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik04NSA3NUgxMTVWMTI1SDg1Vjc1WiIgZmlsbD0iIzlDQTNBRiIvPgo8cGF0aCBkPSJNODUgMTM1SDEwNVYxNDVIODVWMTM1WiIgZmlsbD0iIzlDQTNBRiIvPgo8dGV4dCB4PSIxMDAiIHk9IjE2NSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzlDQTNBRiIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEyIj5PcmlnaW5hbCBJbWFnZTwvdGV4dD4KPC9zdmc+');
        }
    }
    
    // Update edit history display
    updateEditHistory(history) {
        const historyList = $('#editHistoryList');
        historyList.empty();
        
        if (!history || history.length === 0) {
            historyList.append('<div class="text-sm text-gray-500 text-center py-4">No edits yet</div>');
            return;
        }
        
        const currentIndex = this.state.get('chatState.currentEditIndex');
        
        history.forEach((edit, index) => {
            const isCurrent = index === currentIndex;
            const historyItem = $(`
                <div class="edit-history-item ${isCurrent ? 'current' : ''}" onclick="imageComparison.selectEditHistory(${index})">
                    <img src="${edit.imageUrl}" alt="Edit ${index + 1}" class="edit-history-thumbnail">
                    <div class="edit-history-content">
                        <div class="edit-history-prompt">${edit.prompt}</div>
                        <div class="edit-history-time">${new Date(edit.createdAt).toLocaleTimeString()}</div>
                    </div>
                    ${isCurrent ? '<div class="edit-history-indicator"></div>' : ''}
                </div>
            `);
            historyList.append(historyItem);
        });
    }
    
    // Select edit from history
    selectEditHistory(index) {
        const history = this.state.get('chatState.editHistory');
        
        if (index >= 0 && index < history.length) {
            const edit = history[index];
            this.state.set('chatState.currentEditIndex', index);
            
            // Update selected image
            const selectedImage = {
                url: edit.imageUrl,
                prompt: edit.prompt,
                variationIndex: -1,
                selectedAt: edit.createdAt
            };
            this.state.set('selectedImage', selectedImage);
            
            // Update UI
            this.updateComparisonImages();
            this.updateEditHistory(history);
            
            this.state.addMessage('system', `Switched to edit: "${edit.prompt}"`);
        }
    }
    
    // View larger image
    viewLarger(type) {
        const imageUrl = type === 'original' ? 
            this.state.get('originalImage')?.url : 
            this.state.get('selectedImage')?.url;
        const title = type === 'original' ? 'Original Image' : 'Selected Design';
        
        if (imageUrl) {
            this.openFullscreenViewer(imageUrl, title);
        }
    }
    
    // Full-screen image viewer
    openFullscreenViewer(imageUrl, title = 'Image Viewer') {
        const fullscreenHtml = `
            <div id="fullscreenViewer" class="fullscreen-viewer">
                <div class="fullscreen-content">
                    <button onclick="imageComparison.closeFullscreenViewer()" class="fullscreen-close">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                    <img src="${imageUrl}" alt="${title}" class="fullscreen-image">
                    <div class="fullscreen-info">
                        <h3 class="fullscreen-title">${title}</h3>
                        <div class="fullscreen-actions">
                            <button onclick="imageComparison.downloadImage('${imageUrl}', '${title.replace(/\s+/g, '-').toLowerCase()}.png')" class="fullscreen-action-button download">
                                Download
                            </button>
                            <button onclick="imageComparison.shareImage('${imageUrl}')" class="fullscreen-action-button share">
                                Share
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        $('body').append(fullscreenHtml);
    }
    
    // Close fullscreen viewer
    closeFullscreenViewer() {
        $('#fullscreenViewer').remove();
    }
    
    // Back to main view
    backToMain() {
        // Hide comparison view
        $('#comparisonView').addClass('hidden');
        
        // Show upload section
        $('#dropZone').closest('.bg-white').removeClass('hidden');
        
        // Show prompt section
        $('#customPrompt').closest('.bg-white').removeClass('hidden');
        
        // Show Recent Spaces section
        $('#generatedRoomsList').closest('.bg-white').removeClass('hidden');
        
        // Show results section if it exists
        $('#resultsSection').removeClass('hidden');
    }
    
    // Download image
    downloadImage(url, filename) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    // Share image
    shareImage(imageUrl) {
        if (navigator.share) {
            navigator.share({
                title: 'AI Generated Room Design',
                text: 'Check out this AI-generated room design!',
                url: imageUrl
            });
        } else {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(imageUrl).then(() => {
                this.state.addMessage('system', 'Image URL copied to clipboard!');
            });
        }
    }
    
    // Add approval message with action buttons
    addApprovalMessage(prompt) {
        const messageId = Date.now().toString();
        const approvalHtml = `
            <div id="approval-${messageId}" class="approval-message">
                <div class="approval-bubble">
                    <div class="text-sm mb-3">Do you approve this change?</div>
                    <div class="approval-actions">
                        <button onclick="imageComparison.approveEdit('${messageId}', '${prompt}')" class="approval-button approve">
                            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                            Approve
                        </button>
                        <button onclick="imageComparison.declineEdit('${messageId}', '${prompt}')" class="approval-button decline">
                            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                            Decline
                        </button>
                        <button onclick="imageComparison.requestModification('${messageId}', '${prompt}')" class="approval-button modify">
                            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                            </svg>
                            Modify
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        $('#chatMessages').append(approvalHtml);
        $('#chatMessages').scrollTop($('#chatMessages')[0].scrollHeight);
    }
    
    // Approve edit
    approveEdit(messageId, prompt) {
        // Remove approval message
        $(`#approval-${messageId}`).remove();
        
        // Add approval confirmation
        this.state.addMessage('system', 'Edit approved! The changes have been applied to your design.');
        
        // Store approval in edit history
        const history = this.state.get('chatState.editHistory');
        const currentIndex = this.state.get('chatState.currentEditIndex');
        
        if (history && history.length > 0 && currentIndex >= 0) {
            history[currentIndex].approved = true;
            history[currentIndex].approvedAt = new Date().toISOString();
            this.state.set('chatState.editHistory', history);
        }
    }
    
    // Decline edit
    declineEdit(messageId, prompt) {
        // Remove approval message
        $(`#approval-${messageId}`).remove();
        
        // Add decline confirmation
        this.state.addMessage('system', 'Edit declined. What would you like to change instead?');
        
        // Auto-switch to inspiration mode for feedback
        if (this.state.get('chatState.mode') === 'edit') {
            this.state.switchChatMode('inspo');
            this.state.addMessage('system', 'I\'ve switched to Inspiration mode to help you explore other options.');
        }
        
        // Add feedback collection
        this.state.addMessage('ai', 'Could you tell me what you didn\'t like about this design? This will help me create something better for you.');
    }
    
    // Request modification
    requestModification(messageId, prompt) {
        // Remove approval message
        $(`#approval-${messageId}`).remove();
        
        // Add modification request
        this.state.addMessage('system', 'What specific changes would you like me to make to this design?');
        
        // Stay in edit mode for modifications
        if (this.state.get('chatState.mode') !== 'edit') {
            this.state.switchChatMode('edit');
        }
    }
    
    // Setup chat mode dropdown
    setupChatModeDropdown() {
        // Chat mode dropdown
        $(document).on('click', '#chatModeDropdownBtn', (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            console.log('Chat mode dropdown clicked');
            
            const dropdown = $('#chatModeDropdown');
            const button = $('#chatModeDropdownBtn');
            
            // Position the dropdown relative to the button
            const buttonRect = button[0].getBoundingClientRect();
            dropdown.css({
                'position': 'fixed',
                'top': buttonRect.bottom + 4 + 'px',
                'left': buttonRect.left + 'px',
                'width': '128px' // w-32 = 8rem = 128px
            });
            
            if (dropdown.hasClass('hidden')) {
                dropdown.removeClass('hidden');
                console.log('Chat dropdown shown');
            } else {
                dropdown.addClass('hidden');
                console.log('Chat dropdown hidden');
            }
            
            return false;
        });
        
        // Close dropdown when clicking outside
        $(document).on('click', (e) => {
            // Only close if clicking outside the chat dropdown specifically
            // Also exclude fullscreen overlay to prevent conflicts
            if (!$(e.target).closest('#chatModeDropdownBtn, #chatModeDropdown').length && 
                !$(e.target).hasClass('chat-mode-option') &&
                !$(e.target).closest('#fullscreenOverlay').length) {
                $('#chatModeDropdown').addClass('hidden');
                console.log('Chat dropdown closed by outside click');
            }
        });
        
        // Chat mode selection
        $(document).on('click', '.chat-mode-option', (e) => {
            e.preventDefault();
            e.stopPropagation(); // Prevent event bubbling
            e.stopImmediatePropagation(); // Prevent other handlers from running
            
            const mode = $(e.currentTarget).data('mode');
            const modeText = $(e.currentTarget).find('span').text();
            
            console.log('Chat mode option clicked:', mode, modeText);
            
            // Close dropdown first
            $('#chatModeDropdown').addClass('hidden');
            
            // Update UI
            $('#chatSelectedMode').text(modeText);
            
            // Store selected mode for chat
            this.state.set('chatSelectedMode', mode);
            
            // Actually switch the chat mode
            this.state.switchChatMode(mode);
            
            console.log('Chat mode selected:', mode);
            console.log('Main content visibility after mode selection:', $('#mainContent').is(':visible'));
            
            // Return false to prevent any further event handling
            return false;
        });
    }
}

// Create global image comparison instance
window.imageComparison = new ImageComparison(window.stateManager);
