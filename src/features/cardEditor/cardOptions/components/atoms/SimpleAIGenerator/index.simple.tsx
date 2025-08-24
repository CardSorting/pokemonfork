import { FC, useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Fade,
  Grow,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AccountBalanceWallet,
  AutoAwesome,
  Casino,
  CheckCircle,
  DataObject,
  ErrorOutline,
  Palette,
  Psychology,
  Refresh,
  Send,
} from '@mui/icons-material';
import AccordionForm from '@components/AccordionForm';
import TextInput from '@components/inputs/TextInput';
import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { populateCardFromAI } from './utils';
import { getRandomPokemonName } from '../../../../../../utils/pokemon-pool-client';

// Generation steps for progress tracking
const GENERATION_STEPS = [
  { id: 'auth', label: 'Authenticating', icon: Send },
  { id: 'credits', label: 'Processing Credits', icon: AccountBalanceWallet },
  { id: 'ai', label: 'AI Analyzing Pokemon', icon: Psychology },
  { id: 'data', label: 'Generating Card Data', icon: DataObject },
  { id: 'populate', label: 'Applying to Card', icon: Palette },
];

const SimpleAIGenerator: FC = () => {
  const [pokemonName, setPokemonName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingRandomName, setIsLoadingRandomName] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [isLoadingCredits, setIsLoadingCredits] = useState(true);
  const [currentStep, setCurrentStep] = useState(-1);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(
    null,
  );

  const cardOptions = useCardOptions();

  // Helper functions for step management
  const advanceToStep = useCallback((stepId: string) => {
    const stepIndex = GENERATION_STEPS.findIndex(s => s.id === stepId);
    setCurrentStep(stepIndex);
  }, []);

  const completeStep = useCallback((stepId: string) => {
    setCompletedSteps(prev => [...prev, stepId]);
    setTimeout(() => {
      const stepIndex = GENERATION_STEPS.findIndex(s => s.id === stepId);
      if (stepIndex < GENERATION_STEPS.length - 1) {
        setCurrentStep(stepIndex + 1);
      }
    }, 500);
  }, []);

  const resetSteps = useCallback(() => {
    setCurrentStep(-1);
    setCompletedSteps([]);
    setGenerationStartTime(null);
  }, []);

  // Fetch user credits
  const fetchCredits = useCallback(async () => {
    try {
      const response = await fetch('/api/credits');
      if (response.ok) {
        const data = await response.json();
        setCredits(data.credits);
      }
    } catch (error) {
      console.error('Failed to fetch credits:', error);
    } finally {
      setIsLoadingCredits(false);
    }
  }, []);

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits]);

  const handleRandomName = useCallback(async () => {
    setIsLoadingRandomName(true);
    try {
      const randomName = await getRandomPokemonName();
      setPokemonName(randomName);
    } catch (error) {
      console.error('Failed to get random Pokemon name:', error);
    } finally {
      setIsLoadingRandomName(false);
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!pokemonName.trim()) return;

    setIsGenerating(true);
    setError(undefined);
    setSuccess(false);
    setGenerationStartTime(Date.now());
    resetSteps();

    try {
      // Step 1: Authentication
      advanceToStep('auth');
      await new Promise(resolve => setTimeout(resolve, 300));
      completeStep('auth');

      // Step 2: Credits processing
      advanceToStep('credits');
      await new Promise(resolve => setTimeout(resolve, 400));
      completeStep('credits');

      // Step 3: AI Analysis
      advanceToStep('ai');
      await new Promise(resolve => setTimeout(resolve, 600));
      completeStep('ai');

      // Step 4: Generate card data
      advanceToStep('data');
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
      completeStep('data');

      // Step 5: Apply to card
      advanceToStep('populate');
      await new Promise(resolve => setTimeout(resolve, 400));
      populateCardFromAI(cardData, cardOptions);
      completeStep('populate');

      setSuccess(true);
      // Refresh credits after successful generation
      fetchCredits();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
      resetSteps();
    } finally {
      setIsGenerating(false);
    }
  }, [
    pokemonName,
    cardOptions,
    advanceToStep,
    completeStep,
    resetSteps,
    fetchCredits,
  ]);

  const hasInsufficientCredits = credits !== null && credits < 25;
  const canGenerate =
    pokemonName.trim() && !isGenerating && !hasInsufficientCredits;
  const generationProgress = isGenerating
    ? ((currentStep + 1) / GENERATION_STEPS.length) * 100
    : 0;

  return (
    <AccordionForm slug="simpleAI" header="🤖 AI Card Generator">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {/* Credit Balance Section */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            backgroundColor: 'background.default',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <AccountBalanceWallet
                sx={{ fontSize: 24, color: 'primary.main' }}
              />
              <Typography variant="subtitle2" fontWeight={600}>
                Available Credits
              </Typography>
              {isLoadingCredits ? (
                <CircularProgress size={20} />
              ) : (
                <Chip
                  label={credits ?? 0}
                  color={hasInsufficientCredits ? 'error' : 'success'}
                  size="medium"
                  variant="filled"
                  sx={{ fontWeight: 600, minWidth: 50 }}
                />
              )}
            </Box>
            <Tooltip title="Refresh Balance">
              <span>
                <IconButton
                  size="small"
                  onClick={fetchCredits}
                  disabled={isLoadingCredits}
                  sx={{
                    backgroundColor: 'action.hover',
                    '&:hover': { backgroundColor: 'action.selected' },
                  }}
                >
                <Refresh sx={{ fontSize: 18 }} />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Paper>

        {/* Pokemon Name Input Section */}
        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2, fontWeight: 500 }}
          >
            🎯 Enter a Pokemon name or use the dice for random selection
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1.5 }}>
            <Box sx={{ flexGrow: 1 }}>
              <TextInput
                label="Pokemon Name"
                slug="pokemon-name"
                value={pokemonName}
                onChange={setPokemonName}
              />
            </Box>
            <Tooltip
              title={isLoadingRandomName ? 'Loading...' : 'Random Pokemon Name'}
            >
              <IconButton
                onClick={handleRandomName}
                disabled={isLoadingRandomName || isGenerating}
                sx={{
                  mb: 0.5,
                  width: 48,
                  height: 48,
                  backgroundColor: 'primary.main',
                  color: 'white',
                  '&:hover': {
                    backgroundColor: 'primary.dark',
                    transform: 'scale(1.05)',
                  },
                  '&:disabled': {
                    backgroundColor: 'action.disabledBackground',
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                {isLoadingRandomName ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <Casino />
                )}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Generation Progress with Detailed Steps */}
        <Collapse in={isGenerating}>
          <Paper
            elevation={1}
            sx={{
              p: 3,
              backgroundColor: 'primary.50',
              border: '2px solid',
              borderColor: 'primary.main',
              borderRadius: 3,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Box sx={{ position: 'relative' }}>
                <CircularProgress
                  variant="determinate"
                  value={generationProgress}
                  size={40}
                  thickness={4}
                  sx={{ color: 'primary.main' }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    right: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AutoAwesome sx={{ fontSize: 16, color: 'primary.main' }} />
                </Box>
              </Box>
              <Box sx={{ flexGrow: 1 }}>
                <Typography
                  variant="subtitle2"
                  color="primary"
                  fontWeight={600}
                >
                  Generating {pokemonName} Card
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {Math.round(generationProgress)}% Complete
                </Typography>
              </Box>
              {generationStartTime && (
                <Typography variant="caption" color="text.secondary">
                  {Math.floor((Date.now() - generationStartTime) / 1000)}s
                </Typography>
              )}
            </Box>

            {/* Step Progress */}
            <List dense sx={{ py: 0 }}>
              {GENERATION_STEPS.map((step, index) => {
                const isActive = currentStep === index;
                const isCompleted = completedSteps.includes(step.id);
                const IconComponent = step.icon;

                return (
                  <Grow key={step.id} in timeout={(index + 1) * 200}>
                    <ListItem
                      sx={{
                        px: 0,
                        opacity: isActive || isCompleted ? 1 : 0.4,
                        transition: 'all 0.3s ease-in-out',
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 40 }}>
                        {isCompleted ? (
                          <CheckCircle
                            sx={{ color: 'success.main', fontSize: 20 }}
                          />
                        ) : isActive ? (
                          <CircularProgress size={20} />
                        ) : (
                          <IconComponent
                            sx={{ color: 'text.secondary', fontSize: 20 }}
                          />
                        )}
                      </ListItemIcon>
                      <ListItemText
                        primary={step.label}
                        primaryTypographyProps={{
                          variant: 'body2',
                          fontWeight: isActive ? 600 : 400,
                          color: isCompleted
                            ? 'success.main'
                            : isActive
                            ? 'primary.main'
                            : 'text.secondary',
                        }}
                      />
                    </ListItem>
                  </Grow>
                );
              })}
            </List>
          </Paper>
        </Collapse>

        {/* Generate Button */}
        <Button
          variant="contained"
          onClick={handleGenerate}
          disabled={!canGenerate}
          fullWidth
          size="large"
          startIcon={
            isGenerating ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              <AutoAwesome />
            )
          }
          sx={{
            py: 2,
            fontSize: '1.1rem',
            fontWeight: 700,
            textTransform: 'none',
            borderRadius: 3,
            background: hasInsufficientCredits
              ? 'linear-gradient(135deg, #f44336 0%, #e57373 100%)'
              : isGenerating
              ? 'linear-gradient(135deg, #4caf50 0%, #81c784 100%)'
              : 'linear-gradient(135deg, #2196f3 0%, #64b5f6 100%)',
            boxShadow: hasInsufficientCredits
              ? '0 4px 12px rgba(244, 67, 54, 0.3)'
              : '0 4px 12px rgba(33, 150, 243, 0.3)',
            '&:hover': {
              background: hasInsufficientCredits
                ? 'linear-gradient(135deg, #d32f2f 0%, #f44336 100%)'
                : isGenerating
                ? 'linear-gradient(135deg, #388e3c 0%, #4caf50 100%)'
                : 'linear-gradient(135deg, #1976d2 0%, #2196f3 100%)',
              transform: 'translateY(-2px)',
              boxShadow: hasInsufficientCredits
                ? '0 6px 20px rgba(244, 67, 54, 0.4)'
                : '0 6px 20px rgba(33, 150, 243, 0.4)',
            },
            '&:disabled': {
              background: 'rgba(0, 0, 0, 0.12)',
              transform: 'none',
              boxShadow: 'none',
            },
            transition: 'all 0.3s ease-in-out',
          }}
        >
          {isGenerating
            ? 'Generating Complete Card...'
            : hasInsufficientCredits
            ? 'Insufficient Credits (Need 2)'
            : 'Generate Complete Card (2 Credits)'}
        </Button>

        {/* Feedback Messages */}
        <Fade in={success}>
          <Alert
            severity="success"
            variant="filled"
            icon={<CheckCircle />}
            sx={{
              fontSize: '0.875rem',
              borderRadius: 2,
              '& .MuiAlert-icon': { fontSize: 20 },
            }}
            onClose={() => setSuccess(false)}
          >
            <Typography variant="subtitle2" fontWeight={600}>
              Card Generated Successfully! 🎉
            </Typography>
            <Typography variant="body2">
              Check the preview and adjust any fields as needed.
            </Typography>
          </Alert>
        </Fade>

        <Fade in={!!error}>
          <Alert
            severity="error"
            variant="filled"
            icon={<ErrorOutline />}
            sx={{
              fontSize: '0.875rem',
              borderRadius: 2,
              '& .MuiAlert-icon': { fontSize: 20 },
            }}
            onClose={() => setError(undefined)}
          >
            <Typography variant="subtitle2" fontWeight={600}>
              Generation Failed
            </Typography>
            <Typography variant="body2">{error}</Typography>
          </Alert>
        </Fade>

        <Fade in={hasInsufficientCredits && !error}>
          <Alert
            severity="warning"
            variant="outlined"
            sx={{
              fontSize: '0.875rem',
              borderRadius: 2,
              borderWidth: 2,
            }}
          >
            <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
              Insufficient Credits 💳
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
              You need <strong>25 credits</strong> to generate a card with AI.
              {credits !== null && (
                <>
                  {' '}
                  You currently have <strong>{credits} credits</strong>.
                </>
              )}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Get credits to unlock AI card generation, booster packs, and card
              animations.
            </Typography>
            <Button
              variant="contained"
              size="small"
              onClick={() => window.open('/credits', '_blank')}
              sx={{
                borderRadius: 2,
                background: 'linear-gradient(45deg, #4CAF50 30%, #45a049 90%)',
                '&:hover': {
                  background:
                    'linear-gradient(45deg, #45a049 30%, #4CAF50 90%)',
                },
              }}
            >
              Purchase Credits
            </Button>
          </Alert>
        </Fade>

        {/* Enhanced Help Text */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            backgroundColor: 'info.50',
            border: '1px solid',
            borderColor: 'info.200',
            borderRadius: 2,
            textAlign: 'center',
          }}
        >
          <Typography variant="caption" color="info.dark" fontWeight={500}>
            ✨ AI will intelligently generate stats, moves, abilities, and
            descriptions based on the Pokemon name
          </Typography>
        </Paper>
      </Box>
    </AccordionForm>
  );
};

export default SimpleAIGenerator;
