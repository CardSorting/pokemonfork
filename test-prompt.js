// Simple test to see what the image prompt generation produces
const { generateImagePrompt } = require('./src/features/prompts/image-prompts.ts');

// Test with different creature names and types
const testCases = [
  { name: 'Firewing Dragon', typeId: 2, rarity: 'rare' },
  { name: 'Aqua Serpent', typeId: 3, rarity: 'uncommon' },
  { name: 'Thunder Bird', typeId: 4, rarity: 'common' },
  { name: 'Shadow Wolf', typeId: 7, rarity: 'rare' },
  { name: 'Crystal Golem', typeId: 8, rarity: 'uncommon' }
];

console.log('Testing Image Prompt Generation:\n');

testCases.forEach((testCase, index) => {
  console.log(`Test ${index + 1}: ${testCase.name} (Type: ${testCase.typeId}, Rarity: ${testCase.rarity})`);
  console.log('=' .repeat(60));
  
  try {
    const prompt = generateImagePrompt(testCase.name, testCase.rarity, { typeId: testCase.typeId });
    console.log('Generated Prompt:');
    console.log(prompt);
    console.log('\n');
  } catch (error) {
    console.error('Error:', error.message);
    console.log('\n');
  }
});
