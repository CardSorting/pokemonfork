import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { FC, useCallback, useState } from 'react';
import FileUploader from '@components/inputs/FileUploader';
import TextInput from '@components/inputs/TextInput';
import AccordionForm from '@components/AccordionForm';
import LoadingButton from '../CardDownloader/atoms/LoadingButton';
import { SimpleAIGeneratorProps } from './types';
import { populateCardFromAI } from './utils';

const SimpleAIGenerator: FC<SimpleAIGeneratorProps> = ({ onGenerated }) => {
  const [uploadedImage, setUploadedImage] = useState<string>();
  const [pokemonName, setPokemonName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);

  const cardOptions = useCardOptions();

  const handleGenerate = useCallback(async () => {
    if (!uploadedImage || !pokemonName.trim()) return;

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
      populateCardFromAI(cardData, uploadedImage, cardOptions);

      setSuccess(true);
      onGenerated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  }, [uploadedImage, pokemonName, cardOptions, onGenerated]);

  const handleReset = useCallback(() => {
    setUploadedImage(undefined);
    setPokemonName('');
    setError(undefined);
    setSuccess(false);
  }, []);

  return (
    <AccordionForm slug="simpleAI" header="🤖 AI Card Generator">
      <FileUploader
        label="Upload Pokemon Image"
        slug="pokemon-image"
        file={uploadedImage}
        onChange={setUploadedImage}
        tooltipProps={{
          title: 'Upload Pokemon Artwork',
          children:
            'Upload any Pokemon artwork or image that will be used as the main card image',
        }}
      />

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
        disabled={!uploadedImage || !pokemonName.trim()}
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
            disabled={!uploadedImage || !pokemonName.trim()}
          >
            Try Again
          </LoadingButton>
        </div>
      )}
    </AccordionForm>
  );
};

export default SimpleAIGenerator;
