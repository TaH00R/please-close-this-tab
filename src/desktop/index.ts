import { iconMarkup } from '../art'
import { artMarkup, assets, posts } from '../assets'
import type { DirectorClient } from '../ai/client'
import type { GameAudio } from '../audio'
import { summarizeSession } from '../ai/telemetry'
import { preferenceScore } from '../ai/contract'
import { readMemory, resetMemory } from '../memory'
import { DESKTOP_DURATION, savePreferences, type Corruption, type Preferences, type RevealReason, type Session } from '../state'
import { createMediaPlayer } from './media'
import { WindowManager, type AppDefinition } from './windows'

const shortcuts = [
  { id: 'memes', title: 'Memes', icon: 'folder' },
  { id: 'clips', title: 'Funny clips', icon: 'film' },
  { id: 'feed', title: 'Instagram', icon: 'camera' },
  { id: 'assignment', title: 'Assignment.doc', icon: 'doc' },
  { id: 'tomorrow', title: 'tomorrow.txt', icon: 'note' },
  { id: 'room', title: 'room.jpg', icon: 'picture' },
  { id: 'screen-time', title: 'Screen time', icon: 'clock' },
  { id: 'reveal', title: 'DO_NOT_OPEN.exe', icon: 'eye' },
  { id: 'bin', title: 'Recycle Bin', icon: 'bin' },
] as const

const deletedFiles = [
  { id: 'draft', name: 'finish_essay.doc', text: 'I had a sentence for the ending.\nI opened the phone to write it down.' },
  { id: 'wash', name: 'laundry.txt', text: 'The machine stopped an hour ago.\nI’ll get up when this one ends.' },
  { id: 'sleep', name: 'bedtime.txt', text: '11:00 PM   lights out\n11:05 PM   lights out\n11:10 PM   lights out\n\n3:33 AM    dismiss all' },
  { id: 'readme', name: 'readme_old.txt', text: `I wrote the part that picks the next post.

We used to stop when the queue ran out.
People went to bed. I could see it in the graph.

I was the one who filled the queue again.

Last night I waited for the last post.
I knew better.` },
]

