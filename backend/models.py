from datetime import datetime
from typing import Optional, Dict, Any, List, Union
from pydantic import BaseModel, field_validator
from enum import Enum
import json

# Card Models
class CardType(str, Enum):
    POKEMON = "Pokemon"
    TRAINER = "Trainer"
    ENERGY = "Energy"

class CardSupertype(str, Enum):
    POKEMON = "Pokemon"
    TRAINER = "Trainer" 
    ENERGY = "Energy"

class CardRarity(str, Enum):
    COMMON = "Common"
    UNCOMMON = "Uncommon"
    RARE = "Rare"
    RARE_HOLO = "Rare Holo"
    RARE_EX = "Rare EX"
    RARE_PRIME = "Rare Prime"
    LEGENDARY = "Legendary"

class Card(BaseModel):
    id: int
    name: str
    description: REDACTED_SECRET = None
    type: str
    subtype: REDACTED_SECRET = None
    supertype: str
    rarity: REDACTED_SECRET = None
    hitpoints: Optional[int] = None
    card_number: REDACTED_SECRET = None
    total_in_set: Optional[int] = None
    illustrator: REDACTED_SECRET = None
    dex_entry: REDACTED_SECRET = None
    dex_stats: Optional[Any] = None
    moves: Optional[Any] = None
    ability: Optional[Any] = None
    weakness: Optional[Any] = None
    resistance: Optional[Any] = None
    retreat_cost: Optional[int] = None
    image_data: Optional[Any] = None
    card_editor_state: Optional[Any] = None
    animation_url: REDACTED_SECRET = None
    animation_key: REDACTED_SECRET = None
    animation_prompt: REDACTED_SECRET = None
    animated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    is_public: bool = False
    user_id: REDACTED_SECRET = None
    source: str = "booster"
    
    @field_validator('dex_stats', 'moves', 'ability', 'weakness', 'resistance', 'image_data', 'card_editor_state', mode='before')
    def parse_json_fields(cls, v):
        """Parse JSON string fields if they are strings"""
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (json.JSONDecodeError, TypeError):
                return v
        return v

class CreateCardRequest(BaseModel):
    name: str
    description: REDACTED_SECRET = None
    type: str
    subtype: REDACTED_SECRET = None
    supertype: str
    rarity: REDACTED_SECRET = None
    hitpoints: Optional[int] = None
    illustrator: REDACTED_SECRET = None
    dex_entry: REDACTED_SECRET = None
    dex_stats: Optional[Dict[str, Any]] = None
    moves: Optional[List[Dict[str, Any]]] = None
    ability: Optional[Dict[str, Any]] = None
    weakness: Optional[List[Dict[str, Any]]] = None
    resistance: Optional[List[Dict[str, Any]]] = None
    retreat_cost: Optional[int] = None
    image_data: Optional[Dict[str, Any]] = None
    card_editor_state: Optional[Dict[str, Any]] = None
    is_public: bool = False
    user_id: str

# Marketplace Models
class MarketplaceStatus(str, Enum):
    ACTIVE = "active"
    SOLD = "sold"
    CANCELED = "canceled"

class MarketplaceListing(BaseModel):
    id: int
    card_id: int
    seller_user_id: str
    price_credits: int
    price_usd: float
    status: str = "active"
    buyer_user_id: REDACTED_SECRET = None
    sold_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CreateListingRequest(BaseModel):
    card_id: int
    price_usd: float

# Booster Models
class BoosterJobStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETE = "complete"
    FAILED = "failed"

class BoosterJob(BaseModel):
    id: int
    user_id: str
    status: str = "pending"
    result: Optional[Dict[str, Any]] = None
    error: REDACTED_SECRET = None
    worker_id: REDACTED_SECRET = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Credit Models
class CreditTransaction(BaseModel):
    id: int
    user_id: str
    delta: int
    reason: str
    job_id: Optional[int] = None
    created_at: datetime

# User Models
class User(BaseModel):
    user_id: str
    email: REDACTED_SECRET = None
    username: REDACTED_SECRET = None
    credits: int = 0
    is_active: bool = True
    created_at: datetime
    updated_at: datetime

# PayPal Models
class PayPalTransactionStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"

class PayPalTransaction(BaseModel):
    id: int
    user_id: str
    paypal_order_id: str
    paypal_capture_id: REDACTED_SECRET = None
    amount_usd: float
    listing_id: Optional[int] = None
    status: str = "pending"
    paypal_status: REDACTED_SECRET = None
    created_at: datetime
    updated_at: datetime

# Generation Models
class GenerateImageRequest(BaseModel):
    prompt: str
    negative_prompt: REDACTED_SECRET = None
    number_of_images: int = 1
    model: REDACTED_SECRET = None
    enforce_storage: bool = True

class GenerateCardRequest(BaseModel):
    pokemon_name: str