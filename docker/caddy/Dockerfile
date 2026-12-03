# syntax=docker/dockerfile:1

# The official Mercure image is Caddy compiled with the Mercure module, so we keep
# everything Caddy offers: automatic HTTPS, HTTP/3, compression, reverse proxy.
ARG MERCURE_VERSION=v1

FROM dunglas/mercure:${MERCURE_VERSION}

COPY --link config/caddy/Caddyfile /etc/caddy/Caddyfile
