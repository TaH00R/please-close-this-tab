# Copy-paste prompts (one per milestone)
## A — desktop
Read AGENTS.md, GAME_DESIGN.md Act I and IMPLEMENTATION.md. Build phase A: Vite TS fictional desktop, functional files/media/feed, timed corruption, early reveal, telemetry and phase state. Use placeholders with asset registry; no external asset hunting. Keep build passing. Stop at working desktop and report briefly.
## B — playable vertical slice
Read AGENTS.md, GAME_DESIGN.md Acts II–IV and VISUAL_DIRECTION.md. Implement eye reveal, reusable PSX bedroom, first-person controls, all three puzzles, deterministic eye encounters and ending. Prioritize complete playable loop over polish. Use simple procedural geometry and existing assets. Verify build and core interactions; report actual checks.
## C — intelligence
Read AGENTS.md and AI_DIRECTOR.md. Integrate bounded Groq/Gemini server-side director, async validated actions, persistent memory, deterministic fallback and real inspector. Connect to existing encounters; no unrelated rewrite. Test schema/fallback and build. Report actual provider status.
## D — final session
Read AGENTS.md, AUDIO_DIRECTION.md and IMPLEMENTATION.md verification. Fix only documented blockers, integrate supplied assets, polish key transitions, test full loop and deploy-ready build. Do not add features. Report remaining risks and exact deploy commands.
## Small fix template
Fix only [specific issue] in [file/component]. Repro: [steps]. Expected: [result]. Preserve other behavior. Run targeted check; concise summary.
## Checkpoint template
Working: ...
Failing: ...
Relevant files: ...
Next smallest task: ...
Remaining quota/time: ...
