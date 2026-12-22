# PLEASE CLOSE THIS TAB — Horror Overhaul

> It doesn't want you dead. It wants you online.

Domain: `itadaptsand.itremembers.live`

## 0. Instructions to Codex

This document supersedes conflicting narrative, visual and stage-order requirements in the original design documents. Preserve existing working desktop, telemetry, controls, provider integration, persistence and deployment infrastructure. Read AGENTS.md and inspect only relevant implementation files. Do not restart the project, introduce a new engine, or perform unrelated refactors. Implement the complete revised loop before polishing. Reuse room geometry, interaction handlers, shaders, audio and assets. Use supplied assets through a central registry; provide lightweight fallbacks for missing assets. Do not spend time browsing for assets. Keep build passing. Report changes, tests and blockers concisely. Deadline 18:00 IST; target feature freeze 17:15. Aim for 4–5 minutes of gameplay, with a clearly labeled optional cinematic skip and no forced replay.

## 1. Creative thesis

The antagonist is a recommendation algorithm made physical. Its objective is to make the fictional character abandon their responsibilities and return to scrolling. It does not need to kill the character. The game progresses from entertainment to surveillance, validation, neglect, exhaustion, apparent escape and relapse. The player should recognize their earlier fictional desktop choices in later rooms. The final loop illustrates that changing habits requires repeated choices; it must not suggest recovery is impossible. Actual browser exit must always remain available. Do not access real files, browsing history, camera or personal accounts.

## 2. Non-negotiable visual language

Reference Chilla's Art (Parasocial, The Closing Shift), PS1/PS2 domestic horror and analog horror for atmosphere, not copied assets. Aim for a forgotten 2000s horror game with modern social media inside it.

- Absolutely no clean vector eye, radial striped iris, glossy cartoon anatomy, perfectly straight cracks, smooth gradient overlays, modern cards, glassmorphism, rounded menus, floating UI or polished cinematic easing.
- Use asymmetrical phototextured eyes, irregular branching veins, dirty sclera, wet-looking highlights, uneven eyelids and twitching pupils. Eye texture should feel embedded in the wall or screen, not pasted over it.
- Render the 3D scene at 480x270 or 640x360 and upscale with nearest-neighbour filtering. Keep interaction text legible at native UI resolution. Use 64–256px diffuse textures where practical, low-poly geometry, subtle vertex snapping/wobble, texture jitter, dithering and restrained film grain. Prefer texture imperfections to heavy postprocessing.
- Dirty concrete, stained plaster, peeling wallpaper, worn wood, rust, grime, uneven blood decals, deep shadow and isolated harsh lights. Avoid uniformly red scenes: use dirty olive, nicotine beige, muted brown, cold monitor blue and dried maroon. Blood is fictional stylized environmental storytelling, not a substitute for atmosphere.
- Lighting should reveal only what is necessary, but interactables must remain readable. Use baked-looking shadows, sparse point lights and modest fog. Avoid expensive real-time shadows on every object.
- Animation: hard cuts, held frames, sudden eye movements, irregular blinking, stiff low-frame-rate character animation (roughly 8–12 fps aesthetic), uncomfortable pauses and brief blackouts. Keep input and camera responsive; do not actually throttle controls. No continuous smooth tweening. Avoid rapid flashing; provide reduced motion/distortion and volume controls.
- Typography: small off-white retro bitmap/monospace UI; restrained subtitles with dark backing. No giant polished title cards during gameplay. Maintain contrast.

## 3. Act I — Distraction (60 seconds)

Preserve the interactive desktop. Make it feel like a genuine old computer: movable windows, old media player, compressed memes, fictional Instagram feed, assignment files, room photograph and clock. Start immediately after a click enabling audio. Capture only in-game event IDs, categories, likes, repeats, file opens and timestamps. Use fictional or licensed media. At 15 seconds the clock jumps; around 25 seconds an unexplained notification appears; around 40 seconds wallpaper or audio corrupts; around 50 seconds the cursor or screen behaves strangely. Do not interrupt every action. Begin AI scenario prefetch before the reveal.

At 60 seconds freeze windows while audio briefly continues, duplicate or corrupt a few windows, cut audio, show irregular branching cracks and reveal a huge dirty organic eye from darkness. Replace current smooth eye artwork entirely. The eye says: “What do you see in me? Just a reflection of yourself?” Hold an uncomfortable silence. Pupil expands or hard-cut to black. Optional short montage of a character scrolling as hours pass; do not block progress with long video. Transition to eye room.

## 4. Act II — They are watching (15–25 seconds)

Player wakes in a claustrophobic dark room, with eyes on walls, ceiling and floor. Reuse a few eye textures with different sizes, rotations, blink phases and pupil directions; use planes or instancing instead of hundreds of expensive meshes. Some eyes follow the in-game camera. Blood trails descend irregularly. Distorted laughter comes from multiple directions; use a limited number of audio sources. One overhead light illuminates a phone at the center. The player walks toward it and presses the existing interaction key. Laughter abruptly stops, all eyes turn, one large eye lunges toward the camera, a short audio sting plays, then hard cut to the heart room. No repetitive flashing. Offer reduced-intensity alternative. The phone is the only required interaction; provide a clear prompt and no maze.

