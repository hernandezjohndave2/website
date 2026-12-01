const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const pty = require('node-pty')

const ptys = new Map()
let win

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 820, backgroundColor: '#14121f', title: 'Alien Office',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false }
  })
  win.loadFile('renderer/index.html')
}

// Every agent is a real CLI running in its own pseudo-terminal.
ipcMain.handle('spawn', (_e, { id, cmd, cwd, cols, rows }) => {
  const win32 = process.platform === 'win32'
  const shell = win32 ? 'powershell.exe' : process.env.SHELL || '/bin/bash'
  const args = win32 ? ['-NoLogo', '-Command', cmd] : ['-lc', cmd]
  const p = pty.spawn(shell, args, {
    name: 'xterm-256color', cols: cols || 80, rows: rows || 24,
    cwd: cwd || process.env.HOME || process.cwd(), env: process.env
  })
  ptys.set(id, p)
  p.onData((d) => win.webContents.send('data', id, d))
  p.onExit(({ exitCode }) => { ptys.delete(id); win.webContents.send('exit', id, exitCode) })
  return true
})
ipcMain.on('write', (_e, id, d) => ptys.get(id)?.write(d))
ipcMain.on('resize', (_e, id, c, r) => { try { ptys.get(id)?.resize(c, r) } catch {} })
ipcMain.on('kill', (_e, id) => ptys.get(id)?.kill())

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { ptys.forEach((p) => p.kill()); app.quit() })
