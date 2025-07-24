import { FC, useCallback, useState } from 'react';
import { Button } from '@mui/material';
import AccordionForm from '@components/AccordionForm';
import FileUploader from '@components/inputs/FileUploader';
import TextInput from '@components/inputs/TextInput';
import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { populateCardFromAI } from './utils';

const SimpleAIGenerator: FC = () => {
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
      populateCardFromAI(cardData, uploadedImage, cardOptions);

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  }, [uploadedImage, pokemonName, cardOptions]);

  return (
    <AccordionForm slug="simpleAI" header="🤖 AI Card Generator">
      <FileUploader
        label="Upload Pokemon Image"
        slug="pokemon-image"
        file={uploadedImage}
        onChange={setUploadedImage}
      />

      <TextInput
        label="Pokemon Name"
        slug="pokemon-name"
        value={pokemonName}
        onChange={setPokemonName}
      />

      <Button
        variant="contained"
        onClick={handleGenerate}
        disabled={!uploadedImage || !pokemonName.trim() || isGenerating}
        fullWidth
        sx={{ mt: 2 }}
      >
        {isGenerating
          ? 'Generating Complete Card...'
          : 'Generate Complete Card'}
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