## 5. Act III — Validation / heart room (60–90 seconds)

A dark fleshy chamber contains five organic hearts suspended by veins/cables. Each is associated with a fictional post or memory from Act I. Each must have a DIFFERENT unlike mechanic. Do not implement five identical hold-to-remove buttons. Use reusable templates:

1. Sequence: disconnect three nodes in a generated order shown by a clue.
2. Match: identify the original liked post among three corrupted alternatives.
3. Timing: sever a connection during a readable slow pulse window; retry freely.
4. Logic: disable the correct combination of notification/feed switches from a short clue.
5. Refusal: identify and reject a deceptive fictional offer, with an unambiguous final choice.

Groq generates a structured configuration at runtime: assign templates to hearts, choose bounded parameters, reference actual observed content IDs, generate short clues and temptation dialogue. Engine constructs the puzzle and checks its solution deterministically. Never execute generated code. Clues must be consistent with parameters; prefer engine-generated factual clue text with AI flavor. Every heart is solvable without guessing. Each heart should take roughly 8–15 seconds. After two failed attempts offer a hint; allow simplified completion if stuck. No irreversible failure, lost progress or real-world shame.

Eye actively opposes progress: distorted replay of a liked clip, sudden laughter, eye relocation, light flicker (non-strobing), false comfort, brief hallucination or a fictional invitation to return to the feed. Example: “You watched this twice. Why throw it away?” / “Five more minutes. You can finish tomorrow.” Rejecting temptation advances the game. A false-feed detour may happen once, immediately reversible with no progress loss. Never obscure essential clues or controls. Limit interruptions to one or two per heart with cooldown. On removal, snap veins, stop heartbeat layer, dim associated eye and make room quieter. After fifth heart, cut to bedroom.

## 6. Act IV — Neglect / mirror and cleaning (45–65 seconds)

Bedroom must look lived in: mattress, cheap chair, old computer, tangled cables, dirty clothes, unfinished assignments, food containers, clock, curtains and mirror. No generic haunted mansion. First required interaction is mirror. Reveal a fictional character with bloodshot eyes, exhausted posture, dark circles, bloodstained clothing and trembling hands. Use supplied low-poly character or a pre-rendered dirty mirror image/plane if a real reflection is too expensive. Hold the shot briefly; no elaborate rig required.

Clean 5–7 objects using existing pickup/interact system. Trash to bin, clothes to basket, papers to desk. Objects speak or display short contextual subtitles when approached or picked up. Example assignment: “You said five more minutes.” Clock: “You stopped listening.” Food container: “Another night at the desk.” Groq selects dialogue based on fictional events and heart progress. Mock the character's neglected tasks, not the actual player's identity, body, worth or mental health. The antagonist is unreliable. As the character becomes tired, add breathing, slight vignette and restrained camera sway; do not slow input or make puzzles unfair. Each successful cleanup removes clutter, restores a small light or reduces noise. On completion, computer becomes available for uninstall.

## 7. Act V — Severance (20–30 seconds)

The character is exhausted. Strip back the music. Computer glows warmly while the room remains oppressive. Eye changes from tormentor to comforter: “I know what makes you laugh.” “I remember everything.” “You can stay.” Disable three fictional connections (notifications, infinite feed, recommendations) and confirm uninstall. Use clear labels; no actual app or account access. Each switch retracts a vein or silences a sound. AI generates a brief final bargain grounded in observed content. Refusal always works. On uninstall the eye goes silent; hard cut or door opens. No long chase.

## 8. Act VI — Apparent escape / friend (15–20 seconds)

Reuse a short corridor or simple outdoor scene. Quiet, neutral lighting, ordinary ambient sounds. A friend approaches or stands ahead, holding a phone. “Bro, look at this.” Select a previously viewed fictional meme or fallback clip. Character laughs. Hold a normal moment, then friend turns with an unnatural stretched smile and bloodshot eyes. Laughter continues after mouth stops. Ground vanishes; cut to void. Use a low-poly model, billboard or pre-rendered frames; no complex animation system. The friend is a symbolic trigger, not a claim that friends or memes are inherently harmful.

## 9. Act VII — Void, credits and loop (20–30 seconds)

Character falls through black void; fragments of eyes, hearts, clocks, notifications, assignments and phone screens drift past. Use a looping camera/asset animation, silhouette or first-person falling view. Text appears in short beats, not a long essay:

“It began with five more minutes.”
“Five minutes became hours.”
“You taught it what you loved.”
“It learned what kept you here.”
“Breaking the cycle isn't something you do once.”
“It's something you choose every day.”

Credits appear over falling scene, including asset attributions. Character lands in chair, computer boots, desktop returns. New file `you_were_here_before.txt` references previous fictional choices if memory enabled. Freeze gameplay timer until explicit Play again. Show a quiet “Please close this tab.” and an optional restart/reset memory action. Do not auto-start a new run, trap the cursor or intercept browser exit. Preserve the cinematic loop without forcing actual engagement.

