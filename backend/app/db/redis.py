import redis
from app.core.config import settings

_redis_client = None


def get_redis():
    global _redis_client
    if _redis_client is None:
        try:
            _redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
            _redis_client.ping()
        except Exception:
            _redis_client = None
    return _redis_client


def cache_get(key: str):
    r = get_redis()
    if r:
        try:
            return r.get(key)
        except Exception:
            return None
    return None


def cache_set(key: str, value: str, ttl: int = 300):
    r = get_redis()
    if r:
        try:
            r.setex(key, ttl, value)
        except Exception:
            pass


def cache_delete(key: str):
    r = get_redis()
    if r:
        try:
            r.delete(key)
        except Exception:
            pass


def cache_delete_pattern(pattern: str):
    r = get_redis()
    if r:
        try:
            keys = r.keys(pattern)
            if keys:
                r.delete(*keys)
        except Exception:
            pass
