import { readFile, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session, utilityProcess, type IpcMainInvokeEvent, type MenuItemConstructorOptions, type UtilityProcess } from "electron";
import { channels, MENU_ITEMS, pdfOptions, readProjectId, readRequest, reportName, type CallAnswer, type FromHost, type ToHost } from "./contract.js";
import { allowedPermission, assetPath, contentType, entryUrl, isOwnPage, scheme, staysInside, webPreferences } from "./security.js";
import { searchPath } from "./shell-path.js";
import { suggestedPath } from "./save.js";
import { D, setDesktopLanguage } from "./texts.js";

/** The desktop shell: a window, the service host beside it, and the checks between them. */

// The program carries the UI inside its archive, where the integrity check covers it.
const uiDir = app.isPackaged ? join(app.getAppPath(), "ui") : resolve(__dirname, "../../../build/ui/browser");

type Unnumbered = ToHost extends infer M ? (M extends ToHost ? Omit<M, "id"> : never) : never;

class Host {
  private process: UtilityProcess | null = null;
  private next = 1;
  private readonly waiting = new Map<number, (answer: CallAnswer) => void>();

  constructor(private readonly env: Promise<NodeJS.ProcessEnv>) {}

  private async started(): Promise<UtilityProcess> {
    const env = await this.env;
    if (this.process) return this.process;
    const child = utilityProcess.fork(join(__dirname, "host.cjs"), [], { env: env as Record<string, string>, serviceName: "ainalyxr Dienst" });
    child.on("message", (message: FromHost) => {
      this.waiting.get(message.id)?.(message.answer);
      this.waiting.delete(message.id);
    });
    child.on("exit", () => {
      this.process = null;
      for (const answer of this.waiting.values()) answer({ ok: false, error: D().notRunning });
      this.waiting.clear();
    });
    this.process = child;
    return child;
  }

  async ask(message: Unnumbered): Promise<CallAnswer> {
    const child = await this.started();
    const id = this.next++;
    return new Promise((answer) => {
      this.waiting.set(id, answer);
      child.postMessage({ ...message, id });
    });
  }

  get alive(): boolean {
    return this.process !== null;
  }

  async end(): Promise<void> {
    const child = this.process;
    if (!child) return;
    await Promise.race([this.ask({ kind: "stop" }), new Promise((r) => setTimeout(r, 8000))]);
    child.kill();
  }
}

protocol.registerSchemesAsPrivileged([{ scheme, privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.setName("ainalyxr");
if (!app.commandLine.hasSwitch("user-data-dir")) app.setPath("userData", join(app.getPath("appData"), "ainalyxr"));

let window: BrowserWindow | null = null;
let ending = false;
let closingWindow = false;
const host = new Host(searchPath(process.env, process.platform).then((path) => ({ ...process.env, PATH: path })));

function protect(): void {
  const own = session.defaultSession;
  own.setPermissionCheckHandler((_contents, permission) => allowedPermission(permission));
  own.setPermissionRequestHandler((_contents, permission, callback) => callback(allowedPermission(permission)));
  own.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !staysInside(details.url) }));
  own.on("will-download", (event) => event.preventDefault());
  app.on("web-contents-created", (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: "deny" }));
    contents.on("will-navigate", (event) => event.preventDefault());
    contents.on("will-attach-webview", (event) => event.preventDefault());
  });
  protocol.handle(scheme, async (request) => {
    const path = assetPath(uiDir, request.url);
    const data = path === null ? null : await readFile(path).catch(() => null);
    if (path === null || data === null) return new Response(D().notFound, { status: 404 });
    return new Response(new Uint8Array(data), { headers: { "content-type": contentType(extname(path)), "x-content-type-options": "nosniff" } });
  });
}

const trusted = (event: IpcMainInvokeEvent) => isOwnPage(event.senderFrame) && event.sender === window?.webContents;

