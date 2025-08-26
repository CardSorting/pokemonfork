"""
Analytics and feed system endpoints for Sanic backend
Handles home feed, user feeds, and analytics data
"""

from sanic import Blueprint
from sanic.response import json as sanic_json
from typing import Dict, List, Any
import httpx
import random
from datetime import datetime, timedelta

from database import get_db

feeds_bp = Blueprint("feeds", version=1)

def get_creator_background_image(handle: str) -> str:
    """Generate background images for specific creators"""
    creator_backgrounds = {
        'Resonix': '/assets/images/creator-bg-resonix.svg',
        'Vulkrak': '/assets/images/creator-bg-vulkrak.svg',
        'Lunaclasm': '/assets/images/creator-bg-lunaclasm.svg',
        'Corollith': '/assets/images/creator-bg-corollith.svg',
        'Brawddle': '/assets/images/creator-bg-brawddle.svg',
    }
    return creator_backgrounds.get(handle)

def normalize_card_items(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Normalize card data for feed display"""
    data = payload.get('data', []) if isinstance(payload.get('data'), list) else []
    
    feed_items = []
    for card in data[:6]:
        card_id = str(card.get('id', card.get('cardId', f'card-{random.randint(1000, 9999)}')))
        name = str(card.get('name', 'Card'))
        handle = str(card.get('username', card.get('user', {}).get('username', card.get('creator', {}).get('handle', 'creator'))))
        created_at = card.get('createdAt', card.get('ts'))
        
        feed_items.append({
            'id': card_id,
            'type': 'card',
            'title': name,
            'creator': {'handle': handle},
            'metrics': {
                'likes': card.get('likes') if isinstance(card.get('likes'), int) else None,
                'views': card.get('views') if isinstance(card.get('views'), int) else None,
            },
            'ts': created_at,
            'href': f'/gallery/{card_id}',
            'allowlisted': True,
            'backgroundImage': get_creator_background_image(handle)
        })
    
    return feed_items

def normalize_marketplace_items(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Normalize marketplace data for feed display"""
    data = payload.get('data', []) if isinstance(payload.get('data'), list) else []
    
    feed_items = []
    for listing in data[:6]:
        listing_id = str(listing.get('id', f'listing-{random.randint(1000, 9999)}'))
        title = str(listing.get('cardName', listing.get('name', 'Listing')))
        handle = str(listing.get('sellerUsername', listing.get('username', 'seller')))
        created_at = listing.get('createdAt')
        price_usd = listing.get('priceUsd')
        
        feed_items.append({
            'id': listing_id,
            'type': 'listing',
            'title': title,
            'creator': {'handle': handle},
            'metrics': {'priceUsd': float(price_usd) if price_usd else None},
            'ts': created_at,
            'href': f'/marketplace/{listing_id}',
            'allowlisted': True,
            'backgroundImage': get_creator_background_image(handle)
        })
    
    return feed_items

def normalize_pack_listing_items(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Normalize pack listing data for feed display"""
    data = payload.get('data', []) if isinstance(payload.get('data'), list) else []
    
    feed_items = []
    for pack in data[:6]:
        pack_id = str(pack.get('id', pack.get('packId', f'pack-{random.randint(1000, 9999)}')))
        title = str(pack.get('name', 'Booster Pack'))
        handle = str(pack.get('sellerUsername', pack.get('username', 'creator')))
        created_at = pack.get('createdAt')
        
        feed_items.append({
            'id': pack_id,
            'type': 'pack',
            'title': title,
            'creator': {'handle': handle},
            'metrics': {
                'views': pack.get('packsAvailable') if isinstance(pack.get('packsAvailable'), int) else None,
                'priceUsd': float(pack.get('priceUsd')) if pack.get('priceUsd') else None,
            },
            'ts': created_at,
            'href': f'/marketplace/packs/{pack_id}',
            'allowlisted': True,
            'backgroundImage': get_creator_background_image(handle)
        })
    
    return feed_items

async def safe_fetch_json(url: str, fallback: Dict[str, Any] = None) -> Dict[str, Any]:
    """Safely fetch JSON data with fallback"""
    if fallback is None:
        fallback = {'data': []}
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, headers={'cache-control': 'no-store'})
            if response.status_code == 200:
                return response.json()
    except Exception as e:
        print(f"Error fetching {url}: {e}")
    
    return fallback

@feeds_bp.get("/home-feed")
async def get_home_feed(request):
    """Get aggregated home feed data"""
    try:
        # Get base URL from request
        base_url = f"{request.scheme}://{request.host}"
        
        # Fetch data from multiple sources in parallel
        cards_url = f"{base_url}/api/cards?isPublic=true&limit=6&view=summary"
        market_url = f"{base_url}/api/marketplace?limit=6&sort=new"
        packs_url = f"{base_url}/api/marketplace/booster-packs?limit=6"
        
        # Use httpx to fetch data concurrently
        tasks = [
            safe_fetch_json(cards_url),
            safe_fetch_json(market_url),
            safe_fetch_json(packs_url)
        ]
        
        # Execute requests (simplified sequential for now due to async complexity)
        cards_payload = await safe_fetch_json(cards_url)
        market_payload = await safe_fetch_json(market_url)
        packs_payload = await safe_fetch_json(packs_url)
        
        # Normalize each data source
        cards = normalize_card_items(cards_payload)
        listings = normalize_marketplace_items(market_payload)
        packs = normalize_pack_listing_items(packs_payload)
        
        # Combine and sort by timestamp
        combined = cards + listings + packs
        
        # Sort by timestamp (most recent first)
        def parse_timestamp(item):
            ts = item.get('ts')
            if ts:
                try:
                    if isinstance(ts, str):
                        return datetime.fromisoformat(ts.replace('Z', '+00:00'))
                    return ts
                except:
                    pass
            return datetime.min
        
        combined.sort(key=parse_timestamp, reverse=True)
        combined = combined[:12]  # Limit to 12 items
        
        # If no real data, add sample creator data
        if not combined:
            sample_creators = [
                {'handle': 'Resonix', 'title': 'Cyberpunk Evolution Pack', 'type': 'pack', 'price': 12.99},
                {'handle': 'Vulkrak', 'title': 'Shadow Realm Collection', 'type': 'card', 'price': 8.50},
                {'handle': 'Lunaclasm', 'title': 'Stellar Nebula Cards', 'type': 'card', 'price': 6.75},
                {'handle': 'Corollith', 'title': 'Crystal Guardian Set', 'type': 'pack', 'price': 11.25},
                {'handle': 'Brawddle', 'title': 'Adventure Quest Pack', 'type': 'card', 'price': 9.99},
            ]
            
            combined = []
            for i, creator in enumerate(sample_creators):
                timestamp = datetime.now() - timedelta(days=i)
                combined.append({
                    'id': f'sample-{i}',
                    'type': creator['type'],
                    'title': creator['title'],
                    'creator': {'handle': creator['handle']},
                    'metrics': {
                        'views': random.randint(100, 1000),
                        'likes': random.randint(50, 500),
                        'priceUsd': creator['price']
                    },
                    'ts': timestamp.isoformat(),
                    'href': f'/u/{creator["handle"].lower()}',
                    'allowlisted': True,
                    'backgroundImage': get_creator_background_image(creator['handle'])
                })
        
        # Set cache headers
        response_data = {
            'data': combined,
            'total': len(combined)
        }
        
        response = sanic_json(response_data)
        response.headers['Cache-Control'] = 'public, max-age=60, s-maxage=300, stale-while-revalidate=900'
        response.headers['Vary'] = 'Accept-Encoding'
        
        return response
        
    except Exception as e:
        print(f"[home-feed] GET error: {e}")
        error_response = sanic_json({
            'data': [],
            'total': 0,
            'error': 'Failed to load home feed'
        }, status=500)
        error_response.headers['Cache-Control'] = 'no-store'
        return error_response

@feeds_bp.get("/analytics/stats")
async def get_analytics_stats(request):
    """Get platform analytics statistics"""
    db = get_db()
    
    try:
        async with db.pool.acquire() as conn:
            stats = await conn.fetchrow("""
                SELECT 
                    (SELECT COUNT(*) FROM auth_users) as total_users,
                    (SELECT COUNT(*) FROM cards) as total_cards,
                    (SELECT COUNT(*) FROM marketplace_listings WHERE status = 'active') as active_listings,
                    (SELECT COUNT(*) FROM marketplace_listings WHERE status = 'sold') as total_sales,
                    (SELECT COALESCE(SUM(price_usd), 0) FROM marketplace_listings WHERE status = 'sold') as total_volume,
                    (SELECT COUNT(*) FROM booster_jobs WHERE status = 'completed') as packs_opened
            """)
            
            # Get daily activity stats
            daily_stats = await conn.fetch("""
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as count,
                    'cards' as type
                FROM cards
                WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
                GROUP BY DATE(created_at)
                UNION ALL
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as count,
                    'listings' as type
                FROM marketplace_listings
                WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
                GROUP BY DATE(created_at)
                ORDER BY date DESC
            """)
            
            # Format daily stats
            activity_data = {}
            for stat in daily_stats:
                date_str = stat['date'].isoformat()
                if date_str not in activity_data:
                    activity_data[date_str] = {}
                activity_data[date_str][stat['type']] = stat['count']
            
            return sanic_json({
                'platform': {
                    'totalUsers': stats['total_users'],
                    'totalCards': stats['total_cards'],
                    'activeListings': stats['active_listings'],
                    'totalSales': stats['total_sales'],
                    'totalVolume': str(stats['total_volume']),
                    'packsOpened': stats['packs_opened']
                },
                'activity': activity_data
            })
            
    except Exception as e:
        print(f"Error fetching analytics stats: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)