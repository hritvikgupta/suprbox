# agent-demo

A standalone Node project that uses `suprbox-sdk` to talk to the gateway with your key.

## Setup (one time)

```bash
# from the repo root
cd sdk && npm install && npm run build
cd ../agent-demo && npm install
```

## Run

Make sure the Suprbox dev server is up (`npm run dev` from repo root), then:

```bash
AGENTVAULT_URL=http://localhost:3000 \
AGENTVAULT_KEY=sb_live_xxx.yyy \
npm start
```

The demo:
1. Lists vaults your key can reach.
2. Opens a session for the first one.
3. Lists documents in that vault.
4. Reads metadata, full content, an excerpt, and tries to download — printing the `policy` object after each call so you can see exactly which rules fired and what they did.
