import path from 'path'
import { BrowserWindow, dialog, shell, Menu, WebContents } from 'electron'
import { OverlayController, OVERLAY_WINDOW_OPTS } from 'electron-overlay-window'
import type { ServerEvents } from '../server'
import type { Logger } from '../RemoteLogger'
import type { GameWindow } from './GameWindow'
import { uIOhook, UiohookMouseEvent } from 'uiohook-napi'
import { optionsSouris, pointDansZone, Zone } from './sourisOverlay'

export class OverlayWindow {
  public isInteractable = false
  public wasUsedRecently = true
  private window?: BrowserWindow
  private overlayKey: string = 'Shift + Space'
  private isOverlayKeyUsed = false
  private survolWidgetEpingle = false
  private zoneEpinglee: Zone | null = null

  constructor (
    private server: ServerEvents,
    private logger: Logger,
    private poeWindow: GameWindow,
  ) {
    this.server.onEventAnyClient('OVERLAY->MAIN::focus-game', this.assertGameActive)
    this.server.onEventAnyClient('OVERLAY->MAIN::zone-widget-epingle', ({ zone }) => { this.suivreZone(zone) })
    this.server.onEventAnyClient('OVERLAY->MAIN::activer-overlay', this.assertOverlayActive)
    this.poeWindow.on('active-change', this.handlePoeWindowActiveChange)
    this.poeWindow.onAttach(this.handleOverlayAttached)

    this.server.onEventAnyClient('CLIENT->MAIN::used-recently', (e) => {
      this.wasUsedRecently = e.isOverlay
    })

    if (process.argv.includes('--no-overlay')) return

    this.window = new BrowserWindow({
      icon: path.join(__dirname, process.env.STATIC!, 'icon.png'),
      ...OVERLAY_WINDOW_OPTS,
      width: 800,
      height: 600,
      webPreferences: {
        allowRunningInsecureContent: false,
        webviewTag: true,
        spellcheck: false
      }
    })

    this.window.setMenu(Menu.buildFromTemplate([
      { role: 'editMenu' },
      { role: 'reload' },
      { role: 'toggleDevTools' }
    ]))

    this.window.webContents.on('before-input-event', this.handleExtraCommands)
    this.window.webContents.on('did-attach-webview', (_, webviewWebContents) => {
      webviewWebContents.on('before-input-event', this.handleExtraCommands)
    })

    this.window.webContents.setWindowOpenHandler((details) => {
      shell.openExternal(details.url)
      return { action: 'deny' }
    })
  }

  loadAppPage (port: number) {
    const url = process.env.VITE_DEV_SERVER_URL ||
      `http://localhost:${port}/index.html`

    if (!this.window) {
      shell.openExternal(url)
      return
    }

    if (process.env.VITE_DEV_SERVER_URL) {
      this.window.loadURL(url)
      this.window.webContents.openDevTools({ mode: 'detach', activate: false })
    } else {
      this.window.loadURL(url)
    }
  }

  assertOverlayActive = () => {
    if (!this.isInteractable) {
      this.isInteractable = true
      OverlayController.activateOverlay()
      this.poeWindow.isActive = false
    }
  }

  assertGameActive = () => {
    if (this.isInteractable) {
      this.isInteractable = false
      OverlayController.focusTarget()
      this.poeWindow.isActive = true
    }
  }

  // La lib remet `setIgnoreMouseEvents(true)` sans `forward` (attach, focus, focusTarget) :
  // on réapplique notre choix juste après elle.
  private appliquerSouris = () => {
    if (!this.window) return
    const { ignorer, transmettre } = optionsSouris({
      jeuActif: this.poeWindow.isActive,
      overlayInteractif: this.isInteractable,
      survolWidgetEpingle: this.survolWidgetEpingle
    })
    this.logger.write(`debug [Souris] jeuActif=${this.poeWindow.isActive} interactif=${this.isInteractable} survol=${this.survolWidgetEpingle} ignorer=${ignorer}`)
    this.window.setIgnoreMouseEvents(ignorer, transmettre ? { forward: true } : undefined)
  }

