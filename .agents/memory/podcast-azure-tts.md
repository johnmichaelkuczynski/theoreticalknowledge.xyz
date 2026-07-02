---
name: Podcast feature (Azure TTS)
description: Design decisions for the podcast generation feature (script + audio pipeline)
---

The user asked for a podcast feature using an "Alloy" voice, but Alloy is an OpenAI TTS voice, not available in Azure. Since the project uses Azure Speech for TTS, we substituted Azure Neural voices instead (en-US-AndrewNeural for single narration/host, en-US-EmmaNeural for the second dialogue voice) and explicitly told the user about the substitution rather than silently switching.

**Why:** Silent substitution of a named voice could surprise the user; better to flag the discrepancy since brand-name voice requests often assume a specific provider.

**How to apply:** Podcast generation is a two-stage pipeline: (1) an LLM (via existing multi-model AI service pattern with OpenAI fallback) generates a script — either a single-narrator monologue or a HOST:/GUEST: tagged dialogue; (2) Azure Speech's TTS REST endpoint synthesizes that script to a WAV file per speaker segment, concatenated into one file. If a user requests a specific TTS voice by name, check which provider actually owns that voice before assuming it's supported.
