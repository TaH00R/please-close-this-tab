import { readdirSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { createDirectorHandler, directorConfig } from './server/director'

export default defineConfig(({ mode }) => {
  // These variables are read only by server middleware, never injected into Vite client code.
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const handler = createDirectorHandler(directorConfig(env))
  const directorApi: Plugin = {
    name: 'director-api',
    configureServer(server) {
      server.middlewares.use('/api/director', (req, res) => void handler(req, res))
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/director', (req, res) => void handler(req, res))
    },
  }
  // A checkout can contain just the public selection or the full licensed game files.
  const gameFiles = readdirSync('public/assets', { recursive: true, encoding: 'utf8' })
    .map(path => path.replaceAll('\\', '/'))
  return { plugins: [directorApi], define: { __GAME_FILES__: JSON.stringify(gameFiles) } }
})
