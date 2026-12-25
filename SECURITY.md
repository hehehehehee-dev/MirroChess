# Security and privacy

Please use [GitHub private reporting](https://github.com/hehehehehee-dev/MirroChess/security/advisories/new) for security issues. Do not include passwords, tokens or private game files.

The published site is static. It sends a username to the [MirroChess game importer](https://plyreprise-import.full-hyssop.workers.dev/) for public Chess.com archives. Failed imports stop without a second provider. GitHub and Cloudflare may process normal connection metadata. No user cookies are sent with these game requests.

The Worker streams only public Chess.com archives. The frontend limits archive size to 16 MB and validates selected fields before replay. Per-instance request counters limit bursts. The Workers Free account limit is the hard stop. There is no paid fallback.

PGNs are read in a browser worker with a 12 MB input limit and a 45 second analysis timeout. Up to 60 completed practice games are stored locally. Clear them under History. Browser storage is shared by sites on the same origin, so avoid sensitive data and clear practice history on shared devices.

The npm checks do not cover prebuilt Stockfish files in public/. Review upstream release provenance separately when changing the engine.

The hosted Practice and About pages load Cloudflare Web Analytics for aggregate traffic and performance. The site identifier in analytics.js is public. No Chess.com usernames, PGN files or moves are passed to the analytics script by the app. Keep player information out of page URLs. Local builds and forks on other hosts skip analytics.

The practice counters and private feedback go to a separate Cloudflare Worker. It only accepts predefined count labels and limited-length feedback. D1 stores daily totals and voluntary messages with category and timestamp. The Worker uses IP addresses for temporary per-instance rate limiting. Origin checks do not authenticate clients. Treat messages as untrusted text and totals as estimates. There is no public read endpoint. Do not commit feedback exports.
