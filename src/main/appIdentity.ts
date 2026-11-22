import { app } from 'electron'
import { join } from 'node:path'

export const APP_NAME = 'Mission Control'
export const APP_ID = 'com.brawly0.missioncontrol'
// Build resources are excluded from app.asar by electron-builder. Ship the runtime
// icon as an extra resource, also accessible to the Windows notification registry.
export const APP_ICON = app.isPackaged
  ? join(process.resourcesPath, 'icon.png')
  : join(app.getAppPath(), 'build/icon.png')
