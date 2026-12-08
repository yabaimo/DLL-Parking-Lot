from .settings import *  # noqa: F403

import dj_database_url

DATABASES = {"default": dj_database_url.config()}

render_hostname = os.getenv("RENDER_EXTERNAL_HOSTNAME")
ALLOWED_HOSTS = [*ALLOWED_HOSTS, render_hostname] if render_hostname else ALLOWED_HOSTS
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

ROOT_URLCONF = "config.render_urls"
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"
WHITENOISE_ROOT = FRONTEND_DIST
MIDDLEWARE = [
    MIDDLEWARE[0],
    "whitenoise.middleware.WhiteNoiseMiddleware",
    *MIDDLEWARE[1:],
]
