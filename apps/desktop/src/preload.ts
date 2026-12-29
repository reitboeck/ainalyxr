import { contextBridge, ipcRenderer } from "electron";
import { channels, type CallAnswer } from "./contract.js";

/** All the window gets. */
contextBridge.exposeInMainWorld("ainalyxr", Object.freeze({
  call: (method: string, path: string, body?: unknown) => ipcRenderer.invoke(channels.call, { method, path, body: body ?? null }) as Promise<CallAnswer>,
  pickDirectory: () => ipcRenderer.invoke(channels.pickDirectory) as Promise<string | null>,
  saveExport: (id: string) => ipcRenderer.invoke(channels.saveExport, id) as Promise<CallAnswer>,
  savePdf: (check: unknown) => ipcRenderer.invoke(channels.savePdf, check) as Promise<CallAnswer>,
  reload: () => ipcRenderer.invoke(channels.reload) as Promise<void>,
  onMenu: (listener: (item: string) => void) => { ipcRenderer.on(channels.menu, (_event, item: string) => listener(item)); },
}));
