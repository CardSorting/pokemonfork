from .booster import booster_bp
from .booster_jobs import booster_jobs_bp
from .marketplace import marketplace_bp
from .marketplace_extended import marketplace_extended_bp
from .cards import cards_bp
from .cards_extended import cards_extended_bp
from .card_social import card_social_bp
from .credits import credits_bp
from .notifications import notifications_bp
from .generation import generation_bp
from .paypal import paypal_bp
from .paypal_extended import paypal_extended_bp
from .admin import admin_bp
from .users import users_bp
from .seller import seller_bp
from .feeds import feeds_bp
from .animation import animation_bp

def register_routes(app):
    """Register all route blueprints"""
    app.blueprint(booster_bp, url_prefix="/api")
    app.blueprint(booster_jobs_bp, url_prefix="/api")
    app.blueprint(marketplace_bp, url_prefix="/api")
    app.blueprint(marketplace_extended_bp, url_prefix="/api")
    app.blueprint(cards_bp, url_prefix="/api")
    app.blueprint(cards_extended_bp, url_prefix="/api")
    app.blueprint(card_social_bp, url_prefix="/api")
    app.blueprint(credits_bp, url_prefix="/api")
    app.blueprint(notifications_bp, url_prefix="/api")
    app.blueprint(generation_bp, url_prefix="/api")
    app.blueprint(paypal_bp, url_prefix="/api")
    app.blueprint(paypal_extended_bp, url_prefix="/api")
    app.blueprint(admin_bp, url_prefix="/api")
    app.blueprint(users_bp, url_prefix="/api")
    app.blueprint(seller_bp, url_prefix="/api")
    app.blueprint(feeds_bp, url_prefix="/api")
    app.blueprint(animation_bp, url_prefix="/api")