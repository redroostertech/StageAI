const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  }

  async generateImages(prompt, variations = 3, roomAnalysis = 'Empty room with good lighting and clean walls', base64Image = null) {
    try {
      logger.info('Generating images with Gemini', { prompt, variations });

      if (!base64Image) {
        throw new Error('Base64 image is required for Gemini image generation');
      }

      // Generate multiple variations
      const imagePromises = [];
      for (let i = 0; i < variations; i++) {
        const variationPrompt = this.buildVariationPrompt(prompt, roomAnalysis, i + 1);
        imagePromises.push(this.generateSingleImage(variationPrompt, base64Image));
      }

      const results = await Promise.all(imagePromises);
      
      const images = results.map((result, index) => ({
        url: result.url,
        path: result.url,
        variation_index: index + 1,
        prompt: result.prompt,
        imageId: result.imageId
      }));

      logger.info('Gemini image generation completed', { 
        imageCount: images.length 
      });

      return images;
    } catch (error) {
      logger.error('Gemini image generation error:', error);
      throw new Error(`Gemini image generation failed: ${error.message}`);
    }
  }

  async generateSingleImage(prompt, base64Image) {
    try {
      const fullPrompt = `Edit this empty room to create a beautifully decorated interior. ${prompt}. 
      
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
                data: base64Image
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

      // Try the original model first, then fallback to available model
      let response;
      try {
        response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent', {
          method: 'POST',
          headers: {
            'X-goog-api-key': process.env.GEMINI_API_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });
      } catch (error) {
        // Fallback to gemini-1.5-flash if the image preview model is not available
        logger.info('Falling back to gemini-1.5-flash for image generation');
        response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
          method: 'POST',
          headers: {
            'X-goog-api-key': process.env.GEMINI_API_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });
      }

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
    } catch (error) {
      logger.error('Gemini single image generation error:', error);
      throw error;
    }
  }

  buildVariationPrompt(basePrompt, roomAnalysis, variationNumber) {
    const variationFocus = [
      'focus on furniture layout and spatial arrangement',
      'focus on color scheme and lighting design', 
      'focus on accessories and decorative elements'
    ];

    const focus = variationFocus[variationNumber - 1] || 'focus on overall design harmony';
    
    return `${basePrompt} - variation ${variationNumber}: ${focus}`;
  }

  async generateChatResponse(messages, context = {}) {
    try {
      logger.info('Generating chat response with Gemini', { 
        messageCount: messages.length 
      });

      // Build context-aware prompt
      const systemContext = this.buildChatContext(context.mode || 'inspo', context);
      const sanitizedMessage = this.sanitizeInput(messages[messages.length - 1].content);
      
      const fullPrompt = `${systemContext}\n\nUser message: ${sanitizedMessage}`;

      const requestBody = {
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
          topP: 0.8,
          topK: 40
        }
      };

      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
        method: 'POST',
        headers: {
          'X-goog-api-key': process.env.GEMINI_API_KEY,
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

      const content = data.candidates[0].content.parts[0].text;

      logger.info('Gemini chat response generated', { 
        responseLength: content.length 
      });

      return content;
    } catch (error) {
      logger.error('Gemini chat generation error:', error);
      throw new Error(`Gemini chat generation failed: ${error.message}`);
    }
  }

  buildChatContext(mode, context = {}) {
    let systemPrompt = `You are an AI interior design assistant. You are currently in ${mode === 'inspo' ? 'inspiration' : 'edit'} mode.`;
    
    if (mode === 'inspo') {
      systemPrompt += ` In inspiration mode, help users explore design ideas, discuss styles, colors, furniture, lighting, and brainstorm concepts. Be creative and inspiring.`;
    } else {
      systemPrompt += ` In edit mode, help users make specific changes to their room designs, generate new variations, and refine existing designs. Be practical and solution-focused.`;
    }

    if (context.selectedImage) {
      systemPrompt += `\n\nCurrent selected image description: "${context.selectedImage.prompt}"`;
    }

    if (context.originalImage) {
      systemPrompt += `\n\nOriginal image context: This is the starting point for the design.`;
    }

    if (context.recentMessages && context.recentMessages.length > 0) {
      systemPrompt += `\n\nRecent conversation:\n`;
      context.recentMessages.forEach(msg => {
        if (msg.sender === 'user') {
          systemPrompt += `User: ${msg.content}\n`;
        } else if (msg.sender === 'assistant') {
          systemPrompt += `Assistant: ${msg.content}\n`;
        }
      });
    }

    return systemPrompt;
  }

  sanitizeInput(input) {
    // Basic input sanitization
    return input.replace(/[<>]/g, '').trim();
  }

  async analyzeImage(imageUrl, prompt) {
    try {
      logger.info('Analyzing image with Gemini Vision', { imageUrl });

      // Extract base64 data from data URL
      const base64Data = imageUrl.includes('data:') ? imageUrl.split(',')[1] : imageUrl;

      const requestBody = {
        contents: [{
          parts: [
            { text: prompt || "Analyze this image and describe what you see in detail." },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Data
              }
            }
          ]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000
        }
      };

      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
        method: 'POST',
        headers: {
          'X-goog-api-key': process.env.GEMINI_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Gemini image analysis failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();

      if (!data.candidates || data.candidates.length === 0) {
        throw new Error('No analysis received from Gemini');
      }

      const analysis = data.candidates[0].content.parts[0].text;
      
      logger.info('Gemini image analysis completed', { 
        analysisLength: analysis.length 
      });

      return analysis;
    } catch (error) {
      logger.error('Gemini image analysis error:', error);
      throw new Error(`Gemini image analysis failed: ${error.message}`);
    }
  }

  async refinePrompt(originalPrompt, context = {}) {
    try {
      logger.info('Refining prompt with Gemini', { originalPrompt });

      const systemPrompt = `You are an expert interior design prompt engineer. 
      Your job is to refine and improve prompts for AI image generation to create better room decoration results.
      
      Context: ${JSON.stringify(context)}
      
      Please provide an improved, more detailed prompt that will generate better results. 
      Focus on specific design elements, colors, lighting, furniture, and overall aesthetic.`;

      const result = await this.model.generateContent([
        systemPrompt,
        `Please refine this prompt: "${originalPrompt}"`
      ]);
      
      const response = await result.response;
      const refinedPrompt = response.text();

      logger.info('Gemini prompt refinement completed', { 
        originalLength: originalPrompt.length,
        refinedLength: refinedPrompt.length 
      });

      return refinedPrompt;
    } catch (error) {
      logger.error('Gemini prompt refinement error:', error);
      throw new Error(`Gemini prompt refinement failed: ${error.message}`);
    }
  }

  async testConnection() {
    try {
      const result = await this.model.generateContent("Hello");
      await result.response;
      logger.info('Gemini connection test successful');
      return true;
    } catch (error) {
      logger.error('Gemini connection test failed:', error);
      return false;
    }
  }
}

module.exports = GeminiService;