  // Sous macOS, l'overlay qui ignore la souris ne reçoit aucun mouvement au-dessus du jeu
  // (forward sans effet) : on suit le curseur au niveau du système, comme WidgetAreaTracker.
  private suivreZone (zone: Zone | null) {
    this.logger.write(`debug [Souris] zone=${JSON.stringify(zone)}`)
    if (zone && !this.zoneEpinglee) {
      uIOhook.addListener('mousemove', this.surMouvement)
      uIOhook.addListener('mousedown', this.surClic)
    } else if (!zone && this.zoneEpinglee) {
      uIOhook.removeListener('mousemove', this.surMouvement)
      uIOhook.removeListener('mousedown', this.surClic)
    }
    this.zoneEpinglee = zone
    if (!zone) this.changerSurvol(false)
  }

  private readonly surMouvement = (e: UiohookMouseEvent) => {
    this.changerSurvol(pointDansZone(e, this.zoneEpinglee))
  }

  // Le premier clic sur une fenêtre inactive n'atteint pas la page sous macOS :
  // on active l'overlay dès le clic système, pour que la saisie suive.
  private readonly surClic = (e: UiohookMouseEvent) => {
    this.logger.write(`debug [Souris] clic x=${e.x} y=${e.y} zone=${JSON.stringify(this.zoneEpinglee)}`)
    if (this.poeWindow.isActive && pointDansZone(e, this.zoneEpinglee)) this.assertOverlayActive()
  }

  private changerSurvol (dessus: boolean) {
    if (dessus === this.survolWidgetEpingle) return
    this.survolWidgetEpingle = dessus
    this.appliquerSouris()
  }

  toggleActiveState = () => {
    this.isOverlayKeyUsed = true
    if (this.isInteractable) {
      this.assertGameActive()
    } else {
      this.assertOverlayActive()
    }
  }

  updateOpts (overlayKey: string, windowTitle: string) {
    this.overlayKey = overlayKey
    this.poeWindow.attach(this.window, windowTitle)
  }

  private handleExtraCommands = (event: Electron.Event, input: Electron.Input) => {
    if (input.type !== 'keyDown') return

    let { code, control: ctrlKey, shift: shiftKey, alt: altKey } = input

    if (code.startsWith('Key')) {
      code = code.slice('Key'.length)
    } else if (code.startsWith('Digit')) {
      code = code.slice('Digit'.length)
    }

    if (shiftKey && altKey) code = `Shift + Alt + ${code}`
    else if (ctrlKey && shiftKey) code = `Ctrl + Shift + ${code}`
    else if (ctrlKey && altKey) code = `Ctrl + Alt + ${code}`
    else if (altKey) code = `Alt + ${code}`
    else if (ctrlKey) code = `Ctrl + ${code}`
    else if (shiftKey) code = `Shift + ${code}`

    switch (code) {
      case 'Escape':
      case 'Ctrl + W': {
        event.preventDefault()
        process.nextTick(this.assertGameActive)
        break
      }
      case this.overlayKey: {
        event.preventDefault()
        process.nextTick(this.toggleActiveState)
        break
      }
    }
  }

  private handleOverlayAttached = (hasAccess?: boolean) => {
    if (hasAccess === false) {
      this.logger.write('error [Overlay] PoE is running with administrator rights')

      dialog.showErrorBox(
        'PoE window - No access',
        // ----------------------
        'Path of Exile is running with administrator rights.\n' +
        '\n' +
        'You need to restart Awakened PoE Trade with administrator rights.'
      )
    } else {
      process.nextTick(this.appliquerSouris)
      this.server.sendEventTo('broadcast', {
        name: 'MAIN->OVERLAY::overlay-attached',
        payload: undefined
      })
    }
  }

  private handlePoeWindowActiveChange = (isActive: boolean) => {
    if (isActive && this.isInteractable) {
      this.isInteractable = false
    }
    // Le widget a pu disparaître sans mouseleave (overlay masqué) : on repart de zéro.
    this.survolWidgetEpingle = false
    process.nextTick(this.appliquerSouris)
    this.server.sendEventTo('broadcast', {
      name: 'MAIN->OVERLAY::focus-change',
      payload: {
        game: isActive,
        overlay: this.isInteractable,
        usingHotkey: this.isOverlayKeyUsed
      }
    })
    this.isOverlayKeyUsed = false
  }
}
