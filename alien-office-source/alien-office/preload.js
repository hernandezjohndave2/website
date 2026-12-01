const { contextBridge, ipcRenderer: ipc } = require('electron')
contextBridge.exposeInMainWorld('hive', {
  spawn: (o) => ipc.invoke('spawn', o),
  write: (id, d) => ipc.send('write', id, d),
  resize: (id, c, r) => ipc.send('resize', id, c, r),
  kill: (id) => ipc.send('kill', id),
  onData: (f) => ipc.on('data', (_e, id, d) => f(id, d)),
  onExit: (f) => ipc.on('exit', (_e, id, c) => f(id, c))
})
