# 🤖 AI Pokemon Card Generator Setup

## Overview

This implementation adds ultra-simplified AI card generation to PlayMoreTCG.com. Users just upload an image, type a Pokemon name, and get a complete authentic Pokemon card in seconds.

## Features

- **Ultra-Simple UX**: Upload image + Pokemon name = instant complete card
- **Authentic Results**: AI uses real Pokemon knowledge for accurate stats, types, and moves
- **Seamless Integration**: Works with existing card system and form components
- **Fully Editable**: Users can adjust any AI-generated values afterward
- **Error Handling**: Comprehensive error messages and retry functionality

## Setup Instructions

### 1. Install Dependencies

Install the required AI packages:

```bash
npm install @google/genai replicate
```

### 2. Environment Configuration

Create a `.env.local` file in the project root:

```bash
# Required: Google AI API Key for AI generation (card data)
GEMINI_API_KEY=your_gemini_api_key_here

# Required: Replicate API Token for image generation
REPLICATE_API_TOKEN=your_replicate_api_token_here
```

### 3. Get API Keys

#### Google AI API Key (for card data generation)

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a new API key
3. Add it to your `.env.local` file

#### Replicate API Token (for image generation)

1. Go to [Replicate](https://replicate.com)
2. Sign up/login and go to your [account settings](https://replicate.com/account/api-tokens)
3. Create a new API token
4. Add it to your `.env.local` file

### 4. Files Added/Modified

#### New Files:

- `src/features/cardEditor/cardOptions/components/atoms/SimpleAIGenerator/index.tsx` - Main AI generator component
- `src/features/cardEditor/cardOptions/components/atoms/SimpleAIGenerator/types.ts` - Type definitions
- `src/features/cardEditor/cardOptions/components/atoms/SimpleAIGenerator/utils.ts` - AI prompt and data processing
- `src/pages/api/generate-simple-card.ts` - API endpoint for AI generation

#### Modified Files:

- `src/features/cardEditor/cardOptions/components/CardOptionsForm/index.tsx` - Added AI generator to form

### 5. Usage

1. Go to the card creator page (`/creator`)
2. You'll see a new "🤖 AI Card Generator" section at the top
3. Upload a Pokemon image
4. Type the Pokemon name (e.g., "Pikachu", "Charizard")
5. Click "Generate Complete Card"
6. Wait ~3 seconds for AI to generate the complete card
7. The card preview updates instantly with all generated data
8. Adjust any fields manually if needed
9. Download your card!

## How It Works

### User Experience Flow

```
Upload Image → Type Pokemon Name → Click Generate → Complete Card Appears
```

### Technical Flow

1. **User Input**: Image upload + Pokemon name
2. **API Call**: POST to `/api/generate-simple-card` with Pokemon name
3. **AI Processing**: Google Gemini 2.0 Flash generates complete card data using Pokemon knowledge
4. **Data Population**: AI response populates all form fields via existing hooks
5. **Card Rendering**: Existing card display system renders the complete card
6. **User Refinement**: User can edit any generated values

### AI Prompt System

The AI receives a comprehensive prompt that includes:

- Pokemon name from user
- Complete JSON schema for card data
- Reference IDs for types, subtypes, energy costs
- Generation rules for authentic Pokemon cards
- Examples of proper card structure

### Generated Card Data

AI creates authentic cards with:

- **Stats**: HP, weakness, resistance, retreat cost based on Pokemon canon
- **Attacks**: 1-2 thematic moves with proper energy costs and effects
- **Abilities**: Special abilities for signature Pokemon (optional)
- **Metadata**: Pokedex stats, card numbers, illustrator credits
- **Type System**: Correct Pokemon type, evolution stage, rarity

## Example Results

### Input: "Charizard" + dragon artwork

**AI Output**:

- HP: 160, Fire type, Stage 2
- Attack 1: "Flamethrower" - 90 damage, costs 2 Fire + 1 Colorless
- Attack 2: "Dragon Rage" - 150 damage, discard 2 energy
- Weakness: Water, Retreat: 3
- Pokedex: Authentic height/weight/description

### Input: "Alakazam" + psychic artwork

**AI Output**:

- HP: 140, Psychic type, Stage 2
- Ability: "Psychic Power" - Draw extra cards
- Attack: "Mind Bend" - 80 damage + special effect
- Weakness: Dark, Retreat: 1

## Cost Considerations

- **FREE**: Google Gemini 2.0 Flash has generous free tier (15 requests/minute, 1500 requests/day)
- Single API call per card (very efficient)
- Much more cost-effective than OpenAI GPT-4
- Perfect for development and moderate production use

## Error Handling

The system handles:

- Missing API keys
- AI service downtime
- Invalid AI responses
- Network errors
- Malformed JSON from AI

## Customization Options

### Using Different AI Models

The current implementation uses `gemini-2.0-flash-exp`. You can modify the model in `/api/generate-simple-card.ts`:

```typescript
// Available Gemini models:
// - "gemini-2.0-flash-exp" (latest, most capable)
// - "gemini-1.5-flash" (fast, efficient)
// - "gemini-1.5-pro" (most capable, slower)

const response = await ai.models.generateContent({
  model: 'gemini-1.5-flash', // Change model here
  contents: generateCompleteCardPrompt(pokemonName.trim()),
  // ...
});
```

### Adjusting AI Creativity

Change the `temperature` parameter in the API call:

- `0.3` = More consistent/predictable cards
- `0.8` = More creative/varied cards (current setting)
- `1.0` = Maximum creativity

### Modifying Card Templates

Edit the prompt in `utils.ts` to change:

- HP ranges for different Pokemon types
- Attack naming conventions
- Energy cost balancing
- Card numbering schemes

## Troubleshooting

### "Gemini API key not configured"

- Ensure `.env.local` exists with `GEMINI_API_KEY=your_key`
- Restart the development server after adding environment variables

### "Failed to generate card"

- Check your Google AI API key is valid
- Verify internet connection
- Check Google AI Studio for API quota limits
- Try again (temporary API issues)

### Cards have wrong types/stats

- The AI uses canonical Pokemon knowledge
- For custom/fake Pokemon, the AI will make reasonable guesses
- You can manually edit any generated values

### Slow generation

- Normal response time is 1-3 seconds (Gemini is very fast!)
- If consistently slow, check your internet connection
- Consider switching to `gemini-1.5-flash` for even faster results

## Integration Notes

The AI generator seamlessly integrates with the existing system:

- Uses all existing form components and hooks
- Respects existing card type rules and logic
- Works with the existing download/share functionality
- Maintains all manual editing capabilities
- Follows the same data validation rules

This implementation provides the ultimate user experience: from idea to finished Pokemon card in under 10 seconds! 🚀
