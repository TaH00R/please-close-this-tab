# PLEASE CLOSE THIS TAB. — Final implementation contract

> It doesn't want you dead. It wants you online.

Domain: `itadaptsand.itremembers.live` | Deadline: 18:00 IST, 22 December 2026 | Feature freeze: 17:15 IST or earlier.

## 0. Claude execution contract — independent, asset-free build

This is a standalone specification. You do not need the original asset archives, manifest or other design documents. Inspect the existing repository if supplied; otherwise scaffold a Vite/TypeScript/Three.js project. Build on a separate branch if collaborating; never overwrite another developer's work. Keep the core seven acts and shared algorithm contract compatible. Deliver a complete playable build first, then expand horror in priority order. Use original generated textures, geometry, Web Audio and licensed assets only if available; no paid asset dependency, no external hotlinks. Do not wait for assets or API keys. Do not commit, push or deploy without authorization. Report actual tests, missing capabilities and merge instructions. Deadline remains 18:00 IST; freeze by 17:15. Expanded features are optional after the core works, not a reason to miss submission.

## 1. Identity and design thesis

A playable criticism of engagement-maximizing recommendation systems, using a real adaptive AI director as the antagonist. The real problem is doomscrolling displacing everyday responsibilities. The player practices recognizing triggers, removing engagement signals, restoring neglected tasks and reducing access to the fictional feed. This is a fictional metaphor, not treatment or a claim that every real recommendation system behaves this way.

The eye is NOT the enemy: it is the physical manifestation of THE ALGORITHM. Its fictional objective is to retain the character, not kill them. It observes, learns, recommends and attempts to retain. The player recognizes, resists, restores and leaves. The algorithm is indifferent to the consequences of its objective; it alternates menace with false comfort. The monster becomes increasingly familiar: eye -> hearts -> internalized neglect -> comforting computer -> ordinary friend. Every scene expresses a part of the same feedback loop. No generic demon lore, combat, health bars, jump-scare spam or unrelated puzzles.

Signature mechanic: the player unknowingly trains the same recommendation model that later configures their horror encounters. The game remembers both content engagement and resistance to fictional offers. Different choices produce demonstrably different encounters. The domain is a functional promise: it adapts and it remembers.

## 2. Architecture and implementation constraints

Use existing Vite + TypeScript, native DOM desktop, Three.js, Zod, Web Audio, localStorage and Vercel serverless stack. No auth, database or heavyweight physics. Adapt existing paths rather than restructure. Suggested modules: state, desktop, cinematic, room, puzzles, ai, audio, styles, api/director.ts, public/assets. Single transition owner: desktop -> reveal -> eyes -> hearts -> mirror/cleanup -> severance -> friend -> void/credits -> returned desktop (paused). Guard duplicate transitions; cancel timers, listeners, audio and stale requests; dispose or reuse scene resources. Stable IDs, fixed collision boxes, raycast interactions, validated reachable anchors. WASD/mouse, E interact, Escape releases pointer lock, click to resume; touch controls if feasible. Keep controls responsive and hints legible. Cinematics skippable, early reveal available. Target 4–5 minutes, not forced pacing.

Before play show concise horror/blood/jumpscare warning, explain fictional telemetry and optional local memory, offer mute, reduced motion/distortion and memory reset/opt-out. Never intercept real browser exit, trap fullscreen, access actual files, accounts, camera, microphone or browser history. No external tracking. No actual Instagram operations. No real retention optimization or psychological profiling. No forced replay, irreversible puzzle failure or lost progress. Captions for meaningful dialogue/audio.

## 3. Shared recommendation and resistance engine (P0)

Use one compact game-only event store for desktop recommendations, AI input, later encounters and outro. Stable catalog IDs and categories; events include open, close, view, like, unlike, revisit, skip, notification click, objective completion, offer accepted/rejected, encounter outcome. Count real in-game actions only; distinguish fictional clock from elapsed time. No free-text personal information. Bound event buffer and aggregate counts.

Implement a lightweight deterministic preference scorer: e.g. category score += 1 for meaningful view, +2 for like, +1 for revisit, -1 for skip; clamp scores, deduplicate repeated events, stable tie-break. These are suggested tunable implementation defaults, not claims about personality. Rank fictional content using scores and seeded variation. Record recommendation ID and reason (observable event). Do not fabricate engagement for idle players: use labeled authored baseline content. Keep desktop short and finite.

