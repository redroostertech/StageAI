/**
 * Main Application - Coordinates all components and handles initialization
 */
class App {
    constructor() {
        this.stateManager = window.stateManager;
        this.isFileInputTriggered = false;
        
        // Initialize components
        this.initializeComponents();
        this.init();
    }
    
    // Initialize all components
    initializeComponents() {
        // Initialize components with state manager
        this.chatInterface = new ChatInterface(this.stateManager);
        this.imageComparison = new ImageComparison(this.stateManager);
        this.modeManager = new ModeManager(this.stateManager);
        this.editHistory = new EditHistory(this.stateManager);
        this.onboarding = new Onboarding(this.stateManager);
        
        // Make components globally available
        window.chatInterface = this.chatInterface;
        window.imageComparison = this.imageComparison;
        window.modeManager = this.modeManager;
        window.editHistory = this.editHistory;
        window.onboarding = this.onboarding;
    }
    
    // Initialize the application
    init() {
        console.log('Initializing AI Room Decorator App...');
        console.log('State manager:', this.stateManager);
        console.log('File input element:', $('#fileInput')[0]);
        console.log('Dropzone element:', $('#dropZone')[0]);
        
        // Debug: Check what's in localStorage
        console.log('Properties from localStorage:', localStorage.getItem('roomDecoratorProperties'));
        console.log('Generated spaces from localStorage:', localStorage.getItem('generatedSpaces'));
        console.log('Current state properties:', this.stateManager.get('properties'));
        console.log('Current state generatedSpaces:', this.stateManager.get('generatedSpaces'));
        
        this.setupEventListeners();
        this.checkBackendStatus();
        this.loadProperties();
        this.loadRecentSpaces().then(() => {
            this.loadGeneratedSpaces();
        });
        this.updatePropertyDropdown();
        this.updatePropertyDisplay();
        this.updateProviderUI();
        
        // Setup periodic memory cleanup
        setInterval(() => {
            this.stateManager.performMemoryCleanup();
        }, 5 * 60 * 1000); // Every 5 minutes
        
        // Setup memory usage monitoring
        setInterval(() => {
            this.logMemoryUsage();
        }, 30 * 1000); // Every 30 seconds
        
        console.log('App initialized successfully');
        console.log('Event listeners setup complete');
    }
    
    // Setup global event listeners
    setupEventListeners() {
        // File input handling
        $('#fileInput').on('change', (e) => this.handleFileSelect(e));
        // File input is now positioned over the dropzone, so we don't need a separate click handler
        // The file input will handle clicks directly
        
        // Drag and drop handling
        $('#dropZone').on('dragover', this.handleDragOver);
        $('#dropZone').on('dragleave', this.handleDragLeave);
        $('#dropZone').on('drop', (e) => this.handleDrop(e));
        
        // Remove image
        $(document).on('click', '#removeImage', () => this.removeImage());
        
        // Style presets
        $('.style-preset').on('click', (e) => {
            const style = $(e.currentTarget).data('style');
            $('#customPrompt').val(`Decorate this room in a ${style} style with appropriate furniture, lighting, colors, and accessories that match this aesthetic.`);
            
            // Remove active state from all buttons
            $('.style-preset').removeClass('bg-blue-100 text-blue-700 border-blue-300 bg-green-100 text-green-700 border-green-300 bg-purple-100 text-purple-700 border-purple-300 bg-pink-100 text-pink-700 border-pink-300 bg-orange-100 text-orange-700 border-orange-300 bg-cyan-100 text-cyan-700 border-cyan-300').addClass('bg-gray-100 text-gray-700 border-gray-200');
            
            // Add active state to clicked button with appropriate color
            const $button = $(e.currentTarget);
            const styleName = style.toLowerCase();
            
            if (styleName.includes('minimalist')) {
                $button.removeClass('bg-gray-100 text-gray-700 border-gray-200').addClass('bg-blue-100 text-blue-700 border-blue-300');
            } else if (styleName.includes('cottage')) {
                $button.removeClass('bg-gray-100 text-gray-700 border-gray-200').addClass('bg-green-100 text-green-700 border-green-300');
            } else if (styleName.includes('luxury')) {
                $button.removeClass('bg-gray-100 text-gray-700 border-gray-200').addClass('bg-purple-100 text-purple-700 border-purple-300');
            } else if (styleName.includes('bohemian')) {
                $button.removeClass('bg-gray-100 text-gray-700 border-gray-200').addClass('bg-pink-100 text-pink-700 border-pink-300');
            } else if (styleName.includes('industrial')) {
                $button.removeClass('bg-gray-100 text-gray-700 border-gray-200').addClass('bg-orange-100 text-orange-700 border-orange-300');
            } else if (styleName.includes('scandinavian')) {
                $button.removeClass('bg-gray-100 text-gray-700 border-gray-200').addClass('bg-cyan-100 text-cyan-700 border-cyan-300');
            }
        });
        
        // Generate button
        $('#generateBtn').on('click', () => this.generateDecoratedRooms());
        
        // New property button
        $('#newProjectBtn').on('click', () => this.createNewProperty());
        
        // New space button
        $('#newSpaceBtn').on('click', (e) => {
            e.stopPropagation();
            this.clearCanvas();
            $('#dropZone').get(0).scrollIntoView({ behavior: 'smooth' });
        });
        
        // Settings modal
        $('#settingsBtn').on('click', () => this.openSettingsModal());
        $('#cancelSettings').on('click', () => this.closeSettingsModal());
        $('#saveSettings').on('click', () => this.saveSettings());
        $('#deleteOpenAIKey').on('click', (e) => { e.stopPropagation(); this.deleteApiKey('openai'); });
        $('#deleteGeminiKey').on('click', (e) => { e.stopPropagation(); this.deleteApiKey('gemini'); });
        $('#clearAllData').on('click', () => this.clearAllData());
        
        // Provider toggle
        $('#openaiToggle').on('click', () => this.selectProvider('openai'));
        $('#geminiToggle').on('click', () => this.selectProvider('gemini'));
        
        // AI Provider dropdown
        $('#aiProviderDropdownBtn').on('click', (e) => {
            e.stopPropagation();
            $('#aiProviderDropdown').toggleClass('hidden');
        });
        
        // Close AI provider dropdown when clicking outside
        $(document).on('click', (e) => {
            if (!$(e.target).closest('#aiProviderDropdown, #aiProviderDropdownBtn').length &&
                !$(e.target).closest('#fullscreenOverlay').length) {
                $('#aiProviderDropdown').addClass('hidden');
            }
        });
        
        // AI Provider selection
        $('.provider-item').on('click', (e) => {
            const provider = $(e.currentTarget).data('provider');
            this.selectAIProvider(provider);
            $('#aiProviderDropdown').addClass('hidden');
        });
        
        // Project dropdown
        $('#projectDropdownBtn').on('click', (e) => {
            e.stopPropagation();
            $('#projectDropdown').toggleClass('hidden');
        });
        
        // Close dropdowns when clicking outside
        $(document).on('click', (e) => {
            if (!$(e.target).closest('#projectDropdown, #projectDropdownBtn').length &&
                !$(e.target).closest('#fullscreenOverlay').length) {
                $('#projectDropdown').addClass('hidden');
            }
        });
        
        // Create property button
        $('#createProjectBtn').on('click', (e) => {
            e.stopPropagation();
            this.createNewProperty();
            $('#projectDropdown').addClass('hidden');
        });
        
        // Manage properties button
        $('#manageProjectsBtn').on('click', (e) => {
            e.stopPropagation();
            $('#projectDropdown').addClass('hidden');
        });
        
        // Property name modal
        $('#cancelPropertyName').on('click', () => this.cancelCreateProperty());
        $('#confirmPropertyName').on('click', () => this.confirmCreateProperty());
        
        // Close modal when clicking outside
        $('#propertyNameModal').on('click', (e) => {
            if (e.target === e.currentTarget) {
                this.cancelCreateProperty();
            }
        });
        
        // Handle Enter key in property name input
        $('#propertyNameInput').on('keypress', (e) => {
            if (e.which === 13) { // Enter key
                this.confirmCreateProperty();
            }
        });
        
        // Property view navigation
        $('#backToMainBtn').on('click', () => this.showMainView());
        $('#newSpaceForPropertyBtn').on('click', () => this.createNewSpaceForProperty());
        
        // Room type dropdown
        $('#roomTypeDropdownBtn').on('click', (e) => {
            e.stopPropagation();
            $('#roomTypeDropdown').toggleClass('hidden');
        });
        
        // Close dropdown when clicking outside
        $(document).on('click', (e) => {
            if (!$(e.target).closest('#roomTypeDropdownBtn, #roomTypeDropdown').length &&
                !$(e.target).closest('#fullscreenOverlay').length) {
                $('#roomTypeDropdown').addClass('hidden');
            }
        });
        
        // Room type selection
        $(document).on('click', '.room-type-option', (e) => {
            e.preventDefault();
            const roomType = $(e.currentTarget).data('room-type');
            const roomTypeText = $(e.currentTarget).find('span').text();
            
            $('#selectedRoomType').text(roomTypeText);
            $('#roomTypeDropdown').addClass('hidden');
            
            // Store selected room type
            this.stateManager.set('selectedRoomType', roomType);
            
            console.log('Room type selected:', roomType);
        });

        // Fullscreen functionality
        $(document).on('click', '.fullscreen-btn, .fullscreen-image', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const imageUrl = $(e.currentTarget).data('image-url');
            if (imageUrl) {
                this.openFullscreen(imageUrl);
            }
        });

