# AI Image Generator

A modern image generation interface powered by Google's Gemini 2.5 Flash Image Preview model.

## Features

- **Text-to-Image Generation**: Create high-quality images from detailed text prompts
- **Example Prompts**: Pre-made prompts to help users get started
- **Image Gallery**: View and manage generated images
- **Download Support**: Save generated images locally
- **Regeneration**: Quickly regenerate images with the same or modified prompts
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## Setup

1. **API Key Configuration**:
   - Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/)
   - Add it to your environment variables: `GEMINI_API_KEY=your_api_key_here`

2. **Model Information**:
   - Uses `gemini-2.5-flash-image-preview` model
   - Pricing: $0.039 per image (1290 tokens per image)
   - Images generated up to 1024x1024px resolution

## Usage Tips

### For Best Results
- **Be specific**: Include details about style, composition, lighting, and mood
- **Mention art styles**: Try "photorealistic", "oil painting", "digital art", or "anime style"
- **Include colors**: Specify color schemes or dominant colors
- **Set the scene**: Describe environment, background, and atmosphere
- **Quality terms**: Add "high quality", "detailed", or "masterpiece"

### Example Prompts
- "A majestic dragon breathing fire against a stormy sky"
- "A futuristic city with flying cars and neon lights"
- "A mystical forest with glowing mushrooms and fairy lights"
- "A steampunk robot in a Victorian workshop"

## Technical Details

### API Endpoint
- `POST /api/generate-image`
- Accepts JSON body with `prompt` field
- Returns base64-encoded image data

### Error Handling
- API key validation
- Quota limit handling
- Content safety filtering
- Detailed error messages for debugging

### Security Features
- Input validation and sanitization
- Rate limiting considerations
- Safe content filtering via Gemini's built-in safety features

## File Structure

```
app/generate/
├── page.tsx              # Next.js page component with metadata
├── GenerateImagePage.tsx # Main client component
└── README.md            # This documentation

app/api/generate-image/
└── route.ts             # API route handler
```

## Environment Variables

Add to your `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

## Dependencies

The feature uses existing dependencies:
- `@google/generative-ai` - Google's Generative AI SDK
- `@mui/material` - UI components
- `@mui/icons-material` - Icons

No additional package installation required.