function algorithmLog(session: Session) {
  const { content, counts } = summarizeSession(session)
  const ranked = content.sort((a, b) => preferenceScore(b) - preferenceScore(a))
  return [
    'recommendation service / current session',
    'objective     keep this window open',
    `feed scroll   ${counts.scrollPixels} px`,
    `active likes  ${session.likedPostIds.size}`,
    '',
    ...ranked.map(item => `${item.id}  score ${preferenceScore(item)}\n  views ${item.views}  likes ${item.likes}  returns ${item.revisits}`),
    '',
    ranked.length ? `keep close    ${ranked[0].id}` : 'waiting for a signal',
    'stop condition    missing',
  ].join('\n')
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function fileButton(id: string, name: string, icon: string) {
  return `<button type="button" class="file-tile" data-open="${id}"><span aria-hidden="true">${iconMarkup(icon)}</span><span>${name}</span></button>`
}

export function mountDesktop(
  root: HTMLElement,
  session: Session,
  preferences: Preferences,
  onReveal: (reason: RevealReason) => void,
  ai: DirectorClient,
  audio: GameAudio,
  returned?: { facts: string[]; saved: boolean; onRestart: () => void },
): () => void {
  const controller = new AbortController()
  const { signal } = controller
  let timer = 0
  let recordVisiblePosts: (() => void) | undefined

  const memory = readMemory()

  root.innerHTML = `
    <main class="desktop ${assets.wallpaper.className}" aria-label="Fictional computer desktop">
      <div class="landscape" aria-hidden="true"><div class="cloud cloud-one"></div><div class="cloud cloud-two"></div><div class="hill hill-back"></div><div class="hill hill-front"></div></div>
      <div class="window-area">
        <div class="desktop-icons">
          ${shortcuts.map(item => `<button type="button" class="desktop-icon" data-open="${item.id}"><span class="icon-art" aria-hidden="true">${iconMarkup(item.icon)}</span><span>${item.id === 'reveal' ? 'DO_NOT_OPEN<wbr>.exe' : item.title}</span></button>`).join('')}
        </div>
        <div class="desktop-caption" aria-hidden="true">HOME COMPUTER <span>•</span> PERSONAL SESSION</div>
      </div>
      <div class="notification" role="status" hidden>
        <button type="button" aria-label="Dismiss notification">×</button>
        <strong>System notification</strong>
        <p>You're still here. Good.</p>
      </div>
      <div class="cursor-eye" aria-hidden="true" hidden><span></span></div>
      <div class="start-menu" hidden>
        <div class="start-user"><span>👤</span> Local user</div>
        <div class="start-programs">${shortcuts.map(item => `<button type="button" data-open="${item.id}"><span aria-hidden="true">${iconMarkup(item.icon)}</span> ${item.title}</button>`).join('')}</div>
        <div class="start-settings">
          <button type="button" class="classic-button" data-inspector>Behind the Eye</button>
          <label><input type="checkbox" data-preference="muted"> Mute sounds</label>
          <label><input type="checkbox" data-preference="reducedEffects"> Reduced effects</label>
        </div>
      </div>
      <footer class="taskbar">
        <button type="button" class="start-button" aria-expanded="false"><span aria-hidden="true" class="start-symbol">▦</span> start</button>
        <div class="task-buttons" aria-label="Open windows"></div>
        <div class="tray">
          <span class="elapsed" title="Actual elapsed play time">Session <output data-elapsed>0:00</output></span>
          <span class="fictional-clock" title="Fictional computer clock"><span data-clock>9:47 PM</span><small data-clock-date>Monday</small></span>
        </div>
      </footer>
      <dialog class="entry-dialog" aria-labelledby="entry-title">
        <div class="dialog-title">Welcome to your computer</div>
        <div class="dialog-content">
          <img class="entry-icon" src="/logo.png" alt="">
          <div>
            <h1 id="entry-title">Please close this tab.</h1>
            <p>It doesn't want you dead. It wants you online.</p>
            <p class="entry-warning">A short horror game, about ten minutes. Contains blood, eyes, sudden loud scares and distorted faces. Headphones help.</p>
            <p class="privacy-note">Game event counts and fictional content IDs may be sent to Groq or Gemini. Up to five completed runs are remembered on this device. Memory can be reset.</p>
            ${memory ? `<p class="return-memory">Restoring session ${memory.completed}. Last visit lasted ${formatTime(memory.elapsedSeconds * 1000)}. ${memory.likedPosts ? 'I kept the hearts.' : 'I left your place open.'} <button class="memory-reset-link" type="button">Forget previous run</button></p>` : ''}
            <label><input type="checkbox" data-preference="reducedEffects"> Reduce screen effects</label>
            <label><input type="checkbox" data-preference="muted"> Mute sounds</label>
          </div>
        </div>
        <div class="dialog-actions"><button type="button" class="classic-button enter-button">Enter desktop</button></div>
      </dialog>
    </main>`

  const desktop = root.querySelector<HTMLElement>('.desktop')!
  const area = root.querySelector<HTMLElement>('.window-area')!
  const taskbar = root.querySelector<HTMLElement>('.task-buttons')!
  const startMenu = root.querySelector<HTMLElement>('.start-menu')!
  const startButton = root.querySelector<HTMLButtonElement>('.start-button')!
  const notification = root.querySelector<HTMLElement>('.notification')!
  const eye = root.querySelector<HTMLElement>('.cursor-eye')!
  const dialog = root.querySelector<HTMLDialogElement>('dialog')!
  const manager = new WindowManager(area, taskbar, session, signal)

  function renderPreferences() {
    audio.setMuted(preferences.muted)
    desktop.classList.toggle('reduced-effects', preferences.reducedEffects)
    for (const input of root.querySelectorAll<HTMLInputElement>('[data-preference]')) {
      input.checked = preferences[input.dataset.preference as keyof Preferences]
    }
  }

  function renderStatus() {
    for (const elapsed of root.querySelectorAll<HTMLOutputElement>('[data-elapsed]')) elapsed.value = formatTime(session.elapsedMs)
    const jumped = returned || session.corruption.has('clock')
    root.querySelector('[data-clock]')!.textContent = jumped ? '3:33 AM' : '9:47 PM'
    root.querySelector('[data-clock-date]')!.textContent = jumped ? 'Tuesday' : 'Monday'
    const log = root.querySelector<HTMLElement>('[data-algorithm-log]')
    if (log && log.dataset.events !== String(session.events.length)) {
      log.dataset.events = String(session.events.length)
      const text = algorithmLog(session)
      if (log.textContent !== text) log.textContent = text
    }
    const values = {
      likes: session.likedPostIds.size,
      files: session.events.filter(event => event.type === 'file').length,
      media: session.events.filter(event => event.type === 'media' && event.action === 'play').length,
      scroll: session.events.reduce((sum, event) => sum + (event.type === 'scroll' ? event.pixels : 0), 0),
    }
    for (const element of root.querySelectorAll<HTMLElement>('[data-stat]')) {
      element.textContent = String(values[element.dataset.stat as keyof typeof values])
    }
  }

  function applyCue(cue: Corruption) {
    desktop.classList.add(`corruption-${cue}`)
    if (cue === 'wallpaper') document.title = 'My Comput_er'
    if (cue === 'cursor') document.title = 'Our Computer'
    if (cue === 'notification') {
      notification.hidden = false
      audio.notification()
    } else if (cue === 'cursor') {
      eye.hidden = false
    }
  }

  function tick() {
    for (const cue of session.advance()) applyCue(cue)
    recordVisiblePosts?.()
    ai.desktopTick()
    renderStatus()
    if (session.elapsedMs >= DESKTOP_DURATION) onReveal('timed')
  }

  function setMenu(isOpen: boolean) {
    startMenu.hidden = !isOpen
    startButton.setAttribute('aria-expanded', String(isOpen))
  }

  const definitions: AppDefinition[] = [
    {
      id: 'bin', title: 'Recycle Bin', icon: 'bin', width: 515, height: 340,
      build(body) {
        body.innerHTML = `<div class="explorer-toolbar"><label><input type="checkbox"> Show hidden files</label></div>
          <div class="file-grid">${deletedFiles.map(file => fileButton(file.id, file.name, 'doc')).join('')}
          ${fileButton('algorithm', 'algorithm.log', 'note')}</div>
          <div class="statusbar">Deleted at 3:33 AM</div>`
        const log = body.querySelector<HTMLElement>('[data-open="algorithm"]')!
        const toggle = body.querySelector('input')!
        log.hidden = true
        toggle.addEventListener('change', () => { log.hidden = !toggle.checked })
      },
    },
    ...deletedFiles.map((file): AppDefinition => ({
      id: file.id, title: file.name + ' — Notepad', icon: 'note', width: 435, height: 325,
      build(body) {
        const note = document.createElement('pre')
        note.className = 'notepad'
        note.textContent = file.text
        body.append(note)
      },
    })),
    {
      id: 'algorithm', title: 'algorithm.log — Notepad', icon: 'note', width: 430, height: 350,
      build(body) {
        body.innerHTML = '<pre class="notepad" data-algorithm-log></pre>'
      },
    },
    {
      id: 'memes', title: 'Memes', icon: 'folder', width: 460, height: 300,
      build(body) {
        body.innerHTML = `<div class="explorer-toolbar"><span>${iconMarkup('folder')}</span> C:\\Users\\You\\Memes</div><div class="file-grid">${assets.memes.map(item => fileButton(item.id, item.file, 'picture')).join('')}</div><div class="statusbar">3 objects</div>`
      },
    },
    {
      id: 'clips', title: 'Funny clips', icon: 'film', width: 460, height: 280,
      build(body) {
        body.innerHTML = `<div class="explorer-toolbar"><span>${iconMarkup('folder')}</span> C:\\Users\\You\\Videos</div><div class="file-grid">${assets.clips.map(clip => fileButton(clip.id, clip.file, 'film')).join('')}</div><div class="statusbar">2 objects · Local files</div>`
      },
    },
    {
      id: 'feed', title: 'Instagram — Fictional feed', icon: 'camera', width: 390, height: 545,
      build(body) {
        body.classList.add('feed-body')
        const taste = ai.favourites()
        const rank = (id: string) => taste.includes(id) ? taste.indexOf(id) : taste.length
        const ranked = [...posts].sort((a, b) => rank(a.id) - rank(b.id))
        body.innerHTML = `
          <div class="feed-header"><div class="feed-logo">◎</div><div><strong>Instagram</strong><small>Fictional feed · Offline</small></div><span class="feed-profile">YOU</span></div>
          <div class="feed-scroll" tabindex="0" aria-label="Fictional posts">
            <div class="feed-section-title">Your feed <span>${ai.remembered ? `Because you looked at @${ranked[0].author} last time` : 'Suggested for you'}</span></div>
            ${ranked.map(post => `
              <article class="post" data-post="${post.id}">
                <header><span class="avatar" style="background:${post.color}">${post.initials}</span><strong>${post.author}</strong><span class="post-age">now</span></header>
                ${artMarkup(post.image)}
                <div class="post-info">
                  <button type="button" class="like-button" data-like="${post.id}" aria-label="Like post by ${post.author}" aria-pressed="false"><span aria-hidden="true">♡</span> <span data-like-count>${post.likes}</span></button>
                  <p><strong>${post.author}</strong> ${post.image.caption}</p>
                </div>
              </article>`).join('')}
            <div class="feed-end">You're all caught up.</div>
          </div>`
        for (const button of body.querySelectorAll<HTMLButtonElement>('[data-like]')) {
          const post = posts.find(item => item.id === button.dataset.like)!
          const update = () => {
            const liked = session.likedPostIds.has(post.id)
            button.setAttribute('aria-pressed', String(liked))
            button.setAttribute('aria-label', `${liked ? 'Unlike' : 'Like'} post by ${post.author}`)
            button.firstElementChild!.textContent = liked ? '♥' : '♡'
            button.querySelector('[data-like-count]')!.textContent = String(post.likes + Number(liked))
          }
          update()
          button.addEventListener('click', () => {
            session.toggleLike(post.id)
            update()
            renderStatus()
          })
        }
        const feed = body.querySelector<HTMLElement>('.feed-scroll')!
        const visible = new Set<string>()
        recordVisiblePosts = () => {
          const window = body.closest<HTMLElement>('.window')
          if (!body.isConnected || !window || window.hidden || window.classList.contains('inactive') || document.hidden) {
            visible.clear()
            return
          }
          const viewport = feed.getBoundingClientRect()
          for (const article of feed.querySelectorAll<HTMLElement>('[data-post]')) {
            const id = article.dataset.post!
            const bounds = article.getBoundingClientRect()
            const overlap = Math.max(0, Math.min(bounds.bottom, viewport.bottom) - Math.max(bounds.top, viewport.top))
            if (overlap >= Math.min(bounds.height, viewport.height) * .45 && overlap > 0) {
              if (!visible.has(id)) session.record({ type: 'view', id })
              visible.add(id)
            } else visible.delete(id)
          }
        }
        let lastScroll = 0
        feed.addEventListener('scroll', () => {
          const pixels = Math.round(Math.abs(feed.scrollTop - lastScroll))
          lastScroll = feed.scrollTop
          if (pixels) session.record({ type: 'scroll', pixels })
          recordVisiblePosts?.()
        }, { passive: true })
      },
    },
    {
      id: 'assignment', title: 'Assignment.doc — WordPad', icon: 'doc', width: 510, height: 390,
      build(body) {
        session.record({ type: 'file', id: 'assignment' })
        body.innerHTML = `
          <div class="document-toolbar">File &nbsp; Edit &nbsp; View &nbsp; Format</div>
          <article class="paper"><div class="paper-meta">ENGLISH 104 · DUE TOMORROW, 8:00 AM</div><h2>Reflection essay</h2><p>Write 500 words on how you spend your free time and what you would like to change.</p><hr><p><strong>My reflection</strong></p><p>I keep telling myself I'll start after just one more video.</p><p class="incomplete">[unfinished]</p></article>
          <div class="statusbar">Draft · 1 page</div>`
      },
    },
    {
      id: 'tomorrow', title: 'tomorrow.txt — Notepad', icon: 'note', width: 390, height: 340,
      build(body) {
        session.record({ type: 'file', id: 'tomorrow' })
        body.innerHTML = `<div class="document-toolbar">File &nbsp; Edit &nbsp; Help</div><pre class="notepad">tomorrow

- finish the assignment
- pick up the clothes
- take out the trash
- sleep before midnight

put the phone down for a bit.

actually do it this time.</pre><div class="statusbar">8 lines · Saved locally (fictional)</div>`
      },
    },
    {
      id: 'room', title: 'room.jpg — Picture Viewer', icon: 'picture', width: 500, height: 360,
      build(body) {
        session.record({ type: 'file', id: 'room' })
        body.innerHTML = `<div class="picture-viewer">${artMarkup(assets.room)}<div class="statusbar">room.jpg · Last modified yesterday</div></div>`
      },
    },
    {
      id: 'screen-time', title: 'Screen time', icon: 'clock', width: 340, height: 335,
      build(body) {
        body.innerHTML = `<div class="screen-time"><h2>This session</h2><p>Actual elapsed play time</p><output class="big-time" data-elapsed>0:00</output><dl><div><dt>Liked posts</dt><dd data-stat="likes">0</dd></div><div><dt>Files opened</dt><dd data-stat="files">0</dd></div><div><dt>Clips played</dt><dd data-stat="media">0</dd></div><div><dt>Feed scrolled (px)</dt><dd data-stat="scroll">0</dd></div></dl><p class="privacy-note">Only activity inside this fictional desktop is recorded.</p></div>`
        renderStatus()
      },
    },
    ...assets.memes.map((item): AppDefinition => ({
      id: item.id, title: `${item.file} — Picture Viewer`, icon: 'picture', width: 440, height: 340,
      build(body) {
        session.record({ type: 'file', id: item.id })
        body.innerHTML = `<div class="picture-viewer">${artMarkup(item)}<p class="image-caption">${item.caption}</p><div class="statusbar">${item.file}</div></div>`
      },
    })),
    ...assets.clips.map((clip): AppDefinition => ({
      id: clip.id, title: `${clip.file} — Media Player`, icon: 'film', width: 500, height: 365,
      build(body) {
        session.record({ type: 'file', id: clip.id })
        return createMediaPlayer(body, clip, session, audio)
      },
    })),
  ]

  function open(id: string) {
    if (session.startedAt === null) return
    setMenu(false)
    if (id === 'reveal') {
      onReveal('early')
      return
    }
    const app = definitions.find(item => item.id === id)
    if (app) manager.open(app)
    renderStatus()
  }

  desktop.addEventListener('click', event => {
    if ((event.target as HTMLElement).closest('button')) audio.click()
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-open]')
    if (button?.dataset.open) open(button.dataset.open)
    else if (!startMenu.contains(event.target as Node) && !startButton.contains(event.target as Node)) setMenu(false)
  }, { signal })
  desktop.addEventListener('change', event => {
    const input = event.target as HTMLInputElement
    const key = input.dataset.preference as keyof Preferences | undefined
    if (key) {
      preferences[key] = input.checked
      if (key === 'muted' && !preferences.muted && session.startedAt !== null) audio.unlock()
      savePreferences(preferences)
      renderPreferences()
    }
  }, { signal })
  startButton.addEventListener('click', () => setMenu(startMenu.hidden), { signal })
  desktop.querySelector('[data-inspector]')!.addEventListener('click', () => {
    setMenu(false)
    ai.openInspector()
  }, { signal })
  notification.querySelector('button')!.addEventListener('click', () => { notification.hidden = true }, { signal })
  desktop.addEventListener('pointermove', event => {
    if (!session.corruption.has('cursor') || preferences.reducedEffects || event.pointerType === 'touch') return
    eye.style.left = `${event.clientX + 12}px`
    eye.style.top = `${event.clientY + 12}px`
  }, { signal })

  dialog.addEventListener('cancel', event => event.preventDefault(), { signal })
  dialog.querySelector('.memory-reset-link')?.addEventListener('click', () => {
    resetMemory()
    dialog.querySelector('.return-memory')?.remove()
  }, { signal })
  dialog.querySelector('.enter-button')!.addEventListener('click', () => {
    session.start()
    dialog.close()
    audio.unlock()
    audio.startup()
    open('feed')
    timer = window.setInterval(tick, 100)
    tick()
  }, { signal })
  document.addEventListener('visibilitychange', tick, { signal })
  renderPreferences()
  renderStatus()
  if (returned) {
    document.title = 'Welcome back.'
    desktop.classList.add('returned', 'corruption-clock')
    manager.open({
      id: 'returned', title: 'you_were_here_before.txt — Notepad', icon: 'note', width: 430, height: 320,
      build(body) {
        const note = document.createElement('pre')
        note.className = 'notepad returned-note'
        note.textContent = [...(returned.facts.length ? returned.facts : ['You were here.']), '', 'your recommendations have been updated.', returned.saved ? '' : '(this visit was not saved)'].join('\n')
        body.append(note)
      },
    })
    dialog.innerHTML = `
      <div class="dialog-title">Session complete</div>
      <div class="dialog-content"><img class="entry-icon" src="/logo.png" alt=""><div>
        <h1 id="entry-title">Please close this tab.</h1>
        <p>There is nothing else in here. There is quite a lot out there.</p>
        <p class="privacy-note" data-memory-status>${returned.saved ? 'This run is remembered on this device only.' : ''}</p></div></div>
      <div class="dialog-actions returned-actions">
        <button type="button" class="classic-button" data-forget>Forget me</button>
        <button type="button" class="classic-button" data-behind>Behind the Eye</button>
        <button type="button" class="classic-button" data-again>Play again</button></div>`
    dialog.querySelector('[data-forget]')!.addEventListener('click', () => {
      resetMemory()
      ai.forgetHistory()
      dialog.querySelector('[data-memory-status]')!.textContent = 'Forgotten.'
    }, { signal })
    dialog.querySelector('[data-behind]')!.addEventListener('click', () => ai.openInspector(), { signal })
    dialog.querySelector('[data-again]')!.addEventListener('click', returned.onRestart, { signal })
  } else document.title = 'My Computer'
  dialog.showModal()

  return () => {
    clearInterval(timer)
    controller.abort()
    manager.dispose()
    recordVisiblePosts = undefined
  }
}
