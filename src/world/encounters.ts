// Executes the director's validated actions inside a 3D act.
import * as THREE from 'three'
import { posts } from '../assets'
import { artUrl } from '../art'
import { eyeTargets } from '../ai/contract'
import type { EncounterDecision } from '../ai/client'
import type { Game } from './engine'

interface Hooks {
  /** Moves the act's watching eye to one of four fixed places. */
  relocate?: (index: number) => void
  retreat?: (away: boolean) => void
  /** Lights that may dip. Never to darkness. */
  lights: THREE.Light[]
  hint: () => string
}

/** One forced beat: accept shows a fictional post and comes straight back. */
export async function offerFeed(game: Game, puzzle: number, line: string, postId?: string) {
  game.session.record({ type: 'encounter', puzzle, action: 'offered' })
  game.audio.play('whisper_1', { volume: .8 })
  const answer = await game.choose(line, ['One more post', 'No'])
  if (answer === 1) {
    game.session.record({ type: 'encounter', puzzle, action: 'reject' })
    void game.say('No.', 1.2)
    return false
  }
  game.session.record({ type: 'encounter', puzzle, action: 'accept' })
  const post = posts.find(entry => entry.id === postId) ?? posts[0]
  await game.openPanel((host, close) => {
    host.innerHTML = `<div class="feed-lure"><header>Instagram <small>fictional</small></header>
      <img class="pixel-art" src="${artUrl(post.id)}" alt="${post.image.label}">
      <p><strong></strong> <span></span></p><button type="button">Put it down</button></div>`
    host.querySelector('strong')!.textContent = post.author
    host.querySelector('span')!.textContent = post.image.caption
    host.querySelector('button')!.addEventListener('click', close)
    host.querySelector('button')!.focus()
  })
  void game.say('Nothing here moved while I was gone.')
  return true
}

export function encounters(game: Game, puzzle: 0 | 1 | 2, hooks: Hooks) {
  let next = game.time + 14
  let index = 0
  let active = false

  async function run(decision: EncounterDecision) {
    const { action, dialogue } = decision
    const pan = Math.random() * 1.6 - .8
    if (action.type !== 'hint' && action.type !== 'retreat' && action.type !== 'offer_feed') game.audio.play('whisper_1', { volume: .7, pan })
    switch (action.type) {
      case 'offer_feed':
        await offerFeed(game, puzzle, dialogue, action.assetId)
        break
      case 'relocate':
        hooks.relocate?.(eyeTargets.indexOf(action.target as typeof eyeTargets[number]))
        await game.say(dialogue, action.durationMs / 1000, 'eye')
        break
      case 'retreat':
        hooks.retreat?.(true)
        await game.wait(action.durationMs / 1000)
        hooks.retreat?.(false)
        break
      case 'hint':
        await game.say(hooks.hint(), 5, 'note')
        break
      case 'hallucination':
        if (action.assetId) void game.flash(artUrl(action.assetId, 'mouth'), .35, .25 + action.intensity * .4)
        await game.say(dialogue, action.durationMs / 1000, 'eye')
        break
      case 'flicker': {
        game.audio.play('light_flicker', { volume: .7 })
        const levels = hooks.lights.map(light => light.intensity)
        // Three slow dips, well below strobe rates.
        for (let i = 0; i < 3; i++) {
          hooks.lights.forEach((light, n) => { light.intensity = levels[n] * (1 - .7 * action.intensity) })
          await game.wait(.4)
          hooks.lights.forEach((light, n) => { light.intensity = levels[n] })
          await game.wait(.45)
        }
        await game.say(dialogue, undefined, 'eye')
        break
      }
      default:
        await game.say(dialogue, action.durationMs / 1000, 'eye')
    }
  }

  return game.every(() => {
    if (active || game.busy || index >= 2 || game.time < next || !game.canMove) return
    active = true
    const decision = game.ai.choose(puzzle, index++, game.idle > 22)
    game.ai.executed(decision)
    void run(decision).then(() => { active = false; next = game.time + 20 })
  })
}
