"""
AI Generation services for card data, images, and names
Handles Gemini AI and Replicate API integrations
"""

import os
import re
import json
import base64
import asyncio
import aiohttp
import random
from typing import Dict, List, Optional, Any, Tuple
from dataclasses import dataclass, asdict
from datetime import datetime

# Canonical Pokemon names (first 151)
CANONICAL_POKEMON_NAMES = {
    'Bulbasaur', 'Ivysaur', 'Venusaur', 'Charmander', 'Charmeleon', 'Charizard',
    'Squirtle', 'Wartortle', 'Blastoise', 'Caterpie', 'Metapod', 'Butterfree',
    'Weedle', 'Kakuna', 'Beedrill', 'Pidgey', 'Pidgeotto', 'Pidgeot',
    'Rattata', 'Raticate', 'Spearow', 'Fearow', 'Ekans', 'Arbok',
    'Pikachu', 'Raichu', 'Sandshrew', 'Sandslash', 'Nidoran♀', 'Nidorina',
    'Nidoqueen', 'Nidoran♂', 'Nidorino', 'Nidoking', 'Cleffa', 'Clefairy',
    'Clefable', 'Vulpix', 'Ninetales', 'Jigglypuff', 'Wigglytuff', 'Zubat',
    'Golbat', 'Oddish', 'Gloom', 'Vileplume', 'Paras', 'Parasect',
    'Venonat', 'Venomoth', 'Diglett', 'Dugtrio', 'Meowth', 'Persian',
    'Psyduck', 'Golduck', 'Mankey', 'Primeape', 'Growlithe', 'Arcanine',
    'Poliwag', 'Poliwhirl', 'Poliwrath', 'Abra', 'Kadabra', 'Alakazam',
    'Machop', 'Machoke', 'Machamp', 'Bellsprout', 'Weepinbell', 'Victreebel',
    'Tentacool', 'Tentacruel', 'Geodude', 'Graveler', 'Golem', 'Ponyta',
    'Rapidash', 'Slowpoke', 'Slowbro', 'Magnemite', 'Magneton', 'Farfetch\'d',
    'Doduo', 'Dodrio', 'Seel', 'Dewgong', 'Grimer', 'Muk',
    'Shellder', 'Cloyster', 'Gastly', 'Haunter', 'Gengar', 'Drowzee',
    'Hypno', 'Krabby', 'Kingler', 'Voltorb', 'Electrode', 'Exeggcute',
    'Exeggutor', 'Cubone', 'Marowak', 'Hitmonlee', 'Hitmonchan', 'Lickitung',
    'Koffing', 'Weezing', 'Rhyhorn', 'Rhydon', 'Chansey', 'Tangela',
    'Kangaskhan', 'Horsea', 'Seadra', 'Goldeen', 'Seaking', 'Staryu',
    'Starmie', 'Mr. Mime', 'Scyther', 'Jynx', 'Electabuzz', 'Magmar',
    'Pinsir', 'Tauros', 'Magikarp', 'Gyarados', 'Lapras', 'Ditto',
    'Vaporeon', 'Jolteon', 'Flareon', 'Omanyte', 'Omastar', 'Kabuto',
    'Kabutops', 'Aerodactyl', 'Snorlax', 'Articuno', 'Zapdos', 'Moltres',
    'Dratini', 'Dragonair', 'Dragonite', 'Mewtwo', 'Mew'
}

@dataclass
class Move:
    name: str
    description: str
    damage_amount: int
    damage_modifier: REDACTED_SECRET
    energy_cost: List[Dict[str, int]]

@dataclass
class GeneratedCardData:
    name: str
    subname: REDACTED_SECRET
    hitpoints: int
    supertype_id: int
    type_id: int
    subtype_id: int
    variation_id: Optional[int]
    rarity_id: Optional[int]
    weakness_type_id: Optional[int]
    resistance_type_id: Optional[int]
    retreat_cost: Optional[int]
    illustrator: REDACTED_SECRET
    card_number: REDACTED_SECRET
    total_in_set: REDACTED_SECRET
    dex_stats: REDACTED_SECRET
    dex_entry: REDACTED_SECRET
    description: REDACTED_SECRET
    has_ability: bool
    ability: Optional[Dict[str, str]]
    move1: Optional[Dict[str, Any]]
    has_move2: bool
    move2: Optional[Dict[str, Any]]

