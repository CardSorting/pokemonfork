import asyncpg
from typing import List, Optional, Dict, Any
from loguru import logger
from datetime import datetime

from models import Card, CreateCardRequest
from database import db

class CardService:
    """Service for handling card database operations"""
    
    async def create_card(self, card_data: CreateCardRequest) -> Optional[Card]:
        """Create a new card"""
        try:
            query = """
                INSERT INTO cards (
                    name, description, type, subtype, supertype, rarity, 
                    hitpoints, card_number, total_in_set, illustrator, 
                    dex_entry, dex_stats, moves, ability, weakness, 
                    resistance, retreat_cost, image_data, card_editor_state,
                    created_at, updated_at, is_public, user_id, source
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 
                    $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24
                ) RETURNING *
            """
            
            now = datetime.utcnow()
            result = await db.fetch_one(
                query,
                card_data.name,
                card_data.description,
                card_data.type,
                card_data.subtype,
                card_data.supertype,
                card_data.rarity,
                card_data.hitpoints,
                None,  # card_number
                None,  # total_in_set
                card_data.illustrator,
                card_data.dex_entry,
                card_data.dex_stats,
                card_data.moves,
                card_data.ability,
                card_data.weakness,
                card_data.resistance,
                card_data.retreat_cost,
                card_data.image_data,
                card_data.card_editor_state,
                now,
                now,
                card_data.is_public,
                card_data.user_id,
                "custom"
            )
            
            if result:
                return Card(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error creating card: {e}")
            return None
    
    async def get_card_by_id(self, card_id: int) -> Optional[Card]:
        """Get a card by ID"""
        try:
            query = "SELECT * FROM cards WHERE id = $1"
            result = await db.fetch_one(query, card_id)
            
            if result:
                return Card(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error fetching card {card_id}: {e}")
            return None
    
    async def get_cards_with_filters(
        self,
        is_public: Optional[bool] = None,
        user_id: REDACTED_SECRET = None,
        limit: int = 50,
        offset: int = 0,
        exclude_custom: bool = False
    ) -> List[Card]:
        """Get cards with optional filters"""
        try:
            conditions = []
            params = []
            param_count = 0
            
            if is_public is not None:
                param_count += 1
                conditions.append(f"is_public = ${param_count}")
                params.append(is_public)
            
            if user_id:
                param_count += 1
                conditions.append(f"user_id = ${param_count}")
                params.append(user_id)
            
            if exclude_custom:
                param_count += 1
                conditions.append(f"source = ${param_count}")
                params.append("booster")
            
            where_clause = ""
            if conditions:
                where_clause = "WHERE " + " AND ".join(conditions)
            
            # Add pagination parameters
            param_count += 1
            limit_param = f"${param_count}"
            params.append(max(1, min(50, limit)))
            
            param_count += 1
            offset_param = f"${param_count}"
            params.append(max(0, offset))
            
            query = f"""
                SELECT * FROM cards 
                {where_clause}
                ORDER BY created_at DESC 
                LIMIT {limit_param} OFFSET {offset_param}
            """
            
            results = await db.fetch_all(query, *params)
            return [Card(**dict(row)) for row in results]
            
        except Exception as e:
            logger.error(f"Error fetching cards with filters: {e}")
            return []
    
    async def get_cards_summary(
        self,
        is_public: Optional[bool] = None,
        user_id: REDACTED_SECRET = None,
        limit: int = 50,
        offset: int = 0,
        exclude_custom: bool = False
    ) -> List[Dict[str, Any]]:
        """Get card summaries with minimal fields"""
        try:
            conditions = []
            params = []
            param_count = 0
            
            if is_public is not None:
                param_count += 1
                conditions.append(f"is_public = ${param_count}")
                params.append(is_public)
            
            if user_id:
                param_count += 1
                conditions.append(f"user_id = ${param_count}")
                params.append(user_id)
            
            if exclude_custom:
                param_count += 1
                conditions.append(f"source = ${param_count}")
                params.append("booster")
            
            where_clause = ""
            if conditions:
                where_clause = "WHERE " + " AND ".join(conditions)
            
            # Add pagination parameters
            param_count += 1
            limit_param = f"${param_count}"
            params.append(max(1, min(50, limit)))
            
            param_count += 1
            offset_param = f"${param_count}"
            params.append(max(0, offset))
            
            query = f"""
                SELECT 
                    id, name, type, subtype, supertype, rarity, hitpoints,
                    is_public, created_at, card_editor_state, image_data,
                    illustrator, description, dex_stats, dex_entry, ability, moves
                FROM cards 
                {where_clause}
                ORDER BY created_at DESC 
                LIMIT {limit_param} OFFSET {offset_param}
            """
            
            results = await db.fetch_all(query, *params)
            return [dict(row) for row in results]
            
        except Exception as e:
            logger.error(f"Error fetching cards summary: {e}")
            return []
    
    async def search_cards_by_name(
        self,
        search_term: str,
        public_only: bool = True,
        limit: int = 50,
        offset: int = 0
    ) -> List[Card]:
        """Search cards by name"""
        try:
            conditions = [f"name ILIKE ${1}"]
            params = [f"%{search_term}%"]
            param_count = 1
            
            if public_only:
                param_count += 1
                conditions.append(f"is_public = ${param_count}")
                params.append(True)
            
            # Add pagination parameters
            param_count += 1
            limit_param = f"${param_count}"
            params.append(max(1, min(50, limit)))
            
            param_count += 1
            offset_param = f"${param_count}"
            params.append(max(0, offset))
            
            query = f"""
                SELECT * FROM cards 
                WHERE {" AND ".join(conditions)}
                ORDER BY created_at DESC 
                LIMIT {limit_param} OFFSET {offset_param}
            """
            
            results = await db.fetch_all(query, *params)
            return [Card(**dict(row)) for row in results]
            
        except Exception as e:
            logger.error(f"Error searching cards by name '{search_term}': {e}")
            return []
    
    async def search_cards_by_name_summary(
        self,
        search_term: str,
        public_only: bool = True,
        limit: int = 50,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Search cards by name (summary view)"""
        try:
            conditions = [f"name ILIKE ${1}"]
            params = [f"%{search_term}%"]
            param_count = 1
            
            if public_only:
                param_count += 1
                conditions.append(f"is_public = ${param_count}")
                params.append(True)
            
            # Add pagination parameters
            param_count += 1
            limit_param = f"${param_count}"
            params.append(max(1, min(50, limit)))
            
            param_count += 1
            offset_param = f"${param_count}"
            params.append(max(0, offset))
            
            query = f"""
                SELECT 
                    id, name, type, subtype, supertype, rarity, hitpoints,
                    is_public, created_at, card_editor_state, image_data,
                    illustrator, description, dex_stats, dex_entry, ability, moves
                FROM cards 
                WHERE {" AND ".join(conditions)}
                ORDER BY created_at DESC 
                LIMIT {limit_param} OFFSET {offset_param}
            """
            
            results = await db.fetch_all(query, *params)
            return [dict(row) for row in results]
            
        except Exception as e:
            logger.error(f"Error searching cards by name summary '{search_term}': {e}")
            return []
    
    async def update_card(
        self, 
        card_id: int, 
        updates: Dict[str, Any]
    ) -> Optional[Card]:
        """Update a card"""
        try:
            if not updates:
                return await self.get_card_by_id(card_id)
            
            # Always update the updated_at field
            updates['updated_at'] = datetime.utcnow()
            
            # Build dynamic update query
            set_clauses = []
            params = []
            param_count = 0
            
            for field, value in updates.items():
                param_count += 1
                set_clauses.append(f"{field} = ${param_count}")
                params.append(value)
            
            param_count += 1
            params.append(card_id)
            
            query = f"""
                UPDATE cards 
                SET {", ".join(set_clauses)}
                WHERE id = ${param_count}
                RETURNING *
            """
            
            result = await db.fetch_one(query, *params)
            
            if result:
                return Card(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error updating card {card_id}: {e}")
            return None
    
    async def delete_card(self, card_id: int) -> bool:
        """Delete a card"""
        try:
            query = "DELETE FROM cards WHERE id = $1"
            result = await db.execute(query, card_id)
            return "DELETE 1" in result
            
        except Exception as e:
            logger.error(f"Error deleting card {card_id}: {e}")
            return False
    
    async def get_cards_by_user_id(
        self, 
        user_id: str, 
        include_private: bool = False
    ) -> List[Card]:
        """Get cards by user ID"""
        try:
            conditions = ["user_id = $1"]
            params = [user_id]
            
            if not include_private:
                conditions.append("is_public = $2")
                params.append(True)
            
            query = f"""
                SELECT * FROM cards 
                WHERE {" AND ".join(conditions)}
                ORDER BY created_at DESC
            """
            
            results = await db.fetch_all(query, *params)
            return [Card(**dict(row)) for row in results]
            
        except Exception as e:
            logger.error(f"Error fetching cards for user {user_id}: {e}")
            return []
    
    async def get_public_cards(self, limit: int = 50, offset: int = 0) -> List[Card]:
        """Get public cards"""
        try:
            safe_limit = max(1, min(50, limit))
            safe_offset = max(0, offset)
            
            query = """
                SELECT * FROM cards 
                WHERE is_public = $1
                ORDER BY created_at DESC 
                LIMIT $2 OFFSET $3
            """
            
            results = await db.fetch_all(query, True, safe_limit, safe_offset)
            return [Card(**dict(row)) for row in results]
            
        except Exception as e:
            logger.error(f"Error fetching public cards: {e}")
            return []

# Global service instance
card_service = CardService()