        // Close fullscreen
        $(document).on('click', '.close-fullscreen-btn', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.closeFullscreen();
        });

        // Select image
        $(document).on('click', '.select-image-btn', (e) => {
            e.preventDefault();
            const index = $(e.currentTarget).data('index');
            const url = $(e.currentTarget).data('url');
            const prompt = $(e.currentTarget).data('prompt');
            this.selectImage(index, url, prompt);
        });

        // Load space
        $(document).on('click', '.load-space-btn', (e) => {
            e.preventDefault();
            const spaceId = $(e.currentTarget).data('space-id');
            this.loadSpace(spaceId);
        });

        // Load space from property
        $(document).on('click', '.load-space-from-property-btn', (e) => {
            e.preventDefault();
            const spaceId = $(e.currentTarget).data('space-id');
            this.loadSpaceFromProperty(spaceId);
        });

        // Delete space
        $(document).on('click', '.delete-space-btn', (e) => {
            e.preventDefault();
            const spaceId = $(e.currentTarget).data('space-id');
            this.deleteSpace(spaceId);
        });
    }
    
    // Check backend status
    async checkBackendStatus() {
        try {
            await this.stateManager.checkBackendStatus();
            this.updateProviderUI();
        } catch (error) {
            console.error('Error checking backend status:', error);
        }
    }

    async loadRecentSpaces() {
        try {
            const response = await fetch('/api/ai/recent-spaces?limit=50', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch recent spaces');
            }
            
            const data = await response.json();
            const spaces = data.data.spaces.map(space => ({
                id: space.id,
                name: space.name,
                type: space.type,
                prompt: space.prompt,
                thumbnail: space.thumbnail,
                status: space.status,
                createdAt: space.createdAt,
                propertyId: space.property?.id || 1, // Default to property 1
                results: space.results.map(img => ({
                    url: img.imageUrl,
                    prompt: img.prompt,
                    variation_index: img.variationIndex,
                    imageId: img.metadata?.imageId
                }))
            }));
            
            this.stateManager.set('generatedSpaces', spaces);
            // No need to save to localStorage - data is in backend database
            
            console.log('Loaded recent spaces from backend:', spaces);
            return spaces;
        } catch (error) {
            console.error('Error loading recent spaces:', error);
            // Fallback to localStorage if backend fails
            const localSpaces = this.stateManager.get('generatedSpaces') || [];
            return localSpaces;
        }
    }
    
    
    // Handle file selection
    handleFileSelect(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log('File input change event triggered, files:', e.target.files);
        
        // Clear the input value to allow selecting the same file again
        const file = e.target.files[0];
        if (file) {
            console.log('File selected:', file.name, file.type, file.size);
            this.handleFile(file);
        }
        
        // Reset the file input
        e.target.value = '';
    }
    
    // Process uploaded file
    handleFile(file) {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            this.showError('Please upload an image file.');
            return;
        }
        
        if (file.size > 25 * 1024 * 1024) { // 25MB limit
            this.showError('Image file is too large. Please upload an image smaller than 25MB.');
            return;
        }
        
        // Store the original file for API calls
        this.stateManager.set('uploadedImageFile', file);
        
        const reader = new FileReader();
        reader.onload = (e) => {
            this.stateManager.set('uploadedImage', e.target.result);
            this.displayImagePreview(e.target.result);
        };
        reader.readAsDataURL(file);
    }
    
    // Display image preview
    displayImagePreview(imageData) {
        // Check if imageData is valid before setting src
        if (imageData && !imageData.includes('truncated')) {
            $('#previewImg').attr('src', imageData);
            $('#imagePreview').removeClass('hidden').addClass('fade-in');
            $('#dropZone').addClass('hidden');
        } else {
            console.warn('Invalid image data provided to displayImagePreview:', imageData);
            // Hide image preview and show dropzone
            $('#imagePreview').addClass('hidden');
            $('#dropZone').removeClass('hidden');
        }
    }
    
    // Remove uploaded image
    removeImage() {
        this.stateManager.set('uploadedImage', null);
        this.stateManager.set('uploadedImageFile', null);
        $('#imagePreview').addClass('hidden');
        $('#dropZone').removeClass('hidden');
        $('#fileInput').val('');
        $('#resultsSection').addClass('hidden');
        $('#errorMessage').addClass('hidden');
    }
    
    // Show error message
    showError(message) {
        $('#errorText').text(message);
        $('#errorMessage').removeClass('hidden').addClass('fade-in');
        setTimeout(() => {
            $('#errorMessage').addClass('hidden');
        }, 5000);
    }
    
    // Generate decorated rooms
    async generateDecoratedRooms() {
        const uploadedImage = this.stateManager.get('uploadedImage');
        if (!uploadedImage) {
            this.showError('Please upload an image first.');
            return;
        }
        
        // Check if current provider is available
        if (!this.stateManager.isCurrentProviderAvailable()) {
            const provider = this.stateManager.get('currentProvider');
            const status = this.stateManager.getCurrentProviderStatus();
            this.showError(`${provider === 'openai' ? 'OpenAI' : 'Gemini'} service is not available. Status: ${status.status}`);
            return;
        }
        
        const prompt = $('#customPrompt').val().trim();
        if (!prompt) {
            this.showError('Please describe how you want the room decorated.');
            return;
        }
        
        // Get selected room type
        const selectedRoomType = this.stateManager.get('selectedRoomType') || 'living room';
        const roomTypePrompt = `Transform this ${selectedRoomType} into: ${prompt}`;
        
        // Show loading state
        $('#generateBtn').prop('disabled', true);
        $('#generateIcon').addClass('hidden');
        $('#loadingSpinner').removeClass('hidden');
        
        // Hide input section and show loading message
        this.showLoadingState();
        
        try {
            console.log('Starting image generation...');
            
            // Prepare request data
            const requestData = {
                prompt: roomTypePrompt,
                provider: this.stateManager.get('currentProvider'),
                variations: 3,
                roomType: selectedRoomType
            };
            
            // Add base64 image for Gemini
            if (this.stateManager.get('currentProvider') === 'gemini') {
                requestData.base64Image = uploadedImage.split(',')[1]; // Remove data:image/jpeg;base64, prefix
            }
            
            // Call backend API
            const response = await fetch('/api/ai/generate-images', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
                },
                body: JSON.stringify(requestData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to generate images');
            }
            
            const data = await response.json();
            const results = data.data.images.map((image, index) => ({
                url: image.url,
                prompt: image.prompt,
                imageId: image.imageId || null,
                variation_index: image.variation_index
            }));
            
            setTimeout(() => {
                $('#promptSection').addClass('hidden');
                $('#uploadSection').addClass('hidden');
            }, 1000);

            console.log('Image generation complete:', results);

            setTimeout(() => {
                this.displayResults(results);
                // Refresh recent spaces from backend
                this.loadRecentSpaces().then(() => {
                    this.loadGeneratedSpaces();
                });
            }, 1000);
            
        } catch (error) {
            console.error('Error generating rooms:', error);
            this.showError(`Failed to generate decorated rooms: ${error.message}`);
        } finally {
            // Hide loading state
            $('#generateBtn').prop('disabled', false);
            $('#generateIcon').removeClass('hidden');
            $('#loadingSpinner').addClass('hidden');
            
            // Show input section again
            this.hideLoadingState();
        }
    }
    
    // Generate a single room variation
    async generateRoomVariation(prompt, roomAnalysis) {
        const currentProvider = this.stateManager.get('currentProvider');
        
        if (currentProvider === 'openai') {
            return await this.generateOpenAIVariation(prompt, roomAnalysis);
        } else if (currentProvider === 'gemini') {
            return await this.generateGeminiVariation(prompt, roomAnalysis);
        }
    }
    
    // OpenAI image generation
    async generateOpenAIVariation(prompt, roomAnalysis) {
        const openaiApiKey = this.stateManager.get('openaiApiKey');
        const organizationId = this.stateManager.get('organizationId');
        
        const fullPrompt = `Based on this room analysis: ${roomAnalysis}. ${prompt}. Create a beautifully decorated interior that maintains the room's architectural features while adding appropriate furniture, lighting, colors, and accessories. Make it look professional and realistic with high-quality interior design photography.`;
        
        const headers = {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json'
        };
        
        if (organizationId) {
            headers['OpenAI-Organization'] = organizationId;
        }
        
        const response = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model: "dall-e-3",
                prompt: fullPrompt,
                n: 1,
                size: "1024x1024"
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`OpenAI image generation failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
        }
        
        const data = await response.json();
        
        let imageUrl;
        if (data.data[0].b64_json) {
            imageUrl = `data:image/png;base64,${data.data[0].b64_json}`;
        } else if (data.data[0].url) {
            imageUrl = data.data[0].url;
        } else {
            throw new Error('No image data received from OpenAI API');
        }
        
        return {
            url: imageUrl,
            prompt: prompt,
            imageId: data.data[0].id || null
        };
    }
    
    // Gemini image generation
    async generateGeminiVariation(prompt, roomAnalysis) {
        const geminiApiKey = this.stateManager.get('geminiApiKey');
        const uploadedImage = this.stateManager.get('uploadedImage');
        
        if (!uploadedImage) {
            throw new Error('No image available for generation');
        }
        
        if (!geminiApiKey) {
            throw new Error('Gemini API key is required. Please add your Gemini API key in Settings.');
        }
        
        const imageBase64 = uploadedImage.split(',')[1];
        
        const fullPrompt = `Edit this empty room to create a beautifully decorated interior. ${prompt}. 
        
        Room Analysis: ${roomAnalysis}
        
        Requirements:
        - Maintain the room's architectural features and layout
        - Add appropriate furniture, lighting, colors, and accessories
        - Create a professional and realistic interior design
        - Use high-quality interior design photography style
        - Ensure proper lighting and shadows
        - Make the space feel lived-in and inviting`;
        
        const requestBody = {
            contents: [{
                parts: [
                    { text: fullPrompt },
                    {
                        inlineData: {
                            mimeType: "image/jpeg",
                            data: imageBase64
                        }
                    }
                ]
            }],
            generationConfig: {
                responseModalities: ["TEXT", "IMAGE"],
                temperature: 0.7,
                maxOutputTokens: 1024
            }
        };
        
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent', {
            method: 'POST',
            headers: {
                'X-goog-api-key': geminiApiKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Gemini image generation failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
        }
        
        const data = await response.json();
        
        if (!data.candidates || data.candidates.length === 0) {
            throw new Error('No candidates received from Gemini API');
        }
        
        const candidate = data.candidates[0];
        const imagePart = candidate.content.parts.find(part => part.inlineData);
        
        if (!imagePart || !imagePart.inlineData) {
            throw new Error('No image data received from Gemini API');
        }
        
        const imageUrl = `data:image/jpeg;base64,${imagePart.inlineData.data}`;
        
        return {
            url: imageUrl,
            prompt: prompt,
            imageId: data.candidates[0].content.parts[0].text || null
        };
    }
    
    // Display generated results
    displayResults(results, shouldSave = true) {
        console.log('Displaying results:', results);
        const resultsHtml = results.map((result, index) => `
            <div class="fade-in" data-variation-index="${index}">
                <div class="bg-gray-100 rounded-lg p-4 mb-2">
                    <h4 class="font-medium text-gray-800">Variation ${index + 1}</h4>
                    <p class="text-sm text-gray-600">${result.prompt}</p>
                </div>
                <div class="relative group">
                    <img src="${result.url}" alt="Decorated room ${index + 1}" class="w-full h-64 object-cover rounded-lg shadow-md cursor-pointer fullscreen-image" data-image-url="${result.url}">
                    <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 rounded-lg flex items-center justify-center">
                        <button class="fullscreen-btn opacity-0 group-hover:opacity-100 bg-white text-gray-800 px-4 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-gray-100 flex items-center" data-image-url="${result.url}">
                            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"></path>
                            </svg>
                            View Fullscreen
                        </button>
                    </div>
                </div>
                <div class="mt-2">
                    <button class="select-image-btn w-full bg-purple-600 text-white px-4 py-3 rounded-lg text-sm hover:bg-purple-700 transition-colors font-medium flex items-center justify-center" data-index="${index}" data-url="${result.url}" data-prompt="${result.prompt}">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                        Select Image
                    </button>
                </div>
            </div>
        `).join('');
        
        $('#resultsContainer').html(resultsHtml);
        $('#resultsSection').removeClass('hidden').addClass('fade-in');
        console.log('Results section should now be visible');
        
        // Hide all other sections when showing results
        console.log('Hiding sections when showing results...');
        
        // Hide the upload section
        $('#uploadSection').addClass('hidden');
        console.log('Upload section hidden');
        
        // Hide the prompt section
        $('#promptSection').addClass('hidden');
        console.log('Prompt section hidden');
        
        // Hide the recent spaces section
        $('#generatedRoomsList').closest('.bg-white').addClass('hidden');
        console.log('Recent spaces section hidden');
        
        console.log('All sections should now be hidden');
        
        // Only save if this is a new generation, not when loading existing space
        if (shouldSave) {
            try {
                this.saveGeneratedSpace(results);
            } catch (error) {
                console.error('Error saving generated space:', error);
                // Continue with display even if save fails
            }
        }
    }
    
    // Select image (delegates to image comparison component)
    selectImage(variationIndex, imageUrl, prompt) {
        this.imageComparison.selectImage(variationIndex, imageUrl, prompt);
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
    
    // Open image in fullscreen
    openFullscreen(imageUrl) {
        try {
            console.log('=== FULLSCREEN DEBUG ===');
            console.log('Opening fullscreen for image:', imageUrl);
            console.log('App object available:', !!window.app);
            console.log('jQuery available:', !!window.$);
            
            if (!imageUrl) {
                console.error('No image URL provided for fullscreen');
                return;
            }
            
            // Remove any existing fullscreen overlay
            $('#fullscreenOverlay').remove();
            
            // Create fullscreen overlay
            const fullscreenHtml = `
                <div id="fullscreenOverlay" class="fixed inset-0 bg-black bg-opacity-90 z-[9999] flex items-center justify-center p-4" style="z-index: 9999;">
                    <div class="relative max-w-7xl max-h-full" onclick="event.stopPropagation()">
                        <img src="${imageUrl}" alt="Fullscreen view" class="max-w-full max-h-full object-contain rounded-lg shadow-2xl" onerror="console.error('Failed to load image:', this.src)">
                        <button class="close-fullscreen-btn absolute top-4 right-4 bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-full transition-all duration-200 z-10">
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
            
            $('body').append(fullscreenHtml);
            
            // Prevent body scroll
            $('body').addClass('overflow-hidden');
            
            // Close on background click
            $('#fullscreenOverlay').on('click', (e) => {
                if (e.target.id === 'fullscreenOverlay') {
                    this.closeFullscreen();
                }
            });
            
            // Close on Escape key
            $(document).on('keydown.fullscreen', (e) => {
                if (e.key === 'Escape') {
                    this.closeFullscreen();
                }
            });
            
            console.log('Fullscreen overlay created successfully');
        } catch (error) {
            console.error('Error opening fullscreen:', error);
        }
    }
    
    // Close fullscreen
    closeFullscreen() {
        console.log('Closing fullscreen');
        $('#fullscreenOverlay').remove();
        $('body').removeClass('overflow-hidden');
        $(document).off('keydown.fullscreen');
    }

    // Test fullscreen functionality
    testFullscreen() {
        console.log('Testing fullscreen functionality...');
        const testImageUrl = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzMzMzMzMyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkZ1bGxzY3JlZW4gVGVzdDwvdGV4dD48L3N2Zz4=';
        this.openFullscreen(testImageUrl);
    }
    
    // Clear canvas
    clearCanvas() {
        this.removeImage();
        $('#customPrompt').val('');
        $('.style-preset').removeClass('bg-blue-100 text-blue-700 border-blue-300 bg-green-100 text-green-700 border-green-300 bg-purple-100 text-purple-700 border-purple-300 bg-pink-100 text-pink-700 border-pink-300 bg-orange-100 text-orange-700 border-orange-300 bg-cyan-100 text-cyan-700 border-cyan-300').addClass('bg-gray-100 text-gray-700 border-gray-200');
        $('#resultsSection').addClass('hidden');
        $('#errorMessage').addClass('hidden');
        $('#generateBtn').prop('disabled', false);
        $('#generateIcon').removeClass('hidden');
        $('#loadingSpinner').addClass('hidden');
        $('#dropZone').removeClass('border-blue-400 bg-blue-50').addClass('border-gray-300');
        
        // Show all main sections again
        // Show the upload section
        $('#uploadSection').removeClass('hidden');
        
        // Show the prompt section
        $('#promptSection').removeClass('hidden');
        
        // Show the recent spaces section
        $('#generatedRoomsList').closest('.bg-white').removeClass('hidden');
    }
    
    // Log memory usage
    logMemoryUsage() {
        if (performance.memory) {
            const memory = {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024) + ' MB',
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024) + ' MB',
                limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024) + ' MB'
            };
            console.log('Memory usage:', memory);
        }
    }
    
    // Show loading state - hide input section and show loading message
    showLoadingState() {
        // Hide the prompt section
        $('#customPrompt').closest('.space-y-6').addClass('hidden');
        
        // Show loading message
        const loadingHtml = `
            <div id="loadingMessage" class="bg-white rounded-2xl shadow-lg p-8 mb-8 border border-gray-100 text-center">
                <div class="flex flex-col items-center justify-center py-12">
                    <div class="loading-spinner mb-4"></div>
                    <h3 class="text-2xl font-bold text-gray-800 mb-2">Your space is being staged...</h3>
                    <p class="text-gray-600 text-lg">Please wait while our AI creates your perfect space</p>
                </div>
            </div>
        `;
        
        // Insert loading message after the prompt section
        $('#customPrompt').closest('.space-y-6').after(loadingHtml);
    }
    
    // Hide loading state - show input section again
    hideLoadingState() {
        // Remove loading message
        $('#loadingMessage').remove();
        
        // Show the prompt section again
        $('#customPrompt').closest('.space-y-6').removeClass('hidden');
    }
    
    // Regenerate variation
    regenerateVariation(index) {
        const prompt = $('#customPrompt').val().trim();
        if (!prompt) {
            this.showError('Please enter a prompt to regenerate the variation.');
            return;
        }
        
        // Get selected room type
        const selectedRoomType = this.stateManager.get('selectedRoomType') || 'living room';
        const roomTypePrompt = `Transform this ${selectedRoomType} into: ${prompt}`;
        
        if (!this.stateManager.get('uploadedImage')) {
            this.showError('Please upload an image first.');
            return;
        }
        
        // Check if a valid property is selected
        const currentProperty = this.stateManager.get('currentProperty');
        const properties = this.stateManager.get('properties');
        const selectedProperty = properties.find(p => p.id === currentProperty);
        
        if (!selectedProperty || currentProperty === 'default') {
            this.showError('Please select a property before regenerating images. Click "New Property" to create one.');
            return;
        }
        
        const currentApiKey = this.stateManager.getCurrentApiKey();
        if (!currentApiKey) {
            const provider = this.stateManager.get('currentProvider');
            this.showError(`Please enter your ${provider === 'openai' ? 'OpenAI' : 'Gemini'} API key.`);
            this.openSettingsModal();
            return;
        }
        
        // Show loading state
        $('#generateBtn').prop('disabled', true);
        $('#generateIcon').addClass('hidden');
        $('#loadingSpinner').removeClass('hidden');
        
        // Hide input section and show loading message
        this.showLoadingState();
        
        this.generateRoomVariation(roomTypePrompt, 'Empty room with good lighting and clean walls')
            .then(result => {
                // Update the specific variation
                const resultsContainer = $('#resultsContainer');
                const variationElement = resultsContainer.find(`[data-variation-index="${index}"]`);
                if (variationElement.length) {
                    variationElement.find('img').attr('src', result.url);
                    variationElement.find('p').text(result.prompt);
                }
            })
            .catch(error => {
                console.error('Error regenerating variation:', error);
                this.showError('Failed to regenerate variation. Please try again.');
            })
            .finally(() => {
                $('#generateBtn').prop('disabled', false);
                $('#generateIcon').removeClass('hidden');
                $('#loadingSpinner').addClass('hidden');
                
                // Show input section again
                this.hideLoadingState();
            });
    }
    
    // Refine variation
    refineVariation(index) {
        const prompt = $('#customPrompt').val().trim();
        if (!prompt) {
            this.showError('Please enter a prompt to refine the variation.');
            return;
        }
        
        // For now, just regenerate with the same prompt
        // In the future, this could use the existing image as a base
        this.regenerateVariation(index);
    }
    
    // Save generated space
    saveGeneratedSpace(results) {
        console.log('saveGeneratedSpace called with results:', results);
        const prompt = $('#customPrompt').val().trim();
        const uploadedImage = this.stateManager.get('uploadedImage');
        const currentProperty = this.stateManager.get('currentProperty');
        
        console.log('Saving space with:', {
            prompt,
            uploadedImage: !!uploadedImage,
            currentProperty,
            resultsLength: results?.length
        });
        
        if (!results || results.length === 0) {
            console.warn('No results to save');
            return;
        }
        
        // Store space data - keep original image but truncate results to save space
        const space = {
            id: Date.now().toString(),
            prompt: prompt,
            originalImageUrl: uploadedImage || null, // Keep actual image data for original
            results: results.map(result => ({
                url: result.url,
                prompt: result.prompt
            })), // Store only URLs and prompts, not full image data
            createdAt: new Date().toISOString(),
            propertyId: currentProperty
        };
        
        console.log('Created space object:', space);
        
        const generatedSpaces = this.stateManager.get('generatedSpaces');
        console.log('Current generatedSpaces before adding:', generatedSpaces);
        
        generatedSpaces.unshift(space);
        
        // Keep only the last 50 spaces
        if (generatedSpaces.length > 50) {
            generatedSpaces.splice(50);
        }
        
        console.log('GeneratedSpaces after adding:', generatedSpaces);
        
        this.stateManager.set('generatedSpaces', generatedSpaces);
        // No need to save to localStorage - data is in backend database
        
        console.log('Generated space saved to state:', space);
        
        this.loadGeneratedSpaces();
        
        // Update the sidebar property count
        this.loadProperties();
        
        console.log('Generated space saved successfully:', space);
    }
    
    // Property management methods
    createNewProperty() {
        $('#propertyNameModal').removeClass('hidden');
        $('#propertyNameInput').val('').focus();
    }
    
    confirmCreateProperty() {
        const propertyName = $('#propertyNameInput').val().trim();
        const propertyLocation = $('#propertyLocationInput').val().trim();
        const propertyType = $('#propertyTypeInput').val();
        
        if (propertyName) {
            const property = {
                id: Date.now().toString(),
                name: propertyName,
                location: propertyLocation || 'Not specified',
                type: propertyType || 'apartment',
                createdAt: new Date().toISOString(),
                spaces: []
            };
            
            const properties = this.stateManager.get('properties');
            properties.push(property);
            this.stateManager.set('properties', properties);
            this.stateManager.set('currentProperty', property.id);
            
            this.stateManager.saveToStorage();
            this.loadProperties();
            this.updatePropertyDropdown();
            this.updatePropertyDisplay();
            
            $('#selectedProjectText').text(property.name);
            $('#propertyNameModal').addClass('hidden');
        }
    }
    
    cancelCreateProperty() {
        $('#propertyNameModal').addClass('hidden');
        $('#propertyNameInput').val('');
        $('#propertyLocationInput').val('');
        $('#propertyTypeInput').val('apartment');
    }
    
    loadProperties() {
        const properties = this.stateManager.get('properties');
        const generatedSpaces = this.stateManager.get('generatedSpaces');
        const propertiesList = $('#propertiesList');
        propertiesList.empty();
        
        if (properties.length === 0) {
            propertiesList.append('<div class="text-sm text-gray-500 text-center py-2">No properties yet</div>');
            return;
        }
        
        properties.forEach(property => {
            const propertyItem = $(`
                <div class="property-item flex items-center p-2 hover:bg-gray-50 rounded-lg cursor-pointer" data-property-id="${property.id}">
                    <div class="flex items-center space-x-2 min-w-0 flex-1">
                        <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z"></path>
                        </svg>
                        <span class="text-sm font-medium text-gray-800 no-wrap">${property.name}</span>
                    </div>
                </div>
            `);
            
            propertyItem.on('click', () => this.selectProperty(property.id));
            propertiesList.append(propertyItem);
        });
    }
    
    selectProperty(propertyId) {
        this.stateManager.set('currentProperty', propertyId);
        const property = this.stateManager.get('properties').find(p => p.id === propertyId);
        if (property) {
            // Show property view instead of just switching
            this.showPropertyView(property);
        }
        this.updatePropertyDropdown();
        this.updatePropertyDisplay();
        // Refresh generated spaces to show only spaces for this property
        this.loadGeneratedSpaces();
    }
    
    // Update property dropdown display
    updatePropertyDisplay() {
        const currentProperty = this.stateManager.get('currentProperty');
        const properties = this.stateManager.get('properties');
        const selectedProperty = properties.find(p => p.id === currentProperty);
        
        if (!selectedProperty || currentProperty === 'default') {
            $('#selectedProjectText').html(`
                <svg class="w-4 h-4 inline mr-2 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                </svg>
                No Property Selected
            `);
            $('#selectedProjectText').addClass('text-red-600');
        } else {
            $('#selectedProjectText').text(selectedProperty.name);
            $('#selectedProjectText').removeClass('text-red-600');
        }
    }
    
    updatePropertyDropdown() {
        const properties = this.stateManager.get('properties');
        const projectList = $('#projectList');
        projectList.empty();
        
        if (properties.length === 0) {
            projectList.append('<div class="text-sm text-gray-500 text-center py-2">No properties yet</div>');
            return;
        }
        
        properties.forEach(property => {
            const isCurrent = property.id === this.stateManager.get('currentProperty');
            const projectItem = $(`
                <div class="project-item flex items-center justify-between px-3 py-2 hover:bg-gray-50 rounded-lg cursor-pointer ${isCurrent ? 'bg-blue-50' : ''}" data-property-id="${property.id}">
                    <div class="flex items-center space-x-2 min-w-0 flex-1">
                        <span class="text-sm font-medium text-gray-800 no-wrap">${property.name}</span>
                    </div>
                    ${isCurrent ? '<svg class="w-4 h-4 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>' : ''}
                </div>
            `);
            
            projectItem.on('click', () => {
                this.selectProperty(property.id);
                $('#projectDropdown').addClass('hidden');
            });
            projectList.append(projectItem);
        });
    }
    
    loadGeneratedSpaces() {
        console.log('loadGeneratedSpaces called');
        const generatedSpaces = this.stateManager.get('generatedSpaces');
        const currentProperty = this.stateManager.get('currentProperty');
        const generatedRoomsList = $('#generatedRoomsList');
        const noSpacesMessage = $('#noSpacesMessage');
        const uploadSection = $('#uploadSection');
        const promptSection = $('#promptSection');
        
        console.log('Loading spaces:', {
            generatedSpaces,
            currentProperty,
            generatedSpacesLength: generatedSpaces?.length
        });
        
        // Clear existing content and event listeners
        generatedRoomsList.empty();
        
        // Filter spaces by current property
        const propertySpaces = generatedSpaces.filter(space => space.propertyId === currentProperty);
        console.log('Property spaces after filtering:', propertySpaces);
        
        if (propertySpaces.length === 0) {
            noSpacesMessage.removeClass('hidden');
            // Show upload section when no spaces
            uploadSection.removeClass('hidden');
            promptSection.removeClass('hidden');
            return;
        }
        
        noSpacesMessage.addClass('hidden');
        // Always show upload and prompt sections for creating new spaces
        uploadSection.removeClass('hidden');
        promptSection.removeClass('hidden');
        
        propertySpaces.forEach(space => {
            const spaceCard = $(`
                <div class="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
                    <div class="relative group">
                        <img src="${space.thumbnail || space.results[0]?.url}" alt="${space.prompt}" class="w-full h-48 object-cover cursor-pointer" class="fullscreen-image" data-image-url="${space.results[0]?.url}">
                        <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                            <button class="fullscreen-image" data-image-url="${space.results[0]?.url}" class="opacity-0 group-hover:opacity-100 bg-white text-gray-800 px-3 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-gray-100 flex items-center">
                                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"></path>
                                </svg>
                                View Fullscreen
                            </button>
                        </div>
                    </div>
                    <div class="p-4">
                        <h3 class="font-medium text-gray-800 mb-2 line-clamp-2">${space.prompt}</h3>
                        <div class="flex items-center justify-between text-sm text-gray-500 mb-3">
                            <span>${space.results.length} variations</span>
                            <span>${new Date(space.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div class="flex space-x-2">
                            <button class="load-space-btn flex-1 bg-purple-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-purple-700 transition-colors font-medium flex items-center justify-center" data-space-id="${space.id}">
                                <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                                Load Space
                            </button>
                            <button class="delete-space-btn" data-space-id="${space.id}" class="px-3 py-2 bg-red-100 text-red-600 rounded-lg text-sm hover:bg-red-200 transition-colors">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            `);
            
            generatedRoomsList.append(spaceCard);
        });
    }
    
    loadSpace(spaceId) {
        console.log('Loading space with ID:', spaceId);
        const space = this.stateManager.get('generatedSpaces').find(s => s.id === spaceId);
        if (space) {
            console.log('Space found:', space);
            
            // Check if originalImageUrl is valid
            if (space.originalImageUrl && !space.originalImageUrl.includes('truncated')) {
                // Load the space data without clearing canvas (to prevent side effects)
                this.stateManager.set('uploadedImage', space.originalImageUrl);
                this.stateManager.set('uploadedImageFile', null);
                
                // Set originalImage for comparison view
                const originalImage = {
                    url: space.originalImageUrl,
                    prompt: 'Original uploaded image',
                    uploadedAt: new Date().toISOString()
                };
                this.stateManager.set('originalImage', originalImage);
                
                // Display the image and results
                this.displayImagePreview(space.originalImageUrl);
            } else {
                // Original image not available, clear the uploaded image
                this.stateManager.set('uploadedImage', null);
                this.stateManager.set('uploadedImageFile', null);
                this.stateManager.set('originalImage', null);
                
                // Hide the image preview
                $('#imagePreview').addClass('hidden');
                $('#dropZone').removeClass('hidden');
            }
            
            this.displayResults(space.results, false); // Don't save when loading existing space
            
            // Update the prompt field
            $('#customPrompt').val(space.prompt);
            
            // Hide the input section since we're showing results
            $('#customPrompt').closest('.space-y-6').addClass('hidden');
            
            console.log('Space loaded successfully');
        } else {
            console.error('Space not found with ID:', spaceId);
        }
    }
    
    updateProviderUI() {
        const currentProvider = this.stateManager.get('currentProvider');
        const selectedProviderText = $('#selectedProviderText');
        const backendStatus = this.stateManager.get('backendStatus');
        
        // Get available providers
        const availableProviders = this.stateManager.getAvailableProviders();
        
        if (currentProvider === 'openai') {
            const status = backendStatus.openai || { configured: false, status: 'not_configured' };
            const statusText = status.configured && status.status === 'connected' ? '✓' : '✗';
            selectedProviderText.text(`OpenAI (DALL-E) ${statusText}`);
            $('#openaiToggle').addClass('bg-white text-gray-900 shadow-sm').removeClass('text-gray-500 hover:text-gray-700');
            $('#geminiToggle').removeClass('bg-white text-gray-900 shadow-sm').addClass('text-gray-500 hover:text-gray-700');
        } else {
            const status = backendStatus.gemini || { configured: false, status: 'not_configured' };
            const statusText = status.configured && status.status === 'connected' ? '✓' : '✗';
            selectedProviderText.text(`Gemini (Nano-Banana) ${statusText}`);
            $('#geminiToggle').addClass('bg-white text-gray-900 shadow-sm').removeClass('text-gray-500 hover:text-gray-700');
            $('#openaiToggle').removeClass('bg-white text-gray-900 shadow-sm').addClass('text-gray-500 hover:text-gray-700');
        }
        
        // Update provider dropdown items
        $('.provider-item').each(function() {
            const provider = $(this).data('provider');
            const status = backendStatus[provider] || { configured: false, status: 'not_configured' };
            const isAvailable = status.configured && status.status === 'connected';
            
            if (isAvailable) {
                $(this).find('span').text(`${provider === 'openai' ? 'OpenAI (DALL-E)' : 'Gemini (Nano-Banana)'} ✓`);
                $(this).removeClass('opacity-50').addClass('cursor-pointer');
            } else {
                $(this).find('span').text(`${provider === 'openai' ? 'OpenAI (DALL-E)' : 'Gemini (Nano-Banana)'} ✗`);
                $(this).addClass('opacity-50').removeClass('cursor-pointer');
            }
        });
    }
    
    openSettingsModal() {
        $('#settingsModal').removeClass('hidden');
        this.loadSettings();
    }
    
    closeSettingsModal() {
        $('#settingsModal').addClass('hidden');
    }
    
    loadSettings() {
        const backendStatus = this.stateManager.get('backendStatus');
        const currentProvider = this.stateManager.get('currentProvider');
        
        // Update OpenAI status
        const openaiStatus = backendStatus.openai || { configured: false, status: 'not_configured' };
        if (openaiStatus.configured && openaiStatus.status === 'connected') {
            $('#openaiStatus').text('Connected').removeClass('bg-gray-100 text-gray-700').addClass('bg-green-100 text-green-700');
        } else if (openaiStatus.configured) {
            $('#openaiStatus').text('Error').removeClass('bg-gray-100 text-gray-700').addClass('bg-red-100 text-red-700');
        } else {
            $('#openaiStatus').text('Not Configured').removeClass('bg-green-100 text-green-700 bg-red-100 text-red-700').addClass('bg-gray-100 text-gray-700');
        }
        
        // Update Gemini status
        const geminiStatus = backendStatus.gemini || { configured: false, status: 'not_configured' };
        if (geminiStatus.configured && geminiStatus.status === 'connected') {
            $('#geminiStatus').text('Connected').removeClass('bg-gray-100 text-gray-700').addClass('bg-green-100 text-green-700');
        } else if (geminiStatus.configured) {
            $('#geminiStatus').text('Error').removeClass('bg-gray-100 text-gray-700').addClass('bg-red-100 text-red-700');
        } else {
            $('#geminiStatus').text('Not Configured').removeClass('bg-green-100 text-green-700 bg-red-100 text-red-700').addClass('bg-gray-100 text-gray-700');
        }
        
        // Update provider UI
        this.updateProviderUI();
    }
    
    async saveSettings() {
        // Refresh backend status
        await this.checkBackendStatus();
        this.closeSettingsModal();
        this.showSuccess('Settings refreshed!');
    }
    
    // API keys are now managed by the backend
    // This method is kept for compatibility but does nothing
    deleteApiKey(provider) {
        console.log('API keys are now managed by the backend. Please configure them in the .env file.');
    }
    
    selectProvider(provider) {
        this.stateManager.set('currentProvider', provider);
        this.updateProviderUI();
        
        if (provider === 'openai') {
            $('#openaiConfig').removeClass('hidden');
            $('#geminiConfig').addClass('hidden');
        } else {
            $('#openaiConfig').addClass('hidden');
            $('#geminiConfig').removeClass('hidden');
        }
    }
    
    selectAIProvider(provider) {
        this.stateManager.set('currentProvider', provider);
        this.updateProviderUI();
    }
    
    showSuccess(message) {
        const successHtml = `
            <div id="successMessage" class="fixed top-4 right-4 bg-green-50 border border-green-200 rounded-lg p-4 z-50">
                <div class="flex">
                    <svg class="w-5 h-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                    </svg>
                    <div>
                        <h3 class="text-sm font-medium text-green-800">Success</h3>
                        <p class="text-sm text-green-700 mt-1">${message}</p>
                    </div>
                </div>
            </div>
        `;
        $('body').append(successHtml);
        
        setTimeout(() => {
            $('#successMessage').remove();
        }, 3000);
    }
    
    // Drag and drop handlers
    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        $('#dropZone').addClass('dragover');
    }
    
    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        $('#dropZone').removeClass('dragover');
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        $('#dropZone').removeClass('dragover');
        
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            this.handleFile(files[0]);
        }
    }
    
    // Property View Methods
    showPropertyView(property) {
        // Populate property header
        $('#propertyViewTitle').text(property.name);
        $('#propertyViewLocation').text(property.location || 'Location not specified');
        $('#propertyViewDate').text(new Date(property.createdAt).toLocaleDateString());
        
        // Load property spaces
        this.loadPropertySpaces(property.id);
        
        // Check if property has spaces
        const generatedSpaces = this.stateManager.get('generatedSpaces');
        const propertySpaces = generatedSpaces.filter(space => space.propertyId === property.id);
        
        if (propertySpaces.length === 0) {
            // No spaces - show main content with upload experience
            $('#propertyView').addClass('hidden');
        } else {
            // Has spaces - show property view
            $('#propertyView').removeClass('hidden');
        }
    }
    
    showMainView() {
        // Hide property view and show main content
        $('#propertyView').addClass('hidden');
        $('#mainContent > .container').removeClass('hidden');
        
        // Show all main sections when returning to main view
        // Show the upload section
        $('#uploadSection').removeClass('hidden');
        
        // Show the prompt section
        $('#promptSection').removeClass('hidden');
        
        // Show the recent spaces section
        $('#generatedRoomsList').closest('.bg-white').removeClass('hidden');
        
        // Hide the chat sidebar
        $('#chatSidebar').addClass('hidden');
        
        // Hide results section
        $('#resultsSection').addClass('hidden');
    }
    
    loadPropertySpaces(propertyId) {
        const generatedSpaces = this.stateManager.get('generatedSpaces');
        const propertySpaces = generatedSpaces.filter(space => space.propertyId === propertyId);
        const propertySpacesGrid = $('#propertySpacesGrid');
        const noSpacesMessage = $('#noSpacesMessage');
        
        // Update spaces count
        $('#propertyViewSpacesCount').text(`${propertySpaces.length} spaces`);
        
        // Clear existing content
        propertySpacesGrid.empty();
        
        if (propertySpaces.length === 0) {
            noSpacesMessage.removeClass('hidden');
            return;
        }
        
        noSpacesMessage.addClass('hidden');
        
        // Create space cards
        propertySpaces.forEach(space => {
            const spaceCard = $(`
                <div class="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
                    <div class="relative group">
                        <img src="${space.thumbnail || space.results[0]?.url}" alt="${space.prompt}" class="w-full h-48 object-cover cursor-pointer" class="fullscreen-image" data-image-url="${space.results[0]?.url}">
                        <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                            <button class="fullscreen-image" data-image-url="${space.results[0]?.url}" class="opacity-0 group-hover:opacity-100 bg-white text-gray-800 px-3 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-gray-100 flex items-center">
                                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"></path>
                                </svg>
                                View Fullscreen
                            </button>
                        </div>
                    </div>
                    <div class="p-4">
                        <h3 class="font-medium text-gray-800 mb-2 line-clamp-2">${space.prompt}</h3>
                        <div class="flex items-center justify-between text-sm text-gray-500 mb-3">
                            <span>${space.results.length} variations</span>
                            <span>${new Date(space.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div class="flex space-x-2">
                            <button class="load-space-from-property-btn" data-space-id="${space.id}" class="flex-1 bg-purple-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-purple-700 transition-colors font-medium flex items-center justify-center">
                                <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                                Load Space
                            </button>
                            <button class="delete-space-btn" data-space-id="${space.id}" class="px-3 py-2 bg-red-100 text-red-600 rounded-lg text-sm hover:bg-red-200 transition-colors">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            `);
            
            propertySpacesGrid.append(spaceCard);
        });
    }
    
    loadSpaceFromProperty(spaceId) {
        // Load the space and return to main view
        this.loadSpace(spaceId);
        this.showMainView();
    }
    
    createNewSpaceForProperty() {
        // Return to main view and clear canvas for new space
        this.showMainView();
        this.clearCanvas();
        // Scroll to upload section
        $('#dropZone').get(0).scrollIntoView({ behavior: 'smooth' });
    }
    
    deleteSpace(spaceId) {
        if (confirm('Are you sure you want to delete this space? This action cannot be undone.')) {
            const generatedSpaces = this.stateManager.get('generatedSpaces');
            const updatedSpaces = generatedSpaces.filter(space => space.id !== spaceId);
            this.stateManager.set('generatedSpaces', updatedSpaces);
            // No need to save to localStorage - data is in backend database
            
            // Refresh the property view
            const currentProperty = this.stateManager.get('currentProperty');
            const property = this.stateManager.get('properties').find(p => p.id === currentProperty);
            if (property) {
                this.loadPropertySpaces(property.id);
            }
            
            // Also refresh the sidebar
            this.loadGeneratedSpaces();
            this.loadProperties();
        }
    }
    
    // Clear all data
    clearAllData() {
        if (confirm('Are you sure you want to clear ALL data? This will permanently delete:\n\n- All generated spaces\n- All properties\n- All settings\n- All chat history\n\nThis action cannot be undone!')) {
            // Clear all localStorage data
            localStorage.clear();
            
            // Reset state manager
            this.stateManager.clearAll();
            
            // Reset UI to initial state
            this.clearCanvas();
            this.loadProperties();
            this.loadGeneratedSpaces();
            this.updatePropertyDropdown();
            this.updateProviderUI();
            
            // Close settings modal
            this.closeSettingsModal();
            
            // Show success message
            alert('All data has been cleared successfully! The page will reload to ensure everything is reset.');
            
            // Reload the page to ensure complete reset
            setTimeout(() => {
                location.reload();
            }, 1000);
        }
    }
}

// Initialize the app when DOM is ready
$(document).ready(() => {
    window.app = new App();
});
