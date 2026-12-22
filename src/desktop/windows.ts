import { iconMarkup } from '../art'
import type { Session } from '../state'

export interface AppDefinition {
  id: string
  title: string
  icon: string
  width: number
  height: number
  build: (body: HTMLElement) => void | (() => void)
}

interface DesktopWindow {
  element: HTMLElement
  task: HTMLButtonElement
  onHide?: () => void
  minimized: boolean
}

export class WindowManager {
  private readonly windows = new Map<string, DesktopWindow>()
  private z = 10
  private active: string | null = null

  constructor(
    private readonly area: HTMLElement,
    private readonly tasks: HTMLElement,
    private readonly session: Session,
    signal: AbortSignal,
  ) {
    window.addEventListener('resize', () => {
      for (const { element } of this.windows.values()) this.clamp(element)
    }, { signal })
  }

  open(app: AppDefinition) {
    const existing = this.windows.get(app.id)
    if (existing) {
      this.restore(app.id)
      return
    }
    const element = document.createElement('section')
    element.className = 'window'
    element.setAttribute('aria-label', app.title)
    element.dataset.window = app.id
    element.style.width = `${app.width}px`
    element.style.height = `${app.height}px`
    const offset = this.windows.size % 5 * 23
    element.style.left = `${Math.max(8, (this.area.clientWidth - app.width) * 0.63 + offset)}px`
    element.style.top = `${Math.max(8, (this.area.clientHeight - app.height) * 0.32 + offset)}px`
    element.innerHTML = `
      <header class="titlebar">
        <span class="title-icon" aria-hidden="true">${iconMarkup(app.icon)}</span>
        <span class="window-title">${app.title}</span>
        <button class="window-control minimize" type="button" aria-label="Minimize ${app.title}">_</button>
        <button class="window-control close" type="button" aria-label="Close ${app.title}">×</button>
      </header>
      <div class="window-body"></div>`
    const task = document.createElement('button')
    task.type = 'button'
    task.className = 'task-button'
    task.innerHTML = `<span aria-hidden="true">${iconMarkup(app.icon)}</span> ${app.title}`
    this.area.append(element)
    this.tasks.append(task)
    const entry: DesktopWindow = { element, task, minimized: false }
    this.windows.set(app.id, entry)
    this.clamp(element)
    this.focus(app.id)
    this.session.record({ type: 'window', id: app.id, action: 'open' })
    const cleanup = app.build(element.querySelector('.window-body')!)
    if (cleanup) entry.onHide = cleanup
    element.addEventListener('pointerdown', () => this.focus(app.id))
    element.addEventListener('focusin', () => this.focus(app.id))
    element.querySelector('.minimize')!.addEventListener('click', () => this.minimize(app.id))
    element.querySelector('.close')!.addEventListener('click', () => this.close(app.id))
    task.addEventListener('click', () => {
      if (!entry.minimized && this.active === app.id) this.minimize(app.id)
      else this.restore(app.id)
    })

    const titlebar = element.querySelector<HTMLElement>('.titlebar')!
    let drag: { id: number; x: number; y: number; left: number; top: number } | null = null
    titlebar.addEventListener('pointerdown', event => {
      if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: element.offsetLeft, top: element.offsetTop }
      titlebar.setPointerCapture(event.pointerId)
    })
    titlebar.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return
      element.style.left = `${drag.left + event.clientX - drag.x}px`
      element.style.top = `${drag.top + event.clientY - drag.y}px`
      this.clamp(element)
    })
    const endDrag = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      if (drag.left !== element.offsetLeft || drag.top !== element.offsetTop) {
        this.session.record({ type: 'window', id: app.id, action: 'move' })
      }
      drag = null
    }
    titlebar.addEventListener('pointerup', endDrag)
    titlebar.addEventListener('lostpointercapture', endDrag)
  }

  private clamp(element: HTMLElement) {
    const maxX = Math.max(0, this.area.clientWidth - element.offsetWidth)
    const maxY = Math.max(0, this.area.clientHeight - element.offsetHeight)
    element.style.left = `${Math.min(maxX, Math.max(0, parseFloat(element.style.left)))}px`
    element.style.top = `${Math.min(maxY, Math.max(0, parseFloat(element.style.top)))}px`
  }

  private focus(id: string) {
    if (this.active === id) return
    this.active = id
    for (const [key, entry] of this.windows) {
      entry.element.classList.toggle('inactive', key !== id)
      entry.task.classList.toggle('active', key === id)
      if (key === id) entry.element.style.zIndex = String(++this.z)
    }
  }

  private restore(id: string) {
    const entry = this.windows.get(id)!
    if (entry.minimized) {
      entry.minimized = false
      entry.element.hidden = false
      this.clamp(entry.element)
      this.session.record({ type: 'window', id, action: 'restore' })
    }
    this.focus(id)
  }

  private minimize(id: string) {
    const entry = this.windows.get(id)!
    entry.onHide?.()
    entry.minimized = true
    entry.element.hidden = true
    this.session.record({ type: 'window', id, action: 'minimize' })
    this.focusNext(id)
  }

  private close(id: string) {
    const entry = this.windows.get(id)!
    entry.onHide?.()
    entry.element.remove()
    entry.task.remove()
    this.windows.delete(id)
    this.session.record({ type: 'window', id, action: 'close' })
    this.focusNext(id)
  }

  private focusNext(id: string) {
    if (this.active !== id) return
    this.active = null
    const next = [...this.windows.entries()]
      .filter(([, entry]) => !entry.minimized)
      .sort(([, a], [, b]) => Number(b.element.style.zIndex) - Number(a.element.style.zIndex))[0]
    if (next) this.focus(next[0])
    else for (const entry of this.windows.values()) entry.task.classList.remove('active')
  }

  dispose() {
    for (const entry of this.windows.values()) entry.onHide?.()
    this.windows.clear()
  }
}
