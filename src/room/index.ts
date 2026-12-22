import { artMarkup, posts } from '../assets'
import type { DirectorClient, EncounterDecision } from '../ai/client'
import type { GameAudio } from '../audio'
import { eyeTargets } from '../ai/contract'
import { savePreferences, type Preferences, type Session } from '../state'
import { EyeDirector, RoomProgress, systems, eyeAnchors, type Puzzle, type Target } from './puzzles'
import type { BedroomScene } from './scene'

const locations: Record<string, string> = {
  can: 'the floor in front of the desk', wrapper: 'the rug near the foot of the bed',
  shirt: 'beside the bed', socks: 'near the laundry basket', draft: 'the floor near the desk',
  notes: 'the middle of the room', trash: 'the right side of the desk',
  clothes: 'beside the wardrobe', assignment: 'the left end of the desk',
  monitor: 'the desk against the far wall', exit: 'the wall behind your starting position',
}

export function mountRoom(
  root: HTMLElement,
  session: Session,
  preferences: Preferences,
  scene: BedroomScene | null,
  onEnding: () => void,
  ai: DirectorClient,
  audio: GameAudio,
): () => void {
  const progress = new RoomProgress(session)
  const lastClip = [...session.events].reverse().find(event => event.type === 'media' && event.action === 'play')
  const memoryClipId = lastClip?.type === 'media' ? lastClip.id : undefined
  const director = new EyeDirector()
  const controller = new AbortController()
  const { signal } = controller
  const keys = new Set<string>()
  let simple = !scene?.available
  let yaw = 0
  let pitch = 0
  let frame = 0
  let lastFrame = performance.now()
  let idleTime = 0
  let offeredStage: Puzzle | null = null
  let offerTimer = 0
  let offeredPost: string | undefined
  let effectTimer = 0
  let effectActive = false
  let overrideAnchor: number | null = null
  let eyeRetreated = false
  let lastPuzzle: Puzzle = 0
  let panel: 'settings' | 'feed' | null = null
  let focusTarget: string | null = null
  let drag: { x: number; y: number; id: number } | null = null
  let ended = false
  const markerButtons = new Map<string, HTMLButtonElement>()

  root.innerHTML = `
    <main class="room-screen" aria-label="Bedroom">
      <div class="room-view"></div>
      <div class="room-vignette" aria-hidden="true"></div>
      <div class="room-markers"></div>
      <div class="room-crosshair" aria-hidden="true">+</div>
      <section class="room-objective" aria-live="polite">
        <div class="room-stages"><span data-step="0">01 LIKES</span><span data-step="1">02 ROOM</span><span data-step="2">03 APP</span></div>
        <h1 data-objective></h1>
        <p data-hint></p>
        <p class="stuck-hint" data-stuck hidden></p>
      </section>
      <div class="room-tools">
        <button type="button" data-simple>Simple view</button>
        <button type="button" data-effects>Reduce effects</button>
        <button type="button" data-mute>Mute</button>
        <button type="button" data-inspector>Behind the Eye</button>
      </div>
      <section class="simple-room" aria-label="Bedroom simple view" hidden>
        <div class="simple-room-map" aria-hidden="true">
          <span class="map-window">WINDOW</span><span class="map-desk">DESK</span><span class="map-bed">BED</span><span class="map-wardrobe">WARDROBE</span><span class="map-bin">BIN</span><span class="map-laundry">LAUNDRY</span><span class="map-exit">DOOR</span><span class="map-eye" aria-hidden="true">◉</span>
        </div>
        <div class="simple-targets"><h2>Interact</h2><div data-target-list></div></div>
      </section>
      <div class="interaction-hud">
        <button class="interact-button" type="button" hidden><kbd>E</kbd> <span></span></button>
        <p class="room-controls">WASD move · Mouse / arrows look · E interact · Esc release mouse</p>
        <p class="capture-status">Click the room to look around.</p>
      </div>
      <div class="touch-room-controls" hidden>
        <div class="touch-move"><button type="button" data-key="w" aria-label="Move forward">▲</button><div><button type="button" data-key="a" aria-label="Move left">◀</button><button type="button" data-key="s" aria-label="Move back">▼</button><button type="button" data-key="d" aria-label="Move right">▶</button></div></div>
        <div class="touch-look">Drag the room to look around</div>
      </div>
      <aside class="eye-offer" role="dialog" aria-labelledby="offer-title" hidden>
        <div class="offer-eye" aria-hidden="true">◉</div>
        <div><h2 id="offer-title">The eye</h2><p data-offer-line></p>
        <div class="offer-actions"><button type="button" data-reject>Let me go</button><button type="button" data-accept>One more post</button></div></div>
      </aside>
      <div class="director-wash" aria-hidden="true" hidden></div>
      <aside class="director-effect" role="status" hidden>
        <div data-effect-art></div><p data-effect-line></p>
      </aside>
      <section class="room-panel" role="dialog" aria-modal="true" aria-label="Fictional monitor" hidden></section>
    </main>`
  const room = root.querySelector<HTMLElement>('.room-screen')!
  const view = root.querySelector<HTMLElement>('.room-view')!
  const markers = root.querySelector<HTMLElement>('.room-markers')!
  const simpleRoom = root.querySelector<HTMLElement>('.simple-room')!
  const list = root.querySelector<HTMLElement>('[data-target-list]')!
  const mapEye = root.querySelector<HTMLElement>('.map-eye')!
  const interactButton = root.querySelector<HTMLButtonElement>('.interact-button')!
  const capture = root.querySelector<HTMLElement>('.capture-status')!
  const offer = root.querySelector<HTMLElement>('.eye-offer')!
  const panelElement = root.querySelector<HTMLElement>('.room-panel')!
  const effect = root.querySelector<HTMLElement>('.director-effect')!
  const wash = root.querySelector<HTMLElement>('.director-wash')!
  const canvas = scene?.renderer.domElement
  const touch = matchMedia('(pointer: coarse)').matches
  if (scene?.available) {
    view.append(scene.renderer.domElement)
    scene.setup(progress)
    scene.resize(view)
  }
  if (touch) root.querySelector<HTMLElement>('.touch-room-controls')!.hidden = simple

  function releasePointer() {
    if (canvas && document.pointerLockElement === canvas) document.exitPointerLock()
    keys.clear()
  }

  function refreshPreferences() {
    audio.setMuted(preferences.muted)
    room.classList.toggle('reduced-effects', preferences.reducedEffects)
    root.querySelector('[data-effects]')!.textContent = preferences.reducedEffects ? 'Effects reduced' : 'Reduce effects'
    root.querySelector('[data-effects]')!.setAttribute('aria-pressed', String(preferences.reducedEffects))
    root.querySelector('[data-mute]')!.textContent = preferences.muted ? 'Muted' : 'Mute'
    root.querySelector('[data-mute]')!.setAttribute('aria-pressed', String(preferences.muted))
  }

  function refreshMode() {
    room.classList.toggle('simple-mode', simple)
    simpleRoom.hidden = !simple
    view.hidden = simple
    root.querySelector<HTMLElement>('.room-crosshair')!.hidden = simple
    root.querySelector<HTMLElement>('.room-controls')!.hidden = simple
    root.querySelector<HTMLElement>('.touch-room-controls')!.hidden = simple || !touch
    markers.hidden = simple
    const toggle = root.querySelector<HTMLButtonElement>('[data-simple]')!
    toggle.hidden = !scene?.available
    toggle.textContent = simple ? 'First-person view' : 'Simple view'
    interactButton.hidden = true
    capture.hidden = simple
    if (simple) {
      releasePointer()
      focusTarget = null
    } else {
      scene?.resize(view)
    }
  }

  function renderTargets() {
    const targets = progress.targets
    for (const [id, button] of markerButtons) {
      if (!targets.some(target => target.id === id)) {
        button.remove()
        markerButtons.delete(id)
      }
    }
    for (const target of targets) {
      if (markerButtons.has(target.id)) continue
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'room-marker'
      button.dataset.target = target.id
      button.setAttribute('aria-label', target.label)
      button.innerHTML = `<span class="marker-dot"></span><span class="marker-label">${target.label}</span>`
      button.hidden = true
      markers.append(button)
      markerButtons.set(target.id, button)
    }
    list.replaceChildren()
    for (const target of targets) {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.simpleTarget = target.id
      button.textContent = target.label
      list.append(button)
    }
  }

  function refreshProgress() {
    if (progress.puzzle !== lastPuzzle) {
      clearEffect()
      lastPuzzle = progress.puzzle
      ai.stageChanged(progress.puzzle)
    }
    idleTime = 0
    root.querySelector<HTMLElement>('[data-stuck]')!.hidden = true
    root.querySelector('[data-objective]')!.textContent = progress.objective
    root.querySelector('[data-hint]')!.textContent = progress.hint
    for (const step of root.querySelectorAll<HTMLElement>('[data-step]')) {
      const number = Number(step.dataset.step)
      step.classList.toggle('current', number === progress.puzzle)
      step.classList.toggle('done', number < progress.puzzle)
    }
    room.style.setProperty('--restored', String(progress.progress))
    room.classList.toggle('room-restored', progress.puzzle === 3)
    scene?.updateProgress(progress)
    audio.restore(progress.progress, progress.puzzle)
    renderTargets()
  }

  function showHint() {
    const element = root.querySelector<HTMLElement>('[data-stuck]')!
    if (idleTime < 14 || panel || offeredStage !== null) {
      element.hidden = true
      return
    }
    const target = progress.targets[0]
    if (!target) return
    if (progress.puzzle === 0) {
      const index = progress.hearts.findIndex(heart => heart.id === target.id)
      const places = ['in front of the desk', 'beside the bed', 'near the wardrobe', 'near the foot of the bed']
      element.textContent = `Look for the red heart ${places[index]}. Follow its glow.`
    } else {
      element.textContent = `Your next interaction is ${locations[target.id]}.`
    }
    element.hidden = false
  }

  function closePanel() {
    panel = null
    panelElement.hidden = true
    panelElement.replaceChildren()
    keys.clear()
  }

  function renderMonitor() {
    panelElement.innerHTML = `
      <div class="monitor-dialog">
        <header><span>Fictional Instagram · Settings</span><button type="button" data-close-panel aria-label="Close settings">×</button></header>
        <div class="monitor-content">
          <h2>Delete Instagram</h2><p>Disable all three fictional systems to uninstall.</p>
          <div class="monitor-systems">${systems.map(system => {
            const disabled = progress.disabled.has(system.id)
            return `<div><div><strong>${system.name}</strong><p>${system.detail}</p></div><button type="button" data-disable="${system.id}" ${disabled ? 'disabled' : ''}>${disabled ? 'Off' : 'Turn off'}</button></div>`
          }).join('')}</div>
          <p class="monitor-warning">${progress.disabled.size === systems.length ? 'The eye has nothing left to offer.' : 'The eye is waiting for you to change your mind.'}</p>
          <button type="button" class="uninstall-button" data-uninstall ${progress.disabled.size === systems.length ? '' : 'disabled'}>Confirm uninstall</button>
        </div>
      </div>`
  }

  function showMonitor() {
    audio.monitor()
    releasePointer()
    panel = 'settings'
    panelElement.hidden = false
    renderMonitor()
    panelElement.querySelector<HTMLButtonElement>('button')!.focus()
  }

  function dismissOffer(action: 'reject' | 'accept' | null) {
    if (offeredStage === null) return
    if (action) session.record({ type: 'encounter', puzzle: offeredStage, action })
    clearTimeout(offerTimer)
    offer.hidden = true
    offeredStage = null
    if (action === 'accept') {
      panel = 'feed'
      releasePointer()
      panelElement.hidden = false
      const post = posts.find(item => item.id === offeredPost) ?? posts[0]
      panelElement.innerHTML = `
        <div class="monitor-dialog">
          <header>Fictional Instagram · Offline</header>
          <div class="monitor-content return-feed">
            <h2>One more post?</h2>
            ${artMarkup(post.image)}
            <p><strong>@${post.author}</strong> ${post.image.caption}</p>
            <button type="button" data-close-panel>Return to the room</button>
          </div>
        </div>`
      panelElement.querySelector('button')!.focus()
    }
    offeredPost = undefined
  }

  function showOffer(decision: EncounterDecision) {
    offeredStage = progress.puzzle
    session.record({ type: 'encounter', puzzle: progress.puzzle, action: 'offered' })
    offeredPost = decision.action.assetId
    offer.querySelector('[data-offer-line]')!.textContent = decision.dialogue
    offer.hidden = false
    releasePointer()
    offer.querySelector<HTMLButtonElement>('[data-reject]')!.focus()
    offerTimer = window.setTimeout(() => dismissOffer(null), decision.action.durationMs)
  }

  function clearEffect() {
    clearTimeout(effectTimer)
    effectActive = false
    overrideAnchor = null
    eyeRetreated = false
    effect.hidden = true
    wash.hidden = true
    wash.style.opacity = '0'
    effect.querySelector<HTMLElement>('[data-effect-art]')!.replaceChildren()
  }

  function execute(decision: EncounterDecision) {
    const { action, dialogue } = decision
    const anchor = action.type === 'relocate' ? eyeTargets.indexOf(action.target as typeof eyeTargets[number]) : director.anchor
    if (action.type !== 'hint' && action.type !== 'retreat') {
      audio.eye((eyeAnchors[anchor][0] - (scene?.player.x ?? 0)) / 4)
    }
    if (memoryClipId && (action.type === 'offer_feed' || action.type === 'hallucination')) audio.memoryClip(memoryClipId)
    if (action.type === 'offer_feed') {
      showOffer(decision)
      ai.executed(decision)
      return
    }
    clearEffect()
    effectActive = true
    effect.hidden = false
    const line = effect.querySelector<HTMLElement>('[data-effect-line]')!
    line.textContent = dialogue
    switch (action.type) {
      case 'relocate':
        overrideAnchor = eyeTargets.indexOf(action.target as typeof eyeTargets[number])
        line.textContent = `${dialogue} The eye moves to the ${action.target}.`
        break
      case 'retreat':
        eyeRetreated = true
        break
      case 'hint':
        line.textContent = progress.hint
        idleTime = Math.max(idleTime, 14)
        break
      case 'flicker':
        wash.hidden = false
        wash.style.opacity = String(Math.min(.3, action.intensity * .3))
        break
      case 'hallucination': {
        const post = posts.find(item => item.id === action.assetId)
        if (post) {
          const art = effect.querySelector<HTMLElement>('[data-effect-art]')!
          art.innerHTML = artMarkup(post.image)
          art.style.opacity = String(.65 + .35 * action.intensity)
        }
        break
      }
      case 'whisper':
        break
    }
    ai.executed(decision)
    effectTimer = window.setTimeout(clearEffect, action.durationMs)
  }

  function act(id: string) {
    if (ended || panel || offeredStage !== null) return
    const puzzle = progress.puzzle
    const carrying = progress.carrying
    const result = progress.interact(id)
    if (result === 'changed') {
      audio.puzzle(puzzle === 0 ? 'heart' : carrying?.kind ?? 'pickup')
      if (progress.puzzle !== puzzle) dismissOffer(null)
      refreshProgress()
    } else if (result === 'monitor') {
      showMonitor()
    } else if (result === 'exit') {
      ended = true
      releasePointer()
      onEnding()
    }
  }

  function targetFromView(targets: Target[]) {
    if (!scene || simple) return null
    const hit = scene.targetAtCrosshair()
    let best: { id: string; offset: number } | null = null
    for (const target of targets) {
      const position = scene.project(target.position)
      const button = markerButtons.get(target.id)!
      button.hidden = !position.visible
      button.style.left = `${position.x * 100}%`
      button.style.top = `${position.y * 100}%`
      const near = scene.canReach(target)
      button.disabled = !near || Boolean(panel) || offeredStage !== null
      button.classList.toggle('near', near)
      if (position.visible && near) {
        const offset = Math.hypot(position.x - .5, position.y - .5)
        if (offset <= .115 && (!best || best.offset > offset)) best = { id: target.id, offset }
      }
    }
    return hit ?? best?.id ?? null
  }

  function renderInteraction() {
    const targets = progress.targets
    focusTarget = targetFromView(targets)
    for (const [id, button] of markerButtons) button.classList.toggle('targeted', id === focusTarget)
    const target = targets.find(item => item.id === focusTarget)
    interactButton.hidden = !target || simple || Boolean(panel) || offeredStage !== null
    if (target) interactButton.querySelector('span')!.textContent = target.label
  }

  function changeLook(dx: number, dy: number) {
    yaw -= dx * .003
    pitch = Math.max(-1.25, Math.min(1.25, pitch - dy * .003))
  }

  function requestCapture() {
    if (!canvas || simple || panel || offeredStage !== null || touch || ai.inspectorOpen) return
    canvas.focus({ preventScroll: true })
    try {
      const request = canvas.requestPointerLock()
      if (request) void request.catch(() => {})
    } catch {
      capture.textContent = 'Mouse capture unavailable · drag to look, or use arrows.'
    }
  }

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) capture.textContent = 'Mouse captured · Esc to release'
    else {
      keys.clear()
      capture.textContent = touch ? 'Drag to look around.' : 'Click to look · drag or use arrows if unavailable.'
    }
  }, { signal })
  document.addEventListener('pointerlockerror', () => {
    capture.textContent = 'Drag to look, or use the arrow keys.'
  }, { signal })
  document.addEventListener('mousemove', event => {
    if (document.pointerLockElement === canvas && !panel && offeredStage === null && !simple) changeLook(event.movementX, event.movementY)
  }, { signal })
  canvas?.addEventListener('click', requestCapture, { signal })
  canvas?.addEventListener('pointerdown', event => {
    if (document.pointerLockElement === canvas || panel || offeredStage !== null) return
    if (event.button !== 0) return
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId }
    canvas.setPointerCapture(event.pointerId)
  }, { signal })
  canvas?.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId || document.pointerLockElement === canvas) return
    changeLook(event.clientX - drag.x, event.clientY - drag.y)
    drag.x = event.clientX
    drag.y = event.clientY
  }, { signal })
  canvas?.addEventListener('lostpointercapture', () => { drag = null }, { signal })

  window.addEventListener('keydown', event => {
    if (ai.inspectorOpen) return
    const key = event.key.toLowerCase()
    if (key === 'escape') {
      if (panel) closePanel()
      else if (offeredStage !== null) dismissOffer('reject')
      releasePointer()
      return
    }
    if (panel || offeredStage !== null || simple) return
    if (key === 'e' && !event.repeat && focusTarget) {
      event.preventDefault()
      act(focusTarget)
    } else if (['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
      event.preventDefault()
      keys.add(key)
    }
  }, { signal })
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()), { signal })
  window.addEventListener('blur', () => keys.clear(), { signal })
  document.addEventListener('visibilitychange', () => keys.clear(), { signal })
  window.addEventListener('resize', () => { if (!simple) scene?.resize(view) }, { signal })

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    const key = button.dataset.key!
    button.addEventListener('pointerdown', event => {
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      keys.add(key)
    }, { signal })
    button.addEventListener('lostpointercapture', () => keys.delete(key), { signal })
    button.addEventListener('pointerup', () => keys.delete(key), { signal })
  }

  room.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!button) return
    if (button.dataset.simpleTarget && simple) act(button.dataset.simpleTarget)
    else if (button.dataset.target && !simple && !button.disabled) act(button.dataset.target)
    else if (button === interactButton && focusTarget) act(focusTarget)
    else if ('simple' in button.dataset) {
      simple = !simple
      refreshMode()
    } else if ('effects' in button.dataset) {
      preferences.reducedEffects = !preferences.reducedEffects
      savePreferences(preferences)
      refreshPreferences()
    } else if ('mute' in button.dataset) {
      preferences.muted = !preferences.muted
      if (!preferences.muted) audio.unlock()
      savePreferences(preferences)
      refreshPreferences()
    } else if ('inspector' in button.dataset) {
      releasePointer()
      ai.openInspector()
    } else if ('reject' in button.dataset) dismissOffer('reject')
    else if ('accept' in button.dataset) dismissOffer('accept')
    else if ('closePanel' in button.dataset) closePanel()
    else if (button.dataset.disable && panel === 'settings') {
      if (progress.disable(button.dataset.disable)) {
        audio.puzzle('system')
        refreshProgress()
        renderMonitor()
        panelElement.querySelector<HTMLButtonElement>('[data-disable]:not(:disabled), [data-uninstall]:not(:disabled)')?.focus()
      }
    } else if ('uninstall' in button.dataset && panel === 'settings' && progress.uninstall()) {
      audio.puzzle('uninstall')
      closePanel()
      refreshProgress()
    }
  }, { signal })

  function animate(now: number) {
    if (ended) return
    const dt = Math.min(.1, Math.max(0, (now - lastFrame) / 1000))
    lastFrame = now
    if (!simple && !scene?.available) {
      simple = true
      refreshMode()
    }
    const active = !document.hidden && !panel && offeredStage === null && !ai.inspectorOpen
    if (!simple && scene?.available) {
      if (active) {
        const forward = Number(keys.has('w')) - Number(keys.has('s'))
        const strafe = Number(keys.has('d')) - Number(keys.has('a'))
        const length = Math.max(1, Math.hypot(forward, strafe))
        yaw += (Number(keys.has('arrowleft')) - Number(keys.has('arrowright'))) * dt * 1.8
        pitch = Math.max(-1.25, Math.min(1.25, pitch + (Number(keys.has('arrowup')) - Number(keys.has('arrowdown'))) * dt * 1.4))
        const previousX = scene.player.x
        const previousZ = scene.player.z
        scene.move((strafe * Math.cos(yaw) - forward * Math.sin(yaw)) * dt * 2.35 / length,
          (-forward * Math.cos(yaw) - strafe * Math.sin(yaw)) * dt * 2.35 / length)
        if (Math.hypot(scene.player.x - previousX, scene.player.z - previousZ) > .001) audio.step()
        scene.lookAt(yaw, pitch)
      }
      scene.updateEye(overrideAnchor ?? director.anchor, progress.puzzle !== 3 && !eyeRetreated)
      scene.render()
      renderInteraction()
    }
    const eyePosition = eyeAnchors[overrideAnchor ?? director.anchor]
    mapEye.hidden = !simple || progress.puzzle === 3 || eyeRetreated
    mapEye.style.left = `${Math.max(2, Math.min(98, (eyePosition[0] + 4) / 8 * 100))}%`
    mapEye.style.top = `${Math.max(2, Math.min(98, (eyePosition[2] + 4.5) / 9 * 100))}%`
    if (active) idleTime += dt
    const previousAnchor = director.anchor
    const encounter = director.advance(document.hidden ? 0 : dt, progress.puzzle, !simple && Boolean(scene?.lookingAtEye()), active && !effectActive)
    if (encounter) execute(ai.choose(progress.puzzle, encounter.index, idleTime >= 14))
    else if (active && !effectActive && previousAnchor !== director.anchor && progress.puzzle !== 3) audio.eye((eyeAnchors[director.anchor][0] - (scene?.player.x ?? 0)) / 4)
    showHint()
    frame = requestAnimationFrame(animate)
  }

  refreshPreferences()
  refreshMode()
  refreshProgress()
  frame = requestAnimationFrame(animate)

  return () => {
    ended = true
    cancelAnimationFrame(frame)
    clearTimeout(offerTimer)
    clearEffect()
    releasePointer()
    controller.abort()
    markerButtons.clear()
  }
}
