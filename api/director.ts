import { createDirectorHandler, directorConfig } from '../server/director.js'

export default createDirectorHandler(directorConfig(process.env))
