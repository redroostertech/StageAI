/**
 * Onboarding Component - Handles first-time user experience
 */
class Onboarding {
    constructor(stateManager) {
        this.state = stateManager;
        this.hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding') === 'true';
        this.init();
    }
    
    // Initialize onboarding
    init() {
        if (!this.hasSeenOnboarding) {
            this.showOnboardingModal();
        }
    }
    
    // Show onboarding modal
    showOnboardingModal() {
        // Remove any existing onboarding modal first
        $('#onboardingModal').remove();
        
        const onboardingHtml = `
            <div id="onboardingModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div class="bg-white rounded-2xl p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                    <!-- Header -->
                    <div class="text-center mb-8">
                        <div class="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                            </svg>
                        </div>
                        <h1 class="text-3xl font-bold text-gray-900 mb-2">Welcome to AI Room Decorator</h1>
                        <p class="text-lg text-gray-600">Transform empty spaces into dream rooms with AI-powered interior design</p>
                    </div>
                    
                    <!-- Features -->
                    <div class="grid md:grid-cols-3 gap-6 mb-8">
                        <div class="text-center">
                            <div class="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                </svg>
                            </div>
                            <h3 class="font-semibold text-gray-900 mb-2">AI-Powered Design</h3>
                            <p class="text-sm text-gray-600">Generate multiple design variations using advanced AI models</p>
                        </div>
                        
                        <div class="text-center">
                            <div class="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                                </svg>
                            </div>
                            <h3 class="font-semibold text-gray-900 mb-2">Interactive Chat</h3>
                            <p class="text-sm text-gray-600">Chat with AI to refine designs and get personalized recommendations</p>
                        </div>
                        
                        <div class="text-center">
                            <div class="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                                </svg>
                            </div>
                            <h3 class="font-semibold text-gray-900 mb-2">Professional Results</h3>
                            <p class="text-sm text-gray-600">Get high-quality, realistic interior design visualizations</p>
                        </div>
                    </div>
                    
                    <!-- Property Setup Form -->
                    <div class="bg-gray-50 rounded-xl p-6 mb-8">
                        <h2 class="text-xl font-semibold text-gray-900 mb-4">Let's start with your first property</h2>
                        <form id="onboardingForm" class="space-y-4">
                            <div class="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label for="propertyName" class="block text-sm font-medium text-gray-700 mb-2">Property Name</label>
                                    <input type="text" id="propertyName" placeholder="e.g., Downtown Apartment" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
                                </div>
                                <div>
                                    <label for="propertyLocation" class="block text-sm font-medium text-gray-700 mb-2">Location</label>
                                    <input type="text" id="propertyLocation" placeholder="e.g., New York, NY" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
                                </div>
                            </div>
                            
                            <div>
                                <label for="propertyType" class="block text-sm font-medium text-gray-700 mb-2">Property Type</label>
                                <select id="propertyType" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                                    <option value="apartment">Apartment</option>
                                    <option value="house">House</option>
                                    <option value="condo">Condo</option>
                                    <option value="office">Office</option>
                                    <option value="commercial">Commercial Space</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                        </form>
                    </div>
                    
                    <!-- API Key Info -->
                    <div class="bg-gray-50 rounded-xl p-6 mb-8">
                        <div class="flex items-start space-x-3">
                            <div class="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                </svg>
                            </div>
                            <div class="flex-1">
                                <h3 class="font-semibold text-gray-900 mb-2">API Key Setup</h3>
                                <p class="text-sm text-gray-700 mb-3">To generate AI-powered room designs, you'll need an API key. You can set this up anytime in the Settings menu.</p>
                                <p class="text-xs text-gray-600">Click the gear icon in the sidebar to access Settings and configure your API key.</p>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Action Buttons -->
                    <div class="flex justify-end space-x-3">
                        <button id="skipOnboarding" class="px-6 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors">
                            Skip for now
                        </button>
                        <button id="completeOnboarding" class="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors">
                            Get Started
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        $('body').append(onboardingHtml);
        
        // Add a small delay to ensure DOM is ready
        setTimeout(() => {
            this.setupOnboardingEventListeners();
        }, 100);
    }
    
    // Setup onboarding event listeners
    setupOnboardingEventListeners() {
        console.log('Setting up onboarding event listeners');
        
        // Check if buttons exist in DOM
        console.log('Complete button exists:', $('#completeOnboarding').length);
        console.log('Skip button exists:', $('#skipOnboarding').length);
        
        // Remove any existing event listeners first
        $(document).off('click', '#completeOnboarding');
        $(document).off('click', '#skipOnboarding');
        $(document).off('keypress', '#onboardingForm');
        
        // Use event delegation to handle dynamically added elements
        $(document).on('click', '#completeOnboarding', (e) => {
            e.preventDefault();
            console.log('Complete onboarding clicked');
            this.completeOnboarding();
        });
        
        $(document).on('click', '#skipOnboarding', (e) => {
            e.preventDefault();
            console.log('Skip onboarding clicked');
            this.skipOnboarding();
        });
        
        // Handle Enter key in form
        $(document).on('keypress', '#onboardingForm', (e) => {
            if (e.which === 13) { // Enter key
                e.preventDefault();
                this.completeOnboarding();
            }
        });
    }
    
    // Complete onboarding
    completeOnboarding() {
        console.log('completeOnboarding method called');
        const propertyName = $('#propertyName').val().trim();
        const propertyLocation = $('#propertyLocation').val().trim();
        const propertyType = $('#propertyType').val();
        
        console.log('Property data:', { propertyName, propertyLocation, propertyType });
        
        if (!propertyName || !propertyLocation) {
            alert('Please fill in both property name and location.');
            return;
        }
        
        // Create the property
        const property = {
            id: Date.now().toString(),
            name: propertyName,
            location: propertyLocation,
            type: propertyType,
            createdAt: new Date().toISOString(),
            spaces: []
        };
        
        // Add to properties list
        const properties = this.state.get('properties');
        properties.push(property);
        this.state.set('properties', properties);
        this.state.set('currentProperty', property.id);
        
        // Save to storage
        this.state.saveToStorage();
        
        // Mark onboarding as completed
        localStorage.setItem('hasSeenOnboarding', 'true');
        this.hasSeenOnboarding = true;
        
        // Close modal
        $('#onboardingModal').remove();
        
        // Update UI
        if (window.app) {
            window.app.loadProperties();
            window.app.updatePropertyDropdown();
            $('#selectedProjectText').text(property.name);
        }
        
        // Show success message
        this.showWelcomeMessage(property.name);
    }
    
    // Skip onboarding
    skipOnboarding() {
        console.log('Skip onboarding clicked');
        localStorage.setItem('hasSeenOnboarding', 'true');
        this.hasSeenOnboarding = true;
        $('#onboardingModal').remove();
        
        // Update UI to show no property selected state
        if (window.app) {
            window.app.updatePropertyDisplay();
        }
    }
    
    // Show welcome message
    showWelcomeMessage(propertyName) {
        const welcomeHtml = `
            <div id="welcomeMessage" class="fixed top-4 right-4 bg-green-50 border border-green-200 rounded-lg p-4 z-50 max-w-sm">
                <div class="flex">
                    <div class="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center flex-shrink-0 mr-3">
                        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-sm font-medium text-green-800">Welcome!</h3>
                        <p class="text-sm text-green-700 mt-1">Your property "${propertyName}" has been created. Start by uploading an empty room image!</p>
                    </div>
                </div>
            </div>
        `;
        
        $('body').append(welcomeHtml);
        
        setTimeout(() => {
            $('#welcomeMessage').remove();
        }, 5000);
    }
    
    // Reset onboarding (for testing)
    resetOnboarding() {
        localStorage.removeItem('hasSeenOnboarding');
        this.hasSeenOnboarding = false;
        this.showOnboardingModal();
    }
}

// Onboarding is initialized by the main App class