At reveal freeze a snapshot of the same scores and observed IDs. Use them to choose eye memories, heart content, corrupted audio, offers, friend clip and factual outro. Track fictional tactic outcomes (ignored/rejected/accepted); avoid repeating ineffective tactics, choose a different allowed encounter at next checkpoint. Do not punish resistance or increase difficulty beyond validated limits. Distinguish preference scores from actual measured actions; never call scores a psychological assessment. Local engine owns all progress and decisions about safety/solvability.

Example: player replays clip A and likes B -> desktop ranks similar content -> eye repeats A's audio -> match heart references B -> offer rejected -> next encounter uses a different allowed tactic -> friend shows A -> outro accurately states the observed replay/like. Another player with different actions gets different content and configs. Baseline run with no interactions remains fully playable.

## 4. Seven acts — mandatory complete narrative

### I. Distraction (about 60 seconds)

Preserve functional XP-era desktop: draggable windows, minimize/close, pixel icons, media player, fictional Instagram feed, meme folder, assignment_FINAL_v7.pdf, things_to_do.txt, room.jpg, ScreenTime.exe, tomorrow.txt and DO_NOT_OPEN.exe. Use short original/licensed funny clips, likes and recommendations. Start after audio-unlock click. At 15s fictional clock jumps, 25s unsettling notification, 40s wallpaper/audio corruption, 50s cursor/eye anomaly. Prefetch director around 35–45s. Early reveal via DO_NOT_OPEN.exe; never wait on AI. At 60s transition once.

Freeze desktop while clip audio briefly continues; duplicate/corrupt windows, cut audio, irregular branching cracks, organic dirty eye emerges. Replace smooth vector eye completely. Eye: “What do you see in me? Just a reflection of yourself?” Hold silence; pupil consumes frame or hard cut. Optional short seated scrolling/day-night montage using same assets. No long blocking video.

### II. They are watching (15–25 seconds)

Claustrophobic room with eyes on walls, ceiling and floor; use instanced meshes or textured planes, varied size/rotation/blink and camera-facing pupil tracking. Blood trails, positional distorted laughter, deep shadow. Selected eyes replay actual desktop memories: familiar clip audio, clicked notification or closed assignment (only if observed). Main eye represents recommendation system; others are observations. One overhead light illuminates phone. Clear E pickup prompt; no maze. On pickup laughter stops, eyes turn together, giant eye lunges, restrained sting, hard cut to heart room. Reduced-intensity alternative preserves transition.

### III. Validation (60–90 seconds)

Five anatomical hearts suspended by veins/cables. Each tied to fictional post or memory; use actual liked/viewed IDs where available, labeled baseline otherwise. Five distinct mechanics, not identical hold buttons. Groq generates runtime assignment, bounded parameters, memory references, clue flavor and temptation dialogue; engine builds and validates each solution.

| Heart personality | Template | Resistance |
|---|---|---|
| Entertainment | Match original post among three corrupted alternatives | Familiar meme replay |
| Validation | Sequence of three nodes, order shown by clue | Fictional likes/attention |
| Habit | Timing: sever during readable slow pulse | Repeating familiar pattern |
| Curiosity | Logic: correct combination of feed/notification switches | Misleading optional distractions, never false essential clues |
| Attachment | Refusal: reject a deceptive fictional offer with clear final choice | False comfort/bargain |

Template assignment may vary; all five must be unique. Sequence uses a valid permutation; match has exactly one correct answer; timing has generous retryable window and accessible alternative; logic has a unique solution derived from clue; refusal always succeeds. Engine generates factual clue text; AI adds flavor only. Hints after two failed attempts, simplified completion if stuck. No guesses required, no reset. Each heart roughly 8–15s. Eye relocates, whispers, replays memory, flickers light without strobe, offers feed or brief hallucination. At most two interruptions per heart, cooldown >=8s, one active encounter. Optional one reversible fictional feed detour, no lost progress. Record resistance and adapt next tactic. Each removal snaps veins, reduces heartbeat, dims associated eye. Fifth heart leads to bedroom.

### IV. Neglect (45–65 seconds)

Lived-in domestic bedroom, not haunted mansion: bed, wardrobe, cheap chair, CRT/computer, tangled cables, papers, food containers, dirty clothes, clock, bin, basket, mirror. First required interaction: mirror reveals fictional protagonist with bloodshot eyes, exhausted posture, bloodstained clothing, trembling hands. Use character model or dirty pre-rendered mirror plane; no costly real reflection required.