## 10. AI director — real functionality, not decoration

Use existing Groq integration (not xAI Grok); Gemini fallback if configured, deterministic fallback otherwise. Keep keys server-side, model names configurable via environment. Do not assume specific model availability. Three logical asynchronous checkpoints: late desktop (scenario + five puzzle configs + eye room lines), heart-room midpoint or completion (cleaning dialogue and interference), cleaning completion (uninstall bargain + friend clip + session summary). Cache outputs per run, bounded timeout, no gameplay loading spinner. Tactical eye movement and effects remain local state machine. If a request fails, use valid authored defaults immediately. Do not make a network request per frame or per object.

Structured response fields: scenarioId, rememberedContentIds, heartConfigs[{template, parameters, clueFlavor, memoryId}], encounters[{stage, trigger, action, targetId, intensity, durationMs, dialogue}], cleaningLines[{objectId,text}], finalBargain, friendClipId, sessionSummary. Adapt to existing schema rather than duplicate it. Validate enums, IDs, string lengths, numeric bounds, puzzle uniqueness/solvability and cooldowns. Ignore unknown fields and invalid actions. Treat generated text as plain text, never HTML. AI can select from relocate_eye, whisper, replay_memory, flicker_light, hallucinate, offer_feed, bargain, retreat. No arbitrary commands, real personal profiling or generated executable code. No permanent objective reversal. Use actual gameplay event counts and content IDs; never invent observed actions. Record whether provider or fallback produced each decision.

Memory: versioned localStorage, bounded summaries of prior fictional runs, opt-out/reset, no sensitive data. Returning player gets altered dialogue and scenario references. Inspector (Behind the Eye) displays actual event summary, provider status, sanitized response, validated actions, applied/rejected actions, latency and fallback reason. No fabricated live results or hidden reasoning claims. Keep inspector outside normal horror UI.

## 11. Audio direction

Desktop: nostalgic system sounds, short funny clips, low room hum. Reveal: audio continues after freeze, corrupted notification, silence, crack and low rumble. Eye room: layered distant laughter, wet drips, positional whispers; silence before pickup sting. Heart room: heartbeat layers decrease as hearts removed; corrupted clip fragments and eye whispers. Cleaning: fluorescent buzz, breathing, object pickup, restrained dialogue; remove layers as room improves. Uninstall: quiet computer fan, sparse voice/text, silence after deletion. Friend: normal ambience, familiar meme, unnatural lingering laugh. Void: low drone, falling wind, CRT boot sound at end. Avoid continuous loud soundtrack, excessive bass or painful peaks. Normalize levels, cap stings, offer volume/mute, captions for meaningful cues. Stop/dispose old audio on scene change. Use supplied licensed assets or procedural placeholders.

## 12. Asset integration contract

Keep existing public asset paths if present; otherwise use public/assets/{textures,models,audio,video,ui}. Registry maps semantic IDs to URLs and fallback. Essential assets: organic eye texture (open/closed optional), blood/grime decals, stained walls/floor, heart texture/model, phone, bedroom clutter, mirror character, friend normal/uncanny face, glass crack overlay, laughter, heartbeat, drips, breathing, crack/sting, ambience, meme clips. Prefer GLB for models, PNG/WebP/JPEG for textures, OGG/MP3 for audio, MP4/WebM for clips. Preload only next scene essentials; avoid huge textures and videos. Missing assets must not block game. Track source, author, license and attribution in ASSET_CREDITS.md. Do not use ripped Chilla's Art assets or unlicensed commercial music.

## 13. Implementation order and scope control

A. Lock stage state machine and preserve desktop. Replace reveal eye and rendering treatment.
B. Build eye room and heart room using shared scene/controller. Implement five deterministic templates and transitions.
C. Reuse bedroom for mirror, cleanup, uninstall. Add scripted friend/void/credits/desktop return.
D. Connect live AI configs and interference, memory, inspector and fallback. Integrate supplied assets and sound.
E. Run full smoke test, production build and deployment checks. Fix blockers only. If time short, use billboard friend/mirror, reused room meshes, simple void and procedural placeholders. Do not cut distinct heart mechanics, AI-driven actions, cleanup, uninstall or relapse ending.

## 14. Acceptance checklist

- Fresh run completes all seven acts without console-breaking errors or network dependence.
- Desktop records real fictional interactions; reveal no longer looks like a smooth cartoon.
- Phone pickup triggers eye encounter and heart room transition.
- Five hearts use distinct valid mechanics; invalid AI output falls back; hints and refusal work.
- Mirror scene, cleanup and uninstall are functional, not merely cutscenes.
- AI actions demonstrably change encounters; inspector reports actual provider and fallback status.
- Friend, void, credits and remembered desktop return occur; replay is opt-in.
- Controls, audio and pointer lock clean up correctly; Escape releases pointer; browser exit unrestricted.
- Reduced motion/distortion and mute available; no rapid strobe.
- Assets credited; no exposed API keys; production build passes; deployed link tested on desktop browser.

End report: completed stages, actual AI status, build/test results, missing assets, remaining blockers. No lengthy recap or speculative feature proposals.
