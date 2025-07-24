import useCardOptions from '@cardEditor/cardOptions/hooks/useCardOptions';
import { FC, useCallback, useState } from 'react';
import TextInput from '@components/inputs/TextInput';
import AccordionForm from '@components/AccordionForm';
import LoadingButton from '../CardDownloader/atoms/LoadingButton';
import { SimpleAIGeneratorProps } from './types';
import { populateCardFromAI } from './utils';

const SimpleAIGenerator: FC<SimpleAIGeneratorProps> = ({ onGenerated }) => {
  const [pokemonName, setPokemonName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);

  const cardOptions = useCardOptions();

  const handleGenerate = useCallback(async () => {
    if (!pokemonName.trim()) return;

    setIsGenerating(true);
    setError(undefined);
    setSuccess(false);

    try {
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

      // Populate ALL card fields at once
      populateCardFromAI(cardData, cardOptions);

      setSuccess(true);
      onGenerated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  }, [pokemonName, cardOptions, onGenerated]);

  const handleReset = useCallback(() => {
    setPokemonName('');
    setError(undefined);
    setSuccess(false);
  }, []);

  return (
    <AccordionForm slug="simpleAI" header="🤖 AI Card Generator">
      <TextInput
        label="Pokemon Name"
        slug="pokemon-name"
        value={pokemonName}
        onChange={setPokemonName}
        tooltipProps={{
          title: 'Pokemon Name',
          children:
            'Enter the exact name of the Pokemon you want to create a card for',
        }}
      />

      <LoadingButton
        variant="contained"
        onClick={handleGenerate}
        isLoading={isGenerating}
        startIcon={null}
        disabled={!pokemonName.trim()}
        fullWidth
        sx={{ mt: 2 }}
      >
        {isGenerating
          ? 'Generating Complete Card...'
          : 'Generate Complete Card'}
      </LoadingButton>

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
          <LoadingButton
            variant="outlined"
            onClick={handleReset}
            isLoading={false}
            startIcon={null}
            sx={{ mt: 1, fontSize: '12px' }}
            size="small"
          >
            Generate Another Card
          </LoadingButton>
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
          <LoadingButton
            variant="outlined"
            onClick={handleGenerate}
            isLoading={false}
            startIcon={null}
            sx={{ mt: 1, fontSize: '12px' }}
            size="small"
            disabled={!pokemonName.trim()}
          >
            Try Again
          </LoadingButton>
        </div>
      )}
    </AccordionForm>
  );
};

export default SimpleAIGenerator;
