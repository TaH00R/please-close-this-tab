import { createDirectorHandler, directorConfig } from '../server/director'

export default createDirectorHandler(directorConfig(process.env))
