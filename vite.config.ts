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
  return { plugins: [directorApi] }
})
