# AI Room Decorator

A web application that uses OpenAI's Vision API and GPT-Image-1 to analyze and decorate empty rooms based on your style preferences. Upload an image of an empty room, describe your desired style, and get multiple AI-generated decorated variations that maintain the room's architectural features.

## Features

- **Drag & Drop Upload**: Easy image upload with drag-and-drop functionality
- **AI Room Analysis**: Uses OpenAI Vision API to analyze room features and layout
- **Style Presets**: Quick selection from popular interior design styles
- **Custom Prompts**: Detailed description of your desired decoration
- **Multiple Variations**: Generate at least 3 different decorated versions
- **Individual Regeneration**: Regenerate specific variations with new prompts
- **AI Refinement**: Use multi-turn API to refine and improve specific variations
- **Download Results**: Save generated images to your device
- **Responsive Design**: Works on desktop and mobile devices

## Setup

1. **Get OpenAI API Key**: 
   - Visit [OpenAI Platform](https://platform.openai.com/api-keys)
   - Create an account and generate an API key
   - The app will prompt you to enter your API key on first use

2. **Open the Application**:
   - Simply open `index.html` in your web browser
   - No additional installation required

## Usage

1. **Upload Image**: Drag and drop an image of an empty room or click to browse
2. **Choose Style**: Select a preset style or write a custom description
3. **Generate**: Click "Generate Decorated Rooms" to create AI-decorated variations
4. **Refine**: Use the "Refine" button to improve specific variations with AI
5. **Regenerate**: Use "Regenerate" to create completely new variations
6. **Download**: Save your favorite designs to your device

## Supported Image Formats

- JPEG, PNG, WebP, GIF
- Maximum file size: 25MB (OpenAI limit)
- Recommended: High-quality images of empty rooms for best results

## Style Presets

- **Modern Minimalist**: Clean lines, neutral colors, minimal furniture
- **Cozy Cottage**: Warm, rustic, comfortable furnishings
- **Luxury Contemporary**: High-end, sophisticated, elegant design
- **Bohemian Eclectic**: Colorful, artistic, mixed patterns
- **Industrial Loft**: Exposed brick, metal accents, urban feel
- **Scandinavian**: Light woods, simple forms, hygge aesthetic

## Technical Details

- **Frontend**: HTML5, jQuery, Tailwind CSS
- **AI Integration**: OpenAI Vision API + GPT-Image-1 + Multi-turn Responses API
- **Image Analysis**: GPT-4o Vision for room analysis
- **Image Generation**: GPT-Image-1 for standard generation
- **Image Refinement**: Multi-turn Responses API for iterative improvements
- **Browser Support**: Modern browsers with JavaScript enabled
- **Data Storage**: API key stored locally in browser

## Privacy

- Your uploaded images are sent to OpenAI for processing
- API key is stored locally in your browser only
- No data is collected or stored on external servers

## Troubleshooting

- **API Key Issues**: Make sure your OpenAI API key is valid and has sufficient credits
- **Image Upload Problems**: Check file size (max 10MB) and format
- **Generation Failures**: Verify internet connection and API key validity

## Cost

- Uses OpenAI's DALL-E API which charges per image generation
- Check [OpenAI Pricing](https://openai.com/pricing) for current rates
- Each generation creates 3 variations, so costs are per set of 3 images
