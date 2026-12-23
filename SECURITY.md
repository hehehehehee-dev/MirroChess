# Security and privacy

Please use [GitHub private reporting](https://github.com/hehehehehee-dev/PlyReprise/security/advisories/new) for security issues. Do not include passwords, tokens or private game files.

The published site is static. It sends a username to the [PlyReprise game importer](https://plyreprise-games.minh-9208.chatgpt.site/) for public Chess.com archives. The browser may contact Chess.com directly on a service failure. GitHub and the hosting provider may process normal connection metadata. No user cookies are sent with these game requests.

The importer restricts outbound requests to Chess.com public game archives, rejects redirects, limits response sizes and returns selected game fields. Counters and caching are in memory per Worker instance. They do not enforce a global quota. The production Worker is profile.mjs followed by import-service.js with the local import omitted. It is deployed separately from GitHub Pages. The browser checks returned data and replays the moves locally.

PGNs are read in a browser worker with a 12 MB input limit and a 45 second analysis timeout. Up to 60 completed practice games are stored locally. Clear them under History. Browser storage is shared by sites on the same origin, so avoid sensitive data and clear practice history on shared devices.

The npm checks do not cover prebuilt Stockfish files in public/. Review upstream release provenance separately when changing the engine.