Clean 5–7 reachable items: trash to bin, clothes to basket, assignments to desk. Stable IDs and valid anchors. Objects mock neglected fictional tasks via contextual subtitles/audio: “You said five more minutes.” “Another night at the desk.” “You stopped listening.” Use AI-selected lines grounded in actual game events or clearly fictional character history. Never shame the real player's identity, worth, body or mental health. Add restrained breathing, vignette and sway without slowing input. Cleanup restores light and removes noise; computer unlocks after completion.

### V. Severance (20–30 seconds)

Character exhausted; strip back music. Computer warm, room oppressive. Algorithm shifts to comforter: “I know what makes you laugh.” “I remember everything.” “You can stay.” Disable three fictional connections: notifications, infinite feed, recommendations; confirm simulated Instagram uninstall. Each switch retracts a vein or silences a layer. Personalized final bargain based on observed content; refusal always works. No actual account access. Eye goes silent, CRT shutdown, door opens/hard cut. Optional short final line: “I never asked you to stay. I only gave you reasons not to leave. I was doing exactly what I was designed to do.”

### VI. Apparent escape (15–20 seconds)

Short corridor or outdoor scene, ordinary light and ambience. Friend holds phone: “Bro, look at this.” Show previously viewed fictional meme or labeled fallback. Character laughs. Hold normal moment; friend turns with unnatural smile and bloodshot eyes. Laughter continues after mouth stops. Ground vanishes; hard cut to void. Use supplied low-poly model, alternate face texture or matching billboard frames. No complex rig needed. Friend symbolizes an everyday trigger, not that friends or memes are inherently harmful.

### VII. Cycle (20–30 seconds)

Character falls through black void; eyes, hearts, clocks, notifications, assignments and phones drift past. Reuse models and simple camera loop/silhouette. Personalized factual lines generated from actual counters (e.g. “You watched that video twice” only when true). Then universal narrative in short beats: “It began with five more minutes.” “Five minutes became hours.” “You taught it what you loved.” “It learned what kept you here.” “Breaking the cycle isn't something you do once.” “It's something you choose every day.” Avoid implying recovery is impossible.

Algorithm status: SESSION TERMINATED / ENGAGEMENT LOST / RETENTION FAILED / RECALCULATING RECOMMENDATIONS. Credits with attribution. Character lands on chair; CRT boots; desktop returns with you_were_here_before.txt referencing factual previous choices if memory enabled. “Your recommendations have been updated.” “Please close this tab.” Save completed session before ending, not on unload. Freeze timer and audio until explicit Play again; allow finish/leave and reset. Cinematic restart is mandatory, actual replay is opt-in.

## 5. AI director contract

Groq primary (not xAI Grok), Gemini fallback if configured, deterministic local fallback always. Server-side same-origin endpoint; GROQ_API_KEY, GROQ_MODEL, GEMINI_API_KEY, GEMINI_MODEL; .env.example placeholders, no VITE_ secrets. Verify configured model availability, do not assume free tier. Validate requests and responses, cap payload/output, rate limit, bounded timeout/abort, cache duplicates. Maximum three logical requests per run, at most one provider fallback per checkpoint within budget. No per-frame/object calls. No loading spinner blocking progress. Discard stale session/phase results; never replace a puzzle already started.

1. Late desktop: scenario, five heart configs, eye memories/lines. Early reveal uses ready result or local fallback.
2. Heart midpoint or completion: resistance-informed remaining encounters and cleaning lines; prefetch asynchronously.
3. Cleaning completion: final bargain, friend clip, factual summary/outro flavor. Local final summary at finish, no extra request.

Adapt existing Zod contract rather than duplicate. Suggested response fields: scenarioId, rememberedContentIds, heartConfigs[{template, parameters, clueFlavor, memoryId}], encounters[{stage, trigger, action, targetId, intensity, durationMs, dialogue, reason}], cleaningLines[{objectId,text}], finalBargain, friendClipId, sessionSummary. Validate strict allowed enums and registry IDs; reject unknown/invalid actions; max two encounter actions per response, dialogue <=180 chars, reason <=100, intensity 0..1, duration 500..5000ms. Puzzle configs must pass deterministic uniqueness and solvability checks; fallback per invalid puzzle. Use plain text, never HTML or executable code. No arbitrary URLs, new geometry or commands. Allowed actions: relocate_eye, whisper, replay_memory, flicker_light, hallucinate, offer_feed, bargain, hint, retreat. Map legacy enum names to canonical actions. Reduced effects override intensity; one active encounter; cooldown >=8s; never block controls, essential clues or exit. Stuck player gets hint/retreat. Tactical movement local state machine.