function listen(): void {
  ipcMain.handle(channels.call, async (event, value: unknown): Promise<CallAnswer> => {
    const request = trusted(event) ? readRequest(value) : null;
    if (!request) return { ok: false, error: D().refused };
    const answer = await host.ask({ kind: "call", request });
    // The menu follows the language in force, which the settings name whenever they are read or
    // changed; the page reads them each time it is loaded, also after opening a project bound to
    // another language (decision 47).
    if (answer.ok && new URL(request.path, "http://host").pathname === "/api/settings") {
      setDesktopLanguage((answer.data as { lang?: unknown } | null)?.lang);
      Menu.setApplicationMenu(menu());
    }
    return answer;
  });
  // The page cannot reload itself: every navigation of the window is refused ("will-navigate"),
  // and in the packaged app `location.reload()` after a language switch did nothing (seen 2026-12-05).
  // It asks here; the main process reloads the same page, which is no navigation to anywhere else.
  ipcMain.handle(channels.reload, (event): void => {
    if (trusted(event)) window?.webContents.reload();
  });
  ipcMain.handle(channels.pickDirectory, async (event): Promise<string | null> => {
    if (!trusted(event) || !window) return null;
    const { canceled, filePaths } = await dialog.showOpenDialog(window, { title: D().dialogs.open.title, buttonLabel: D().dialogs.open.button, properties: ["openDirectory"] });
    return canceled ? null : filePaths[0] ?? null;
  });
  // The package is written here, where the user chose; the window gives only which project.
  ipcMain.handle(channels.saveExport, async (event, value: unknown): Promise<CallAnswer> => {
    const id = trusted(event) ? readProjectId(value) : null;
    if (id === null || !window) return { ok: false, error: D().refused };
    const pack = await host.ask({ kind: "call", request: { method: "GET", path: `/api/export?id=${id}`, body: null } });
    if (!pack.ok) return pack;
    const { name, data, files, token } = pack.data as { token: string; name: string; data: string; files: number };
    try {
      const { canceled, filePath } = await dialog.showSaveDialog(window, {
        title: D().dialogs.exportProject.title, buttonLabel: D().dialogs.exportProject.button,
        defaultPath: suggestedPath(name, () => app.getPath("documents")),
        filters: [{ name: D().dialogs.exportProject.filter, extensions: ["zip"] }],
      });
      if (canceled || !filePath) return { ok: true, data: null };
      const valid = await host.ask({ kind: "call", request: { method: "POST", path: "/api/export/check", body: { id, token } } });
      if (!valid.ok) return valid;
      await writeFile(filePath, Buffer.from(data, "base64"));
      return { ok: true, data: { path: filePath, files } };
    } catch (error) {
      return { ok: false, error: D().notSaved(error instanceof Error ? error.message : String(error)) };
    }
  });
  // The window shows the report only for print media; what is printed is the window as it is.
  ipcMain.handle(channels.savePdf, async (event, check: unknown): Promise<CallAnswer> => {
    if (!trusted(event) || !window) return { ok: false, error: D().refused };
    const request = readRequest({ method: "POST", path: "/api/report/check", body: check });
    if (!request?.body) return { ok: false, error: D().refused };
    const current = await host.ask({ kind: "call", request });
    if (!current.ok) return current;
    const root = (current.data as { root: string }).root;
    let pdf: Buffer;
    try {
      pdf = await window.webContents.printToPDF(pdfOptions(D().pdf));
    } catch (error) {
      return { ok: false, error: D().noPdf(error instanceof Error ? error.message : String(error)) };
    }
    try {
      const name = reportName(root, new Date().toISOString().slice(0, 10), D().reportFile);
      const { canceled, filePath } = await dialog.showSaveDialog(window, {
        title: D().dialogs.report.title, buttonLabel: D().dialogs.report.button,
        defaultPath: suggestedPath(name, () => app.getPath("documents")),
        filters: [{ name: D().dialogs.report.filter, extensions: ["pdf"] }],
      });
      if (canceled || !filePath) return { ok: true, data: null };
      const valid = await host.ask({ kind: "call", request });
      if (!valid.ok) return valid;
      await writeFile(filePath, pdf);
      return { ok: true, data: { path: filePath } };
    } catch (error) {
      return { ok: false, error: D().notSaved(error instanceof Error ? error.message : String(error)) };
    }
  });
}

/** The windows of the page in the order of their stripes: left, right, below, with a line between. */
function windowItems(names: ReturnType<typeof D>["menu"]["windows"]): MenuItemConstructorOptions[] {
  const items: MenuItemConstructorOptions[] = [];
  let side = "";
  for (const item of MENU_ITEMS) {
    const [head, at, win] = item.split(":");
    if (head !== "win" || !win) continue;
    if (side !== "" && at !== side) items.push({ type: "separator" });
    side = at ?? "";
    items.push({ label: names[win as keyof typeof names], click: () => window?.webContents.send(channels.menu, item) });
  }
  return items;
}

