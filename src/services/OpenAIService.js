const OpenAI = require('openai');
const logger = require('../utils/logger');

class OpenAIService {
  constructor() {
    const config = {
      apiKey: process.env.OPENAI_API_KEY
    };
    
    // Only add organization if it's provided
    if (process.env.OPENAI_ORG_ID) {
      config.organization = process.env.OPENAI_ORG_ID;
    }
    
    this.client = new OpenAI(config);
  }

  async generateImages(prompt, variations = 3, roomAnalysis = 'Empty room with good lighting and clean walls') {
    try {
      logger.info('Generating images with OpenAI', { prompt, variations });

      // Generate multiple variations by making multiple API calls
      const imagePromises = [];
      for (let i = 0; i < variations; i++) {
        const variationPrompt = this.buildVariationPrompt(prompt, roomAnalysis, i + 1);
        imagePromises.push(this.generateSingleImage(variationPrompt));
      }

      const results = await Promise.all(imagePromises);
      
      const images = results.map((result, index) => ({
        url: result.url,
        path: result.url,
        variation_index: index + 1,
        prompt: result.prompt,
        imageId: result.imageId
      }));

      logger.info('OpenAI image generation completed', { 
        imageCount: images.length 
      });

      return images;
    } catch (error) {
      logger.error('OpenAI image generation error:', error);
      throw new Error(`OpenAI image generation failed: ${error.message}`);
    }
  }

  async generateSingleImage(prompt) {
    try {
      const response = await this.client.images.generate({
        model: "dall-e-3",
        prompt: prompt,
        n: 1,
        size: "1024x1024",
        quality: "standard",
        style: "natural"
      });

      const image = response.data[0];
      let imageUrl;
      
      if (image.b64_json) {
        imageUrl = `data:image/png;base64,${image.b64_json}`;
      } else if (image.url) {
        imageUrl = image.url;
      } else {
        throw new Error('No image data received from OpenAI API');
      }

      return {
        url: imageUrl,
        prompt: prompt,
        imageId: image.id || null
      };
    } catch (error) {
      logger.error('OpenAI single image generation error:', error);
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
    
    return `Based on this room analysis: ${roomAnalysis}. ${basePrompt} - variation ${variationNumber}: ${focus}. Create a beautifully decorated interior that maintains the room's architectural features while adding appropriate furniture, lighting, colors, and accessories. Make it look professional and realistic with high-quality interior design photography.`;
  }

  async generateChatResponse(messages, context = {}) {
    try {
      logger.info('Generating chat response with OpenAI', { 
        messageCount: messages.length 
      });

      // Build context-aware system message
      const systemMessage = this.buildChatContext(context.mode || 'inspo', context);
      
      const allMessages = [
        { role: "system", content: systemMessage },
        ...messages
      ];

      const response = await this.client.chat.completions.create({
        model: "gpt-4",
        messages: allMessages,
        max_tokens: 1000,
        temperature: 0.7,
        ...context
      });

      const content = response.choices[0].message.content;
      
      logger.info('OpenAI chat response generated', { 
        responseLength: content.length 
      });

      return content;
    } catch (error) {
      logger.error('OpenAI chat generation error:', error);
      throw new Error(`OpenAI chat generation failed: ${error.message}`);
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

  async analyzeImage(imageUrl, prompt) {
    try {
      logger.info('Analyzing image with OpenAI Vision', { imageUrl });

      const response = await this.client.chat.completions.create({
        model: "gpt-4-vision-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: prompt || "Analyze this image and describe what you see in detail."
              },
              {
                type: "image_url",
                image_url: {
                  url: imageUrl
                }
              }
            ]
          }
        ],
        max_tokens: 1000
      });

      const analysis = response.choices[0].message.content;
      
      logger.info('OpenAI image analysis completed', { 
        analysisLength: analysis.length 
      });

      return analysis;
    } catch (error) {
      logger.error('OpenAI image analysis error:', error);
      throw new Error(`OpenAI image analysis failed: ${error.message}`);
    }
  }

  async refinePrompt(originalPrompt, context = {}) {
    try {
      logger.info('Refining prompt with OpenAI', { originalPrompt });

      const systemPrompt = `You are an expert interior design prompt engineer. 
      Your job is to refine and improve prompts for AI image generation to create better room decoration results.
      
      Context: ${JSON.stringify(context)}
      
      Original prompt: "${originalPrompt}"
      
      Please provide an improved, more detailed prompt that will generate better results. 
      Focus on specific design elements, colors, lighting, furniture, and overall aesthetic.`;

      const response = await this.client.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Please refine this prompt: "${originalPrompt}"` }
        ],
        max_tokens: 500,
        temperature: 0.7
      });

      const refinedPrompt = response.choices[0].message.content;
      
      logger.info('OpenAI prompt refinement completed', { 
        originalLength: originalPrompt.length,
        refinedLength: refinedPrompt.length 
      });

      return refinedPrompt;
    } catch (error) {
      logger.error('OpenAI prompt refinement error:', error);
      throw new Error(`OpenAI prompt refinement failed: ${error.message}`);
    }
  }

  async testConnection() {
    try {
      const response = await this.client.models.list();
      logger.info('OpenAI connection test successful');
      return true;
    } catch (error) {
      logger.error('OpenAI connection test failed:', error);
      return false;
    }
  }
}

module.exports = OpenAIService;
