# PLEASE CLOSE THIS TAB. — Final implementation contract

> It doesn't want you dead. It wants you online.

Domain: `itadaptsand.itremembers.live` | Deadline: 18:00 IST, 22 December 2026 | Feature freeze: 17:15 IST or earlier.

## 0. Codex execution contract

Implement this document directly in the existing repository. This is the authoritative consolidated specification; it supersedes conflicting stage order, ending, optional mirror and visual instructions in AGENTS.md, GAME_DESIGN.md, VISUAL_DIRECTION.md, AI_DIRECTOR.md, AUDIO_DIRECTION.md, IMPLEMENTATION.md, CODEX_PROMPTS.md, SUBMISSION.md, HORROR_OVERHAUL.md and HORROR_ASSET_CHECKLIST.md. Retain compatible existing behavior. ASSET_MANIFEST.txt is the asset index, not a design document. Inspect relevant code only; do not repeatedly scan the repository or binary assets. Preserve working desktop, controls, telemetry, AI integration and deployment infrastructure. No new engine, unnecessary dependencies, unrelated refactors or duplicated docs. Implement the entire playable loop before polishing individual scenes. Do not stop at the first room. Run targeted checks and a production build. Report changed files, actual checks, AI status and blockers in at most ten lines. Do not commit or deploy without authorization. Never expose secrets.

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

## 8. Asset integration — use existing local files

Raw assets/ is ignored by Git, approximately 1.4GB before final RAR extraction. ASSET_MANIFEST.txt contains 634 candidate paths. Search selectively by filename; no external asset hunting or loading entire packs into context. Prefer GLB, preserve dependencies, use original textures rather than x4_Nearest duplicates. Copy only selected license-compatible runtime files to public/assets/{models,textures,audio,video,ui}, or existing equivalent. Central semantic registry with lightweight fallback per asset. Preload next scene essentials asynchronously, lazy-load rest. Target roughly 33–49MB total runtime assets/code as a budget, not a measured requirement. Do not deploy raw archives. Review license/README for each selected asset; record filename, source URL, author, license, attribution in ASSET_CREDITS.md or existing ASSETS.md. If license unclear, substitute original/procedural fallback. Do not commit keys or raw assets. No ripped game assets, unlicensed music or hotlinked memes.

| Source / filename | Intended use |
|---|---|
| blue_eyeball_free.glb | Main eye reveal and lunging eye |
| low_poly_eyeball.glb | Instanced watching eyes |
| anatomical_heart_3d_model-2.glb | Five hearts, shared model |
| Free_PSX_Horror_Textures/Original | Walls, concrete, floors, organic surfaces, grime/decals |
| LESED_FREE_Horror_Jam_Kit | Suitable overlays, icons, Gravewire font if licensed |
| PSXHorrorStarterPack/GLB | Bed_01, Wardrobe_01, Door_Barricaded_01, Floor_Planks_2m_01, Light_Bulb_Hanging_01, Wall_Window_Boarded_2m_01 |
| PSX_Old_Objects_90s_TV_Room/models | CRTTV, DESKLAMP, WALLCLOCK, BOOK variants, NIGHTSTAND, RADIO, RUG |
| FREE_PSX_LateNight_Japan_Horror_Starter_Pack | Payphone, Platform_Bench, Vending_Outdoor, WallClock_3AM, CRT security monitor for escape/room |
| PSX Character.fbx | Protagonist mirror/fall, if compatible |
| Simple_Character_PSX/model/glb/simple-character-psx.glb + character_256.png | Friend, alternate normal/uncanny texture; protagonist fallback |
| retro_props.zip | Select clutter only if easy; combined FBX/OBJ may require separation, avoid costly conversion |
| amb_pck_1.zip, Pack.zip, psx-extra | Ambience and sound effects |

Phone, trash, clothes, mirror, irregular cracks and face variants may need simple original meshes/textures or billboards. Model quality, rigging, audio suitability and licenses are not verified by filenames. Do not block on missing assets. Prefer actual supplied organic models over cartoon substitutes; fallback should match aesthetic. Use 5–8 short original/licensed meme clips if available; fallback fictional media if not.

## 9. Audio direction and mapping

Audio unlock on first click, master volume conservative, mute always available, no painful peaks. Use local licensed clips, compress WAV to OGG/MP3 if practical. Crossfade ambience only where appropriate; hard silence for key horror beats. Stop/dispose old sources on transition, no overlapping media. Web Audio procedural fallback. Important cues captioned.

| Act | Sound design |
|---|---|
| Desktop | Nostalgic startup/clicks, funny clip audio only while playing, low hum, reversed notification; OPEN MENU.wav / CLOSE MENU.wav |
| Reveal | Audio continues briefly after freeze, white noise, silence, breaking glass, low rumble |
| Eyes | Wet dripping, distorted laughter, limited positional whispers, tunnel steps, CALLING PHONE SFX.wav; NO ANSWER PHONE SFX.wav then silence before scary impact.wav / restrained scream |
| Hearts | Deep heartbeat layers diminish with removal; flesh snap/blood splash 2.wav, WRONG OBJECT.wav, corrupted familiar audio (lowpass/pitch), demon breathing.wav |
| Cleaning | Fluorescent buzz, strong breathe person.wav, PICK UP OBJECT.wav, occasional knock door.wav, cloth/bin sounds; quiet as clutter disappears |
| Severance | Quiet fan, sparse bargaining, CRT shutdown; no triumphant fanfare |
| Friend | SAFE FROM STORM OUT SFX.wav if suitable, normal ambience, familiar meme, lingering distorted laugh |
| Void | Deep drone, falling wind, fragments of earlier sounds, CRT boot at chair landing |

Standalone Freesound-style files can be located by prefixes 273625 (fluorescent), 338857 (drips), 386530 (breathing), 595050 (heartbeat), 595482 (flesh), 718345 (distortion), 777085 (scream), 845391 (drone), 853703 (glass), 881762 (CRT). Audition before use; names are clues, not verified sound contents. Avoid cheerful PUZZLE SOLVED.wav unless deliberately distorted. Silence is part of the score.

## 10. Execution priority and deadline

P0: complete stage machine and desktop; organic reveal; eye room; five distinct deterministic heart templates; mirror/cleanup/uninstall; friend/void/credits/paused restart. Use shared room/controller and simple geometry. Then connect shared recommendation scores, live director configs/actions, resistance feedback, memory and inspector. Integrate selected models/audio as each scene is built. Test a full loop before extra polish. P1: personalized outro, browser identity, refined eye tracking, face variants and audio timing. P2: optional montage, touch controls, extra decals and cinematic detail. If time short, simplify mirror/friend to billboards, reuse rooms, simple void, fallback assets; do not cut core mechanics, AI action path or ending. No new maps or features. Freeze by 17:15, reserve 45 minutes for demo/submission. Do not depend on quota refresh to obtain a playable build.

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

## 13. Consolidation notes

Based on the latest original design pack, horror overhaul, asset checklist, terminal manifests and subsequent algorithm-antagonist discussion. The seven-act overhaul replaces the original warm ending and single-room structure. Suggested scoring weights, asset budgets and template/personality pairing are implementation defaults, not measured results. Local ASSETS.md and the full 634-entry manifest were not supplied as readable files here; Codex must consult them locally for exact paths and attribution. No implementation or license verification is claimed by this specification.
