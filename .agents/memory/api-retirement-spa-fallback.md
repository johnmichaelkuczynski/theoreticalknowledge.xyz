---
name: API retirement and SPA fallback
description: Why removed endpoints need explicit retirement responses in this app
---

When removing an API feature, explicitly return a non-success response for its retired URLs rather than simply deleting the handlers.

**Why:** The development server's SPA fallback can serve the frontend with HTTP 200 even for a POST to a removed account or payment path. That falsely suggests the removed feature is still active or successful. This was discovered while verifying removal of the old credit system.

**How to apply:** For a future endpoint retirement, add an explicit server-side retired-route handler before the frontend fallback, then test its status through the proxied development domain after a workflow restart.