Director system prompt: You direct a fictional horror game about reclaiming attention. The algorithm wants the CHARACTER to abandon puzzles and return to a simulated feed. Use only supplied game observations, allowed assets and actions. Select distinct valid puzzle configurations and short unsettling dialogue grounded in observed events. Contrast menace and false comfort. Adapt to fictional resistance without punishing progress. Never diagnose, shame the real player, invent observations, request private information, block progress or change required objectives. Respect phase, cooldown and reduced effects. Return schema-valid JSON only. Engine is authoritative.

## 6. Persistent memory and proof of AI

Versioned localStorage, max five bounded prior session summaries; safe parse/migration, opt-out/reset, no sensitive data. Store observed content IDs/counts, completed objectives, tactic outcomes and previous configs. Returning player sees altered desktop recommendations, remembered dialogue and different valid puzzle parameters where possible. Never pretend a previous visit exists after reset. No forced replay. If storage unavailable, game still works.

Behind the Eye: separate optional accessible inspector, not intrusive during horror. Display real event summary, recommendation score changes, actual provider/model, latency, sanitized response, validation results, applied/rejected/fallback actions and reason, encounter outcome, prior session count. Show observe -> learn -> generate -> validate -> execute -> evaluate -> remember. No fabricated logs, no hidden reasoning claims, no secrets. Compare two distinct runs and show concrete content/puzzle differences. Fallback explicitly labeled. The AI award pitch depends on actual runtime behavior, not merely generated dialogue.

Browser identity: document.title changes by stage (My Computer / It sees you. / Don't leave yet. / Remember tomorrow? / Connection lost. / ... / Welcome back.). Favicon evolves from computer to eye if feasible. Restore on reset; never manipulate real browser controls.

## 7. Visual direction — non-negotiable

Original Chilla's Art-inspired domestic horror (Parasocial, The Closing Shift as atmosphere references only). Forgotten 2000s game with modern social media inside it. No copied commercial assets. XP desktop remains believable: squared windows, pixel icons, dated typography, compressed media. 3D render at 480x270 or 640x360, nearest-neighbour upscale, native-resolution readable UI. Low-poly geometry, 64–256px diffuse textures where practical, restrained dithering, grain, fog, vertex snapping and texture jitter. Dirty concrete, stained plaster, peeling wallpaper, worn wood, rust, irregular blood/grime decals. Palette: #141613 #34372E #61594B #93836A #7798AD #691C1C; dirty olive, nicotine beige, cold monitor blue, dried maroon. Sparse harsh lights and deep shadows; interactables remain readable. Avoid expensive shadows everywhere.

Eyes: asymmetrical phototexture, dirty sclera, branching veins, wet highlights, irregular eyelids, twitching pupil; embedded in environment. Hearts anatomical, irregular pulse and vein retraction. No vector eyes, radial striped iris, glossy cartoon anatomy, straight cracks, smooth gradients, glassmorphism, rounded modern menus, neon cyberpunk, excessive bloom or uniformly red scenes. Hard cuts, held frames, sudden eye movement, stiff 8–12fps character animation aesthetic, brief blackouts; input remains responsive. Reduced effects disables jitter, flicker, head bob and strong distortion. No rapid strobe. Small off-white bitmap/monospace subtitles with dark backing.

## 8. Asset-independent horror production

Build a semantic asset registry with generated defaults and optional URL overrides. All scenes must run from a clean clone with no private assets. Use seeded CanvasTexture generators (128–256px), nearest filtering, layered noise, scratches, water stains, plaster cracks, wood grain, irregular blood decals and worn labels. Bake once per seed; never generate textures each frame. Use geometry and lighting to create physical depth. No flat vector eye or glossy primitive-only room. Use original media, not ripped commercial assets. If sourcing external assets, verify redistribution and record author, URL, license and attribution; never block on downloads. Optional replacements can later be supplied by the other teammate.

| Asset ID | Original fallback |
|---|---|
| eye.main / eye.wall | UV sphere with hand-generated dirty sclera, branching vein texture, offset iris with irregular mottling, dark pupil and eyelid occlusion; instanced wall eyes |
| heart | Asymmetric lobed mesh from merged/deformed spheres or custom lathe geometry, textured muscle striations, branching tube vessels; irregular pulse |
| phone | Beveled dark box, emissive low-res screen, original notification UI |
| bedroom | Box-built bed, mattress, wardrobe, desk, chair, CRT, cables, crumpled paper, cans and clothing meshes with worn textures |
| character | Low-poly segmented humanoid, silhouette, original pixel face texture; normal/exhausted/uncanny variants |
| mirror | Framed render plane with matched camera or scripted character proxy; avoid costly reflection if needed |
| cracks | Seeded branching irregular lines on transparent canvas, layered glass shards |
| media | Original short absurd animations: looping pixel cat, falling chair, bouncing character, fictional reaction cards; no copyrighted clip dependency |
| void | Black fog, floating reused scene objects, falling camera and silhouette |

Use dark, stained materials with variation rather than uniform black. Place geometry at believable human scale. Create at least three distinctive texture sets: wet concrete surveillance chamber, organic cable-filled heart chamber, and nicotine-stained domestic bedroom. Reuse meshes with different lighting and decals. Provide a registry override interface so teammate can swap in GLBs and audio without editing game logic. Keep initial bundle small; lazy-load optional assets.

## 9. Original audio without downloads

Use Web Audio with seeded noise buffers, filters, oscillators and envelopes. Unlock on first click. Master limiter/compressor and conservative gain; no painful peaks. Audio buses: ambience, effects, media, dialogue. Stop/dispose sources on transitions; pause appropriately. Caption meaningful cues. Optional licensed audio overrides may replace synthesized defaults.

- Desktop: short retro UI bleeps, CRT hum, original funny media sounds, increasingly detuned notification.
- Reveal: frozen visual with continuing media, abrupt silence, filtered noise crack and low rumble.
- Eyes: irregular drips from short filtered noise envelopes, layered breath-like noise, distant warped laugh-like rhythmic sounds (or original recorded laugh), spatial panning, phone ring, silence before restrained sting.
- Hearts: paired low-frequency pulses with soft transients, independent layers removed per heart, short wet snap, familiar media replay through lowpass and detune.
- Cleaning: fluorescent buzz, footsteps from filtered noise, paper rustle, breathing, occasional knock, increasingly quiet room.
- Severance: warm startup motif returns in minor/detuned variation, then CRT power-down and silence.
- Friend: ordinary ambience and familiar media; laugh persists after animation stops.
- Void: filtered wind, descending drone, fragments of previous motifs, boot tone at landing.

Do not claim synthesized noise is recorded speech. Use subtitles for dialogue; optional browser speech synthesis only with explicit setting and graceful fallback. Silence and contrast matter more than continuous music.

## 10. Expanded horror scope — Claude stretch goals

Complete the core first. Implement the following as modular, bounded additions in descending priority. Target 4–5 minutes core; optional exploration can extend to 7–9 minutes without mandatory waiting. No extra API calls per object or frame.

### P1 — environmental intelligence and psychological horror

1. **The observation archive:** selected eyes display tiny CRT-like fragments of actual game events. Approach an eye to hear/see a distorted remembered clip or file. Idle players see clearly fictional baseline memories. Eyes turn away when directly observed, then track again; no camera access.
2. **Recommendation contamination:** the same content ID appears in desktop recommendations, heart puzzle, room prop and friend encounter. Preserve recognizable motifs so the player understands the causal connection. Each completed heart removes its motif from ambient sound and wall displays.
3. **The room remembers:** after mirror interaction, a clock jumps, papers duplicate visually, the monitor displays a previously opened fictional file, and a familiar notification sounds from an empty corner. Changes are cosmetic; actual pickup IDs and progress remain stable. Trigger at most one event per cleanup milestone.
4. **False comfort:** after a rejected offer, the algorithm briefly restores warm lighting and a familiar media motif. Player can decline immediately; never hide the exit or punish refusal. Use observed resistance outcomes to choose a different allowed tactic rather than repeat the same scare.
5. **Uncanny friend:** scripted approach, ordinary posture, recognizable meme, held silence, delayed head turn, face texture swap, laugh continuing after mouth stops. Prefer staging and timing over elaborate rigging.
6. **Personalized credits:** render verified event counts as short statements, then show fictional algorithm status and the universal message. On returned desktop show a previous-run file only when memory exists. Add changing tab title and favicon, never interfere with browser controls.

### P2 — optional environmental set pieces

- Short surveillance corridor between eye and heart rooms: repeated door frames and monitor silhouettes, each displaying a different observed content ID. One obvious exit, no maze.
- One optional memory terminal in the bedroom showing a fictional engagement ledger and neglected tasks. It explains the metaphor without exposition dumps.
- A reflection anomaly: the mirror proxy briefly continues a scrolling gesture after the character stops; use a scripted animation, not real player imagery.
- A severance sequence where three fictional connections visibly retract through cables, with monitor text changing from OBSERVING to CONNECTION LOST.
- Void fragments arranged by actual encountered content and completed objectives. Reuse assets and keep text readable.
- Optional alternative exit after credits: explicit Finish or Play again. Finish stops all timers/audio; replay is never automatic.

### P3 — polish only if time remains

Low-resolution postprocessing with restrained ordered dithering and vertex wobble; original bitmap icons; subtle CRT scanlines; spatial audio occlusion approximations; touch controls; more original meme variants; seeded scene variations. Avoid heavy physics, new engines, open-world maps, combat, procedural LLM code, online multiplayer and unrelated lore.

### Collaboration and timebox

At 14:11 IST approximately three hours remain until feature freeze. Suggested sequence: 14:15–15:00 core state/rooms and asset-free renderer; 15:00–15:45 complete five puzzles, cleanup, uninstall and ending; 15:45–16:25 shared AI/memory and P1 horror; 16:25–16:55 smoke tests and selective P2 polish; 16:55–17:15 integration/handoff. Adjust to actual progress. If working in parallel, agree ownership of files and shared contracts before edits; prefer isolated renderer/audio/scene modules. Deliver branch diff, exact run commands, asset registry mapping and known issues. Do not merge competing complete rewrites blindly. Choose the stronger playable build if integration is risky. Reserve 17:15–18:00 for deployment, demo and submission.

## 11. Acceptance / verification

- Fresh run completes seven acts; timed and early reveal work; idle/no-like baseline works.
- Actual desktop actions alter recommendations and later memories; two contrasting runs produce observable differences.
- Phone pickup triggers eye transition; five distinct solvable hearts, hints, refusal and cooldowns work; no essential clues obscured.
- Mirror required; cleanup deposits correct items; uninstall disables three fictional systems; friend/void/credits/returned desktop complete.
- Live provider response changes a puzzle or encounter; inspector shows actual validated and applied action, latency and provider. Test timeout, invalid JSON/config/IDs, stale response and deterministic fallback; no mandatory AI wait.
- Memory survives explicit restart, reset clears it, opt-out/storage failure works. Replay not automatic.
- Escape releases pointer, browser exit unrestricted, mute/reduced effects work, no rapid strobe; timers/audio/listeners cleaned up.
- Verify asset URLs in production, no missing critical dependencies, no keys in bundle, no raw archives, credits complete. Run npm run build and existing targeted tests; browser smoke on desktop and deployed URL if authorized. Report only checks actually performed.

## 12. Submission and pitch

Public GitHub repo created after 11:45 AM IST Dec 22 2026 (verify timestamp), browser-playable link, 90-second demo, two Devpost sentences. Deploy via existing Vercel workflow if authorized; configure custom domain itadaptsand.itremembers.live and verify DNS/TLS and API on separate browser/device. Keep preview playable if custom domain not ready. Do not claim prize eligibility or live AI if unverified.

90-second demo: 0–10 problem/desktop; 10–25 clip replay/like/early reveal; 25–40 eye room and heart transition; 40–60 heart puzzle and personalized interruption, mirror/cleanup/uninstall montage; 60–72 actual Behind the Eye trace and contrasting/remembered run; 72–90 friend, void, restart, domain and takeaway. Capture real functioning gameplay, disclose fallback if used.

Devpost draft (adjust to shipped behavior): Doomscrolling can turn a few minutes of entertainment into hours of neglected responsibilities, so we built a retro psychological horror game where the recommendation algorithm itself becomes the monster. Players reclaim their attention by removing likes, restoring their room and deleting a simulated app while the same adaptive AI that learns their in-game preferences turns those choices into personalized horror encounters and remembers previous visits.

Final takeaway: the player is not fighting an eye; they are confronting a feedback loop. The game ends by asking them to leave, not rewarding another session.

## 13. Final Claude instruction

Implement directly. First establish a working seven-act loop with original procedural assets and deterministic fallback, then connect live Groq/Gemini if keys are available, then expand horror using P1/P2 priorities. Do not stop at a design proposal. The game must be independently runnable without the other teammate's private files. Verify a clean build, full progression, two contrasting gameplay profiles, fallback and memory reset. Report actual provider status, test results, remaining blockers and integration notes. Do not claim unverified live AI or asset licenses.
