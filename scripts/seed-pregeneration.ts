#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

async function seedPreGeneration() {
  console.log('🌱 Seeding Pre-Generation Pool');
  console.log('==============================');

  const packsToSeed = ['eldersigil', 'emberforged', 'tidebound'];
  const raritySlots: Array<'common' | 'uncommon' | 'rare'> = ['common', 'uncommon', 'rare'];
  
  let totalAdded = 0;

  for (const packSlug of packsToSeed) {
    console.log(`\nSeeding ${packSlug}...`);
    
    for (const raritySlot of raritySlots) {
      const cardsToAdd = raritySlot === 'common' ? 10 : raritySlot === 'uncommon' ? 5 : 3;
      
      for (let i = 0; i < cardsToAdd; i++) {
        try {
          const testCardData = {
            name: `${packSlug}${raritySlot}${i + 1}`,
            type: 'Electric',
            supertype: 'Pokémon',
            rarity: raritySlot === 'rare' ? 'Character Rare' : raritySlot === 'uncommon' ? 'Uncommon' : 'Common',
            hitpoints: 60 + (i * 10),
            illustrator: 'PlayMore TCG',
            description: `Pre-generated ${raritySlot} card for ${packSlug} pack`,
            packSlug,
            raritySlot,
          };

          const cardId = await poolService.addToPool(testCardData);
          totalAdded++;
          
          if (i === 0) {
            console.log(`  ✅ Added ${raritySlot} card with ID: ${cardId}`);
          }
        } catch (error) {
          console.error(`  ❌ Failed to add ${raritySlot} card ${i + 1}:`, error);
        }
      }
      
      console.log(`  📦 Added ${cardsToAdd} ${raritySlot} cards`);
    }
  }

  console.log(`\n✅ Seeding completed! Added ${totalAdded} cards total`);
  
  // Show final stats
  const stats = await poolService.getPoolStats();
  console.log('\nFinal Pool Stats:');
  stats.forEach(pack => {
    if (pack.total > 0) {
      console.log(`  ${pack.packSlug}: ${pack.common}c, ${pack.uncommon}u, ${pack.rare}r (total: ${pack.total})`);
    }
  });
}

seedPreGeneration().catch(console.error);