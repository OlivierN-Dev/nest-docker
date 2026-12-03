# TLS certificates

## Locally

Caddy creates its own certificate authority and signs a certificate for `localhost`.
Your browser does not know that authority yet, hence the warning on first visit.

### macOS

```bash
make trust-cert
```

The command extracts the root certificate from the container and adds it to the
system keychain (asks for your password). Restart your browser afterwards.

### Linux

```bash
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt /tmp/caddy-root.crt
sudo cp /tmp/caddy-root.crt /usr/local/share/ca-certificates/caddy-root.crt
sudo update-ca-certificates
```

Firefox and Chrome on Linux use their own store: import the file under
**Settings, Certificates, Authorities**.

### Windows

```powershell
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt caddy-root.crt
certutil -addstore -f "ROOT" caddy-root.crt
```

The certificate is stored in the `caddy_data` volume: as long as you keep the
volume, there is no need to do this again.

## In production

Nothing to do: with a real domain in `SERVER_NAME` and ports 80 and 443 open,
Caddy obtains and renews a Let's Encrypt certificate automatically.