class GenerationService:
    """Service for AI-powered generation of Pokemon card content"""
    
    def __init__(self):
        self.gemini_api_key = os.getenv('GOOGLE_AI_API_KEY')
        self.replicate_api_token = os.getenv('REPLICATE_API_TOKEN')
    
    def is_canonical_pokemon_name(self, name: str) -> bool:
        """Check if a Pokemon name is canonical"""
        return name in CANONICAL_POKEMON_NAMES
    
    def determine_type_from_name(self, name: str) -> int:
        """Determine Pokemon type ID from name characteristics"""
        name_lower = name.lower()
        
        if any(word in name_lower for word in ['fire', 'flame', 'burn']):
            return 2  # Fire
        elif any(word in name_lower for word in ['water', 'aqua', 'sea']):
            return 3  # Water
        elif any(word in name_lower for word in ['grass', 'leaf', 'plant']):
            return 1  # Grass
        elif any(word in name_lower for word in ['electric', 'shock', 'bolt']):
            return 4  # Lightning
        elif any(word in name_lower for word in ['psychic', 'mind', 'psy']):
            return 5  # Psychic
        elif any(word in name_lower for word in ['fight', 'punch', 'kick']):
            return 6  # Fighting
        elif any(word in name_lower for word in ['dark', 'shadow', 'night']):
            return 7  # Dark
        elif any(word in name_lower for word in ['metal', 'steel', 'iron']):
            return 8  # Metal
        elif any(word in name_lower for word in ['dragon', 'draco']):
            return 9  # Dragon
        elif any(word in name_lower for word in ['fairy', 'magic', 'pixie']):
            return 10  # Fairy
        
        # Default based on name hash
        name_hash = sum(ord(c) for c in name)
        return (name_hash % 11) + 1
    
    def get_weakness_type(self, type_id: int) -> int:
        """Get weakness type for a given type"""
        weakness_map = {
            1: 2,   # Grass -> Fire
            2: 3,   # Fire -> Water
            3: 4,   # Water -> Lightning
            4: 6,   # Lightning -> Fighting
            5: 7,   # Psychic -> Dark
            6: 5,   # Fighting -> Psychic
            7: 6,   # Dark -> Fighting
            8: 2,   # Metal -> Fire
            9: 10,  # Dragon -> Fairy
            10: 8,  # Fairy -> Metal
            11: 6,  # Colorless -> Fighting
        }
        return weakness_map.get(type_id, 6)
    
    def get_resistance_type(self, type_id: int) -> Optional[int]:
        """Get resistance type for a given type"""
        resistance_map = {
            2: 1,   # Fire resists Grass
            3: 2,   # Water resists Fire
            4: 8,   # Lightning resists Metal
            8: 1,   # Metal resists Grass
            9: 3,   # Dragon resists Water
        }
        return resistance_map.get(type_id)
    
    def generate_fallback_card_data(self, pokemon_name: str) -> GeneratedCardData:
        """Generate fallback card data when AI fails"""
        print(f"[GenerationService] Creating fallback card for: {pokemon_name}")
        
        safe_name = pokemon_name.strip() if pokemon_name else 'MysteryMon'
        name_hash = sum(ord(c) for c in safe_name)
        seed = name_hash % 1000
        
        type_id = self.determine_type_from_name(safe_name)
        
        return GeneratedCardData(
            name=safe_name,
            subname=None,
            hitpoints=60 + (seed % 61),  # 60-120
            supertype_id=1,
            type_id=type_id,
            subtype_id=1,
            variation_id=None,
            rarity_id=8,  # Character Rare
            weakness_type_id=self.get_weakness_type(type_id),
            resistance_type_id=self.get_resistance_type(type_id),
            retreat_cost=1 + (seed % 3),  # 1-3
            illustrator='PlayMore TCG',
            card_number=str((seed % 900) + 100).zfill(3),  # 100-999
            total_in_set=str(151 + (seed % 50)),  # 151-200
            dex_stats="Height: {}  Weight: {} lbs".format(
                ['1\'08"', '2\'04"', '3\'03"', '4\'07"', '5\'11"'][seed % 5],
                [15.4, 32.6, 68.3, 125.7, 198.4][seed % 5]
            ),
            dex_entry=self.generate_fallback_dex_entry(safe_name, type_id),
            description=f"{safe_name} is a unique Pokemon discovered through AI generation.",
            has_ability=False,
            ability=None,
            move1=self.generate_fallback_move(safe_name, type_id, 1, seed),
            has_move2=True,
            move2=self.generate_fallback_move(safe_name, type_id, 2, seed)
        )
    
    def generate_fallback_dex_entry(self, name: str, type_id: int) -> str:
        """Generate fallback Pokedex entry"""
        type_names = ['', 'Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Dark', 'Metal', 'Dragon', 'Fairy', 'Normal']
        type_name = type_names[type_id] if type_id < len(type_names) else 'Normal'
        
        is_unique = not self.is_canonical_pokemon_name(name)
        
        if is_unique:
            unique_templates = [
                f"A newly discovered {type_name}-type Pokemon with mysterious origins and extraordinary abilities.",
                f"Emerged from ancient legends, wielding powerful {type_name}-type energy in ways never seen before.",
                f"Possesses an otherworldly connection to {type_name}-type forces, making it a truly unique specimen.",
                f"Combines ancient wisdom with modern {type_name}-type mastery, creating a Pokemon unlike any other.",
                f"Channels pure {type_name}-type essence, its very presence altering the environment around it.",
            ]
            name_hash = sum(ord(c) for c in name)
            return unique_templates[name_hash % len(unique_templates)]
        else:
            templates = [
                f"A {type_name}-type creature known for its mysterious abilities and gentle nature.",
                f"Has adapted to thrive in various environments using its {type_name}-type powers.",
                f"Possesses unique {type_name}-type abilities that set it apart from other creatures.",
                f"Recognized for its distinctive appearance and loyal personality.",
                f"Uses {type_name}-type energy to protect its territory and allies.",
            ]
            name_hash = sum(ord(c) for c in name)
            return templates[name_hash % len(templates)]
    
    def generate_fallback_move(self, name: str, type_id: int, move_number: int, seed: int) -> Dict[str, Any]:
        """Generate fallback move data"""
        is_unique = not self.is_canonical_pokemon_name(name)
        
        if is_unique:
            if move_number == 1:
                move_names = ['Power Strike', 'Energy Burst', 'Wild Rush', 'Force Pulse', 'Power Surge']
                descriptions = [
                    'Channels unique energy into a focused strike.',
                    'Unleashes a burst of mysterious power.',
                    'Rushes forward with otherworldly speed.',
                    'Emits a pulse of ancient energy.',
                    'Surges with primal force.',
                ]
            else:
                move_names = ['Mystic Nova', 'Primal Tempest', 'Force Cataclysm', 'Energy Apocalypse', 'Origin Genesis']
                type_names = ['', 'Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Dark', 'Metal', 'Dragon', 'Fairy', 'Normal']
                type_name = type_names[type_id] if type_id < len(type_names) else 'Normal'
                descriptions = [
                    f'Creates a nova of pure {type_name} energy.',
                    f'Summons a tempest of legendary power.',
                    f'Triggers a cataclysm of {type_name} force.',
                    f'Brings forth an apocalypse of energy.',
                    f'Awakens the genesis of {type_name} power.',
                ]
        else:
            if move_number == 1:
                move_names = ['Quick Strike', 'Energy Burst', 'Swift Attack', 'Power Jab', 'Rapid Assault']
                descriptions = [
                    'A quick and precise attack.',
                    'Strikes with focused energy.',
                    'A swift offensive move.',
                    'Delivers a fast strike.',
                    'Attacks with great speed.',
                ]
            else:
                move_names = ['Mega Blast', 'Ultimate Strike', 'Power Beam', 'Final Impact', 'Super Charge']
                type_names = ['', 'Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Dark', 'Metal', 'Dragon', 'Fairy', 'Normal']
                type_name = type_names[type_id] if type_id < len(type_names) else 'Normal'
                descriptions = [
                    f'Unleashes the full power of {type_name} energy.',
                    f'A devastating {type_name}-type attack.',
                    f'Channels all energy into one powerful strike.',
                    f'The ultimate expression of {type_name} power.',
                    f'A finale attack using concentrated {type_name} force.',
                ]
        
        move_index = (seed + move_number) % 5
        
        if move_number == 1:
            return {
                'name': move_names[move_index],
                'description': descriptions[move_index],
                'damageAmount': 20 + (seed % 21),  # 20-40
                'damageModifier': None,
                'energyCost': [{'amount': 1 + (seed % 2), 'typeId': type_id}]  # 1-2 energy
            }
        else:
            return {
                'name': move_names[move_index],
                'description': descriptions[move_index],
                'damageAmount': 60 + (seed % 41),  # 60-100
                'damageModifier': None,
                'energyCost': [
                    {'amount': 2 + (seed % 2), 'typeId': type_id},  # 2-3 type energy
                    {'amount': 1, 'typeId': 11}  # 1 colorless
                ]
            }
    
    def generate_complete_card_prompt(self, pokemon_name: str) -> str:
        """Generate the complete prompt for AI card generation"""
        # Input validation
        if not pokemon_name or not isinstance(pokemon_name, str):
            raise ValueError('Pokemon name must be a non-empty string')
        
        safe_pokemon_name = pokemon_name.strip()
        if not safe_pokemon_name or len(safe_pokemon_name) > 50:
            raise ValueError('Pokemon name must be 1-50 characters')
        
        # Sanitize name
        sanitized_name = re.sub(r'["\'`\\]', '', safe_pokemon_name)
        is_unique = not self.is_canonical_pokemon_name(sanitized_name)
        
        return f'''Generate a complete Pokemon TCG card for "{sanitized_name}". {
            f'Since "{sanitized_name}" is a unique, newly discovered Pokemon, create imaginative and creative data based on its name characteristics and inferred type.' if is_unique 
            else f'Use your knowledge of this Pokemon to create authentic data.'
        }

IMPORTANT RESTRICTIONS:
- NO ABILITIES: hasAbility must be false and ability must be null
- Generate ONLY basic Pokemon with moves, no special abilities
- POKEDEX ENTRY: Never use "this Pokemon" or "this creature" - always refer to {sanitized_name} by name
{f'- For unique Pokemon, create imaginative descriptions that feel authentic and specific to the creature.' if is_unique else ''}

FORBIDDEN VALUES - DO NOT USE THESE:
- dexEntry: "When several of these Pokémon gather, their electricity can build and cause lightning storms."
- dexStats: "Height: 1'04\\" Weight: 13.2 lbs"  
- cardNumber: "001"
- totalInSet: "150"
- hitpoints: 120
- typeId: 4 (unless {pokemon_name} is actually Electric-type)
- hasAbility: true (NEVER set this to true)
- ability: any non-null value (MUST be null)

Return ONLY this JSON with values specific to {pokemon_name}:

{{
  "name": "{pokemon_name}",
  "subname": null,
  "hitpoints": 80,
  "supertypeId": 1,
  "typeId": 1,
  "subtypeId": 1,
  "variationId": null,
  "rarityId": null,
  "weaknessTypeId": 2,
  "resistanceTypeId": null,
  "retreatCost": 2,
  "illustrator": "PlayMore TCG",
  "cardNumber": "042",
  "totalInSet": "180",
  "dexStats": "Height: 3'07\\" Weight: 64.0 lbs",
  "dexEntry": "Bulbasaur harnesses the power of plants and sunlight for its incredible strength.",
  "description": null,
  "hasAbility": false,
  "ability": null,
  "move1": {{
    "name": "Vine Whip",
    "description": "A basic attack using strong vines.",
    "damageAmount": 40,
    "damageModifier": null,
    "energyCost": [{{"amount": 2, "typeId": 1}}]
  }},
  "hasMove2": true,
  "move2": {{
    "name": "Solar Beam",
    "description": "Charges energy from the sun to attack.",
    "damageAmount": 90,
    "damageModifier": null,
    "energyCost": [{{"amount": 3, "typeId": 1}}, {{"amount": 1, "typeId": 11}}]
  }}
}}

Replace ALL VALUES with data appropriate for {sanitized_name}:
- hitpoints: Based on {pokemon_name}'s size/strength
- typeId: {pokemon_name}'s primary type (1=Grass, 2=Fire, 3=Water, 4=Lightning, 5=Psychic, 6=Fighting, 7=Dark, 8=Metal, 9=Dragon, 10=Fairy, 11=Colorless)
- weaknessTypeId: Type strong against {pokemon_name}
- resistanceTypeId: Type weak against {pokemon_name} (or null)
- retreatCost: Based on {pokemon_name}'s mobility
- cardNumber: Random 3-digit number
- totalInSet: Random number 150-200
- dexStats: {sanitized_name}'s actual height/weight
- dexEntry: {
    f'Creative description of {sanitized_name} that feels authentic and specific (avoid generic references like "this Pokemon")' if is_unique
    else f'Unique description of {sanitized_name} (write about the creature directly, avoid generic references like "this Pokemon")'
}
- move1/move2: {
    f'Creative attacks that {sanitized_name} would use based on its name and inferred abilities' if is_unique
    else f'Attacks {pokemon_name} would actually use'
}

{
    f'For "{sanitized_name}", analyze the name to infer its type and characteristics, then create imaginative but believable Pokemon data.' if is_unique
    else f'Generate unique, accurate data for {sanitized_name}!'
}'''
    
    async def generate_card_data_with_ai(self, pokemon_name: str) -> GeneratedCardData:
        """Generate card data using Gemini AI"""
        if not self.gemini_api_key:
            raise ValueError('Google AI API key not configured')
        
        prompt = self.generate_complete_card_prompt(pokemon_name)
        
        async with aiohttp.ClientSession() as session:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={self.gemini_api_key}"
            
            payload = {
                "contents": [{
                    "parts": [{"text": prompt}]
                }],
                "generationConfig": {
                    "temperature": 0.7,
                    "topK": 40,
                    "topP": 0.95,
                    "maxOutputTokens": 2048
                }
            }
            
            try:
                async with session.post(url, json=payload, timeout=60) as response:
                    if not response.ok:
                        raise Exception(f"Gemini API error: {response.status}")
                    
                    result = await response.json()
                    
                    if 'candidates' not in result or not result['candidates']:
                        raise Exception('No candidates in Gemini response')
                    
                    text_content = result['candidates'][0]['content']['parts'][0]['text']
                    
                    # Extract JSON from response
                    json_start = text_content.find('{')
                    json_end = text_content.rfind('}') + 1
                    
                    if json_start == -1 or json_end == 0:
                        raise Exception('No valid JSON found in AI response')
                    
                    json_text = text_content[json_start:json_end]
                    card_data_dict = json.loads(json_text)
                    
                    # Convert to our dataclass format with proper key mapping
                    converted_data = {
                        'name': card_data_dict.get('name', pokemon_name),
                        'subname': card_data_dict.get('subname'),
                        'hitpoints': card_data_dict.get('hitpoints', 70),
                        'supertype_id': card_data_dict.get('supertypeId', 1),
                        'type_id': card_data_dict.get('typeId', 11),
                        'subtype_id': card_data_dict.get('subtypeId', 1),
                        'variation_id': card_data_dict.get('variationId'),
                        'rarity_id': card_data_dict.get('rarityId', 8),
                        'weakness_type_id': card_data_dict.get('weaknessTypeId'),
                        'resistance_type_id': card_data_dict.get('resistanceTypeId'),
                        'retreat_cost': card_data_dict.get('retreatCost'),
                        'illustrator': card_data_dict.get('illustrator', 'PlayMore TCG'),
                        'card_number': card_data_dict.get('cardNumber'),
                        'total_in_set': card_data_dict.get('totalInSet'),
                        'dex_stats': card_data_dict.get('dexStats'),
                        'dex_entry': card_data_dict.get('dexEntry'),
                        'description': card_data_dict.get('description'),
                        'has_ability': False,  # Always false per requirements
                        'ability': None,       # Always null per requirements
                        'move1': card_data_dict.get('move1'),
                        'has_move2': card_data_dict.get('hasMove2', True),
                        'move2': card_data_dict.get('move2')
                    }
                    
                    return GeneratedCardData(**converted_data)
                    
            except asyncio.TimeoutError:
                raise Exception('Gemini AI API timeout')
            except Exception as e:
                raise Exception(f"Failed to generate card data: {str(e)}")
    
    async def generate_simple_card_data(self, pokemon_name: str, max_retries: int = 2) -> GeneratedCardData:
        """Generate card data with fallbacks"""
        print(f"[GenerationService] Starting generation for: {pokemon_name}")
        
        # Try AI generation first
        for attempt in range(max_retries + 1):
            try:
                return await self.generate_card_data_with_ai(pokemon_name)
            except Exception as e:
                print(f"[GenerationService] Attempt {attempt + 1} failed for {pokemon_name}: {str(e)}")
                if attempt == max_retries:
                    print(f"[GenerationService] AI generation failed, using fallback for: {pokemon_name}")
                    return self.generate_fallback_card_data(pokemon_name)
                await asyncio.sleep(1)  # Brief delay between retries
        
        # Should never reach here, but just in case
        return self.generate_fallback_card_data(pokemon_name)

# Singleton instance
generation_service_instance = None

def get_generation_service() -> GenerationService:
    """Get singleton instance of generation service"""
    global generation_service_instance
    if generation_service_instance is None:
        generation_service_instance = GenerationService()
    return generation_service_instance

# Global service instance for compatibility
generation_service = get_generation_service()