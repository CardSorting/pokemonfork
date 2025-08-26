from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from services import CreditService
from database import db
from loguru import logger
import httpx
import time

generation_bp = Blueprint("generation", url_prefix="/generation")

@generation_bp.post("/simple-card")
@require_auth
async def generate_simple_card(request):
    """
    High-performance AI card generation endpoint
    """
    try:
        user = request.ctx.user
        user_id = user["id"]
        
        body = request.json
        pokemon_name = body.get('pokemonName', '').strip()
        
        if not pokemon_name:
            return sanic_json({"error": "Pokemon name is required"}, status=400)
        
        # Configuration
        ai_generation_cost = request.app.config.get("AI_GENERATION_COST_CREDITS", 50)
        
        # Check credits
        if not await CreditService.has_enough_credits(user_id, ai_generation_cost):
            balance_info = await CreditService.get_balance(user_id)
            balance = balance_info["balance"] if balance_info else 0
            
            return sanic_json({
                "error": "Insufficient credits for AI card generation.",
                "required": ai_generation_cost,
                "available": balance,
                "message": f"{ai_generation_cost} credits are required to generate a complete card with AI. You currently have {balance} credits.",
                "suggestedAction": "purchase_credits"
            }, status=402)
        
        # Deduct credits before generation
        deduction_result = await CreditService.deduct_credits(
            user_id, ai_generation_cost, "ai_generation"
        )
        
        if not deduction_result["success"]:
            return sanic_json(
                {"error": f"Failed to process credits: {deduction_result['error']}"},
                status=500
            )
        
        try:
            generation_start_time = time.time()
            
            # Call NextJS generation service
            nextjs_url = request.app.config.get("NEXTJS_URL", "http://localhost:3000")
            
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{nextjs_url}/api/generate-card-data",
                    json={"pokemonName": pokemon_name, "userId": user_id}
                )
                
                if response.status_code != 200:
                    raise Exception(f"Generation service returned {response.status_code}: {response.text}")
                
                card_data = response.json()
            
            generation_end_time = time.time()
            generation_time_ms = int((generation_end_time - generation_start_time) * 1000)
            
            # Save generated card to database for analytics
            try:
                await db.execute(
                    """
                    INSERT INTO generated_cards (user_id, pokemon_name, generated_data, generation_time_ms, raw_ai_response, created_at)
                    VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
                    """,
                    user_id, pokemon_name, card_data, generation_time_ms, card_data
                )
            except Exception as save_error:
                logger.warning(f"Failed to save generated card: {save_error}")
                # Don't fail the request if saving fails
            
            logger.info(f"Generated card for {pokemon_name} in {generation_time_ms}ms for user {user_id}")
            
            return sanic_json(card_data)
            
        except Exception as generation_error:
            # Refund credits on failure
            await CreditService.add_credits(
                user_id, ai_generation_cost, "ai_generation_refund"
            )
            
            logger.error(f"AI generation error: {generation_error}")
            
            # Determine error message
            error_message = "Failed to generate card. Please try again."
            error_str = str(generation_error).lower()
            
            if "api key" in error_str:
                error_message = "AI service not properly configured."
            elif "parse" in error_str:
                error_message = "AI returned invalid data. Please try again."
            elif "no response" in error_str or "timeout" in error_str:
                error_message = "AI service temporarily unavailable. Please try again."
            
            return sanic_json({"error": error_message}, status=500)
            
    except Exception as e:
        logger.error(f"Error in generate_simple_card: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)

@generation_bp.post("/images")
@require_auth
async def generate_images(request):
    """
    High-performance image generation endpoint
    """
    try:
        user = request.ctx.user
        user_id = user["id"]
        
        body = request.json
        prompt = body.get('prompt', '').strip()
        negative_prompt = body.get('negativePrompt', '').strip()
        number_of_images = min(4, max(1, body.get('numberOfImages', 1)))
        model = body.get('model')
        enforce_storage = body.get('enforceStorage', True)
        
        if not prompt:
            return sanic_json({"error": "Prompt is required"}, status=400)
        
        try:
            # Call NextJS image generation service
            nextjs_url = request.app.config.get("NEXTJS_URL", "http://localhost:3000")
            
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.post(
                    f"{nextjs_url}/api/generate-images",
                    json={
                        "prompt": prompt,
                        "negativePrompt": negative_prompt,
                        "numberOfImages": number_of_images,
                        "model": model,
                        "enforceStorage": enforce_storage
                    }
                )
                
                if response.status_code != 200:
                    error_data = response.json() if response.headers.get("content-type", "").startswith("application/json") else {"error": response.text}
                    return sanic_json(error_data, status=response.status_code)
                
                result = response.json()
                
            logger.info(f"Generated {result.get('count', 0)} images for user {user_id}")
            return sanic_json(result)
            
        except httpx.TimeoutException:
            return sanic_json({"error": "Image generation timed out. Please try again."}, status=504)
        except Exception as generation_error:
            logger.error(f"Image generation error: {generation_error}")
            
            error_message = "Failed to generate images. Please try again."
            error_str = str(generation_error).lower()
            
            if "api" in error_str or "token" in error_str:
                error_message = "Image generation service not properly configured."
            elif "storage" in error_str:
                return sanic_json({"error": str(generation_error)}, status=503)
            
            return sanic_json({"error": error_message}, status=500)
            
    except Exception as e:
        logger.error(f"Error in generate_images: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)