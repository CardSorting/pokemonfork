import { NextRequest, NextResponse } from 'next/server';
import { getOriginalPokemonPool, chooseRandom } from '../../../src/utils/pokemon-pool';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    
    if (action === 'random') {
      // Get a single random Pokemon name
      const pokemonNames = await getOriginalPokemonPool('');
      const randomName = chooseRandom(pokemonNames);
      return NextResponse.json({ name: randomName });
    } else {
      // Get all Pokemon names
      const pokemonNames = await getOriginalPokemonPool('');
      return NextResponse.json({ names: pokemonNames });
    }
  } catch (error) {
    console.error('Pokemon names API error:', error);
    
    // Fallback to a curated list if the service fails
    const fallbackNames = [
      'Pikachu', 'Charmander', 'Bulbasaur', 'Squirtle', 'Eevee', 'Gengar', 'Mewtwo',
      'Charizard', 'Blastoise', 'Venusaur', 'Alakazam', 'Machamp', 'Golem', 'Rapidash',
      'Snorlax', 'Dragonite', 'Mew', 'Typhlosion', 'Feraligatr', 'Meganium', 'Espeon',
      'Umbreon', 'Scizor', 'Heracross', 'Skarmory', 'Kingdra', 'Donphan', 'Blaziken',
      'Swampert', 'Sceptile', 'Gardevoir', 'Aggron', 'Milotic', 'Flygon', 'Salamence',
      'Metagross', 'Latios', 'Latias', 'Rayquaza', 'Torterra', 'Infernape', 'Empoleon',
      'Garchomp', 'Lucario', 'Dialga', 'Palkia', 'Giratina', 'Darkrai', 'Serperior',
      'Emboar', 'Samurott', 'Zoroark', 'Reshiram', 'Zekrom', 'Kyurem', 'Greninja',
      'Talonflame', 'Sylveon', 'Goodra', 'Xerneas', 'Yveltal', 'Decidueye', 'Incineroar',
      'Primarina', 'Lycanroc', 'Toxapex', 'Mimikyu', 'Kommo-o', 'Necrozma', 'Rillaboom',
      'Cinderace', 'Inteleon', 'Corviknight', 'Dragapult', 'Grimmsnarl', 'Alcremie'
    ];
    
    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    
    if (action === 'random') {
      const randomName = fallbackNames[Math.floor(Math.random() * fallbackNames.length)];
      return NextResponse.json({ name: randomName });
    } else {
      return NextResponse.json({ names: fallbackNames });
    }
  }
}