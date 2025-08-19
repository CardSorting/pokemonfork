import { FC, useCallback, useState } from 'react';
import { Button, Box, IconButton, Tooltip } from '@mui/material';
import { Casino } from '@mui/icons-material';
import AccordionForm from '@components/AccordionForm';
import TextInput from '@components/inputs/TextInput';
import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { populateCardFromAI } from './utils';
import { getOriginalPokemonPool, chooseRandom } from '../../../../../utils/pokemon-pool';

const SimpleAIGenerator: FC = () => {
  const [pokemonName, setPokemonName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingRandomName, setIsLoadingRandomName] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);

  const cardOptions = useCardOptions();

  const handleRandomName = useCallback(async () => {
    setIsLoadingRandomName(true);
    try {
      const pokemonNames = await getOriginalPokemonPool('');
      const randomName = chooseRandom(pokemonNames);
      setPokemonName(randomName);
    } catch (error) {
      console.error('Failed to get random Pokemon name:', error);
      // Fallback to a hardcoded list if the API fails
      const fallbackNames = ['Pikachu', 'Charmander', 'Bulbasaur', 'Squirtle', 'Eevee', 'Gengar', 'Mewtwo'];
      const randomName = chooseRandom(fallbackNames);
      setPokemonName(randomName);
    } finally {
      setIsLoadingRandomName(false);
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!pokemonName.trim()) return;

    setIsGenerating(true);
    setError(undefined);
    setSuccess(false);

    try {
      // Test the API call
      const response = await fetch('/api/generate-simple-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pokemonName: pokemonName.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate card');
      }

      const cardData = await response.json();

      // Populate ALL card fields
      populateCardFromAI(cardData, cardOptions);

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  }, [pokemonName, cardOptions]);

  return (
    <AccordionForm slug="simpleAI" header="🤖 AI Card Generator">
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
        <Box sx={{ flexGrow: 1 }}>
          <TextInput
            label="Pokemon Name"
            slug="pokemon-name"
            value={pokemonName}
            onChange={setPokemonName}
          />
        </Box>
        <Tooltip title="Random Pokemon Name">
          <IconButton
            onClick={handleRandomName}
            disabled={isLoadingRandomName}
            sx={{ mb: 0.5 }}
          >
            <Casino />
          </IconButton>
        </Tooltip>
      </Box>

      <Button
        variant="contained"
        onClick={handleGenerate}
        disabled={!pokemonName.trim() || isGenerating}
        fullWidth
        sx={{ mt: 2 }}
      >
        {isGenerating
          ? 'Generating Complete Card...'
          : 'Generate Complete Card (2 Credits)'}
      </Button>

      {success && (
        <div
          style={{
            color: 'green',
            marginTop: '8px',
            padding: '8px',
            backgroundColor: '#f0f8f0',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        >
          ✅ Card generated successfully! Check the preview and adjust any
          fields as needed.
        </div>
      )}

      {error && (
        <div
          style={{
            color: 'red',
            marginTop: '8px',
            padding: '8px',
            backgroundColor: '#fff0f0',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        >
          ❌ {error}
        </div>
      )}
    </AccordionForm>
  );
};

export default SimpleAIGenerator;