/** No reload, no developer tools, no links to the outside; paste is for the path field. In the language now set. */
function menu(): Menu {
  const t = D().menu;
  const settings: MenuItemConstructorOptions = { label: t.settings, accelerator: "CmdOrCtrl+,", click: () => window?.webContents.send(channels.menu, "settings") };
  // The page's own dialog, not the system panel: that one cannot show the word mark (decision 76).
  const about: MenuItemConstructorOptions = { label: t.about, click: () => window?.webContents.send(channels.menu, "about") };
  return Menu.buildFromTemplate([
    // On macOS the settings stand in the app menu, where they are looked for; elsewhere in the file menu.
    ...(process.platform === "darwin" ? [{ label: app.name, submenu: [
      about, { type: "separator" as const }, settings, { type: "separator" as const },
      { role: "services" as const }, { type: "separator" as const }, { role: "hide" as const }, { role: "hideOthers" as const }, { role: "unhide" as const },
      { type: "separator" as const }, { role: "quit" as const },
    ] }] : []),
    { label: t.file, submenu: [{ label: t.recent, accelerator: "CmdOrCtrl+Shift+O", click: () => window?.webContents.send(channels.menu, "projects") }, ...(process.platform === "darwin" ? [] : [settings])] },
    { label: t.edit, submenu: [{ role: "cut", label: t.cut }, { role: "copy", label: t.copy }, { role: "paste", label: t.paste }, { role: "selectAll", label: t.selectAll }] },
    { label: t.view, submenu: [...windowItems(t.windows), { type: "separator" }, { role: "resetZoom", label: t.resetZoom }, { role: "zoomIn", label: t.zoomIn }, { role: "zoomOut", label: t.zoomOut }, { type: "separator" }, { role: "togglefullscreen", label: t.fullScreen }] },
    { label: t.window, submenu: [{ role: "minimize", label: t.minimize }, { role: "close", label: t.close }] },
    { label: t.help, role: "help", submenu: [{ label: t.handbook, click: () => window?.webContents.send(channels.menu, "handbook") }, ...(process.platform === "darwin" ? [] : [{ type: "separator" as const }, about])] },
  ]);
}

function open(): void {
  window = new BrowserWindow({ title: "ainalyxr", width: 1440, height: 900, minWidth: 800, minHeight: 500, show: false, webPreferences: webPreferences(join(__dirname, "preload.cjs")) });
  window.once("ready-to-show", () => window?.show());
  window.on("close", (event) => {
    if (closingWindow) return;
    event.preventDefault();
    app.quit();
  });
  window.on("closed", () => { window = null; });
  void window.loadURL(entryUrl);
}

/** Window gone, service gone: nothing keeps running, so a running call has to be asked about. */
async function end(): Promise<void> {
  if (host.alive) {
    const answer = await host.ask({ kind: "running" });
    const running = answer.ok ? Number(answer.data) : 0;
    if (running > 0 && window) {
      const { response } = await dialog.showMessageBox(window, {
        type: "warning", buttons: [D().quit.keep, D().quit.end], defaultId: 0, cancelId: 0,
        message: D().quit.running(running),
        detail: D().quit.detail,
      });
      if (response === 0) return;
    }
  }
  // The renderer can still veto closing to protect unsaved work. Keep the
  // service alive until the window actually closes, including on cancellation.
  const current = window;
  if (current) {
    const closed = await new Promise<boolean>(resolve => {
      const unloaded = () => resolve(true);
      const blocked = (e: Electron.Event) => {
        const t = D().quit;
        if (dialog.showMessageBoxSync(current, {
          type: "warning", buttons: [t.returnToDraft, t.discard], defaultId: 0, cancelId: 0, message: t.draft,
        }) === 1) e.preventDefault();
        else {
          current.removeListener("closed", unloaded);
          resolve(false);
        }
      };
      closingWindow = true;
      current.once("closed", unloaded);
      current.webContents.once("will-prevent-unload", blocked);
      current.close();
    });
    closingWindow = false;
    if (!closed) return;
  }
  await host.end();
  ending = true;
  app.quit();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let asking = false;
  app.on("second-instance", () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on("before-quit", (event) => {
    if (ending) return;
    event.preventDefault();
    if (asking) return;
    asking = true;
    void end().finally(() => { asking = false; });
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(() => {
    // A menu at once, German until the service has said otherwise: without one, Electron's
    // default menu with reload and developer tools would stand there in the meantime.
    Menu.setApplicationMenu(menu());
    protect();
    listen();
    open();
    // The language is ainalyxr's setting, which the service host reads; a missing or unknown answer leaves German.
    void host.ask({ kind: "call", request: { method: "GET", path: "/api/settings", body: null } }).then((answer) => {
      setDesktopLanguage(answer.ok ? (answer.data as { lang?: unknown } | null)?.lang : null);
      Menu.setApplicationMenu(menu());
    });
  });
}
