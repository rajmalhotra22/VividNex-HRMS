# Docker verification checklist

Docker was unavailable in this workspace. The checks below are pending. Use an isolated machine with Docker Compose v2, a disposable replica set, synthetic users and no production credentials. Use a clean checkout with the three package directories together. Do not source any existing employee environment file.

- [ ] Inject a throwaway MONGO_URI, strong JWT_SECRET and exact HTTPS CLIENT_URL through an isolated environment. Set MAIL_MODE=preview and leave external integrations and AI off. Keep NOTIFICATIONS_ENABLED=false while rehearsing restores.
- [ ] Validate without printing resolved credentials using `docker compose config --quiet`. Review both ignore files before building. Exclude every private data directory, including any custom storage paths.
- [ ] Run `docker compose build`. Check the browser bundle uses /api and contains no secrets. Verify the API process runs as node and can write to the private named volume.
- [ ] Use `docker compose up -d` in the disposable project. Run `docker compose ps` and `docker compose exec web nginx -t`. Confirm /ready responds inside the API container and no API port is published.
- [ ] Route the chosen HTTPS test origin to loopback port 5173. Confirm login, cookie flags, dashboard reload, /locker-return fallback, event stream, uploads and private download denial. Disable query logging at the HTTPS edge. Never expose the isolated database.
- [ ] Restart both services. Verify the synthetic document survives and SIGTERM drains connections. Rehearse loss of database readiness and recovery.
- [ ] Back up the disposable database, files, optional blob container, configuration and encryption keys at the same recovery point. Restore into a new isolated project with notifications and integrations disabled. Compare counts, unique indexes, representative file hashes and access denials. Record restore times.
- [ ] Stop with `docker compose down`. Preserve the volume until the restore is verified. Do not use a volume removal flag on existing workspaces.
