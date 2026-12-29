import {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  dialog,
  protocol,
  session,
  ipcMain,
  safeStorage,
} from "electron";
import { join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { Store } from "./store.mjs";

const local = "sitimbang://app";
const dev = !app.isPackaged && process.env.DESKTOP_TEST_SERVER;
if (dev) {
  if (
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(dev) ||
    !process.env.DESKTOP_TEST_HOME
  )
    throw Error("Server pengujian tidak valid");
  app.setPath("userData", process.env.DESKTOP_TEST_HOME);
}
const server = dev || "https://www.tpaputricempo.site";
protocol.registerSchemesAsPrivileged([
  {
    scheme: "sitimbang",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);
let win,
  tray,
  store,
  backupError = "",
  quitting = false;
const asset = (name) => join(__dirname, name);
const secure = {
  seal(value) {
    if (dev) return value;
    if (
      !safeStorage.isEncryptionAvailable() ||
      (process.platform === "linux" &&
        safeStorage.getSelectedStorageBackend() === "basic_text")
    )
      throw Error("Penyimpanan kunci sistem belum tersedia.");
    return safeStorage.encryptString(value).toString("base64");
  },
  open(value) {
    return dev
      ? value
      : safeStorage.decryptString(Buffer.from(value, "base64"));
  },
};
const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  png: "image/png",
  woff: "font/woff",
  woff2: "font/woff2",
};
function error(e) {
  const issue = e.issues?.[0];
  const status = issue ? 400 : typeof e.status === "number" ? e.status : 500;
  if (status === 500) console.error(e.name, e.cause?.message ?? e.message);
  return Response.json(
    {
      error: {
        code: e.code ?? "LOKAL",
        message:
          issue?.message ??
          (status === 500
            ? "Operasi gagal. Periksa ruang disk dan penyimpanan lokal."
            : e.message),
        details: e.details,
      },
    },
    { status },
  );
}
async function handle(req) {
  const url = new URL(req.url);
  if (url.host !== "app") return new Response(null, { status: 403 });
  const path = url.pathname;
  if (path.startsWith("/api/")) {
    try {
      if (req.headers.get("origin") && req.headers.get("origin") !== local)
        return new Response(null, { status: 403 });
      const data = req.body ? await req.json() : undefined;
      const result = await store.api(
        path,
        req.method,
        data,
        Object.fromEntries(url.searchParams),
      );
      if (Buffer.isBuffer(result) || result instanceof Uint8Array) {
        const save = await dialog.showSaveDialog(win, {
          defaultPath: "SiTimbang-" + path.split("/")[2] + ".xlsx",
          filters: [{ name: "Excel", extensions: ["xlsx"] }],
        });
        if (!save.canceled) writeFileSync(save.filePath, result);
        return new Response(null, { status: 204 });
      }
      if (req.method !== "GET") void store.sync();
      return Response.json(result);
    } catch (e) {
      return error(e);
    }
  }
  const file = path.replace(/^\/(aset\/)?/, "");
  const ext = file.split(".").pop();
  if (
    /^[\w.-]+$/.test(file) &&
    Object.hasOwn(mime, ext) &&
    file !== "index.html"
  ) {
    try {
      return new Response(readFileSync(asset(file)), {
        headers: { "content-type": mime[ext] },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  }
  return new Response(readFileSync(asset("index.html")), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    },
  });
}
async function backupNow() {
  const folder = store.get("folder");
  if (!folder) return;
  try {
    await store.exclusive(() => store.backup(folder));
    backupError = "";
  } catch {
    backupError = "Backup gagal. Periksa media dan ruang kosong.";
  }
}
async function command(event, name, value) {
  if (
    event.senderFrame !== win.webContents.mainFrame ||
    !event.senderFrame.url.startsWith(local + "/")
  )
    throw Error("Akses ditolak");
  store.check();
  switch (name) {
    case "status":
      return {
        ...store.status(),
        folder: store.get("folder"),
        backupError,
        start: app.getLoginItemSettings().openAtLogin,
        version: app.getVersion(),
      };
    case "backup": {
      if (value || !store.get("folder")) {
        const dir = await dialog.showOpenDialog(win, {
          properties: ["openDirectory", "createDirectory"],
        });
        if (dir.canceled) return;
        store.set("folder", dir.filePaths[0]);
      }
      return backupNow();
    }
    case "startup":
      if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!value });
      return;
    case "sync":
      return store.sync();
    case "resolve":
      await store.exclusive(() => store.resolve(value.id, value.keep));
      return store.sync();
    case "draft":
      return store.get("draft");
    case "saveDraft":
      return store.exclusive(() => store.set("draft", value));
  }
  throw Error("Aksi tidak tersedia");
}
function serial(s) {
  s.setPermissionCheckHandler(
    (wc, p, origin) =>
      wc === win.webContents && p === "serial" && origin === local,
  );
  s.setPermissionRequestHandler((wc, p, cb) =>
    cb(wc === win.webContents && p === "serial" && store.active),
  );
  const key = (p) =>
    [p.portName, p.vendorId, p.productId, p.serialNumber].join("|");
  s.setDevicePermissionHandler(
    (d) =>
      d.deviceType === "serial" &&
      d.origin === local &&
      store.active &&
      key(d.device) === store.get("serial"),
  );
  s.on("select-serial-port", async (event, ports, wc, callback) => {
    event.preventDefault();
    if (!ports.length || wc !== win.webContents || !store.active)
      return callback("");
    const { response } = await dialog.showMessageBox(win, {
      message: "Pilih port timbangan",
      buttons: ["Batal", ...ports.map((p) => p.displayName || p.portName)],
      cancelId: 0,
    });
    const p = ports[response - 1];
    if (p) store.set("serial", key(p));
    callback(p?.portId ?? "");
  });
}
async function start() {
  store = new Store(
    join(app.getPath("userData"), "loket.sqlite"),
    server,
    secure,
  );
  protocol.handle("sitimbang", handle);
  ipcMain.handle("loket", command);
  const icon = nativeImage.createFromPath(asset("logo-dlh.png"));
  win = new BrowserWindow({
    title: "SiTimbang • Putri Cempo",
    width: 1380,
    height: 900,
    minWidth: 900,
    minHeight: 650,
    icon,
    backgroundColor: "#f8fafc",
    webPreferences: {
      preload: asset("preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(local + "/")) e.preventDefault();
  });
  serial(session.defaultSession);
  const show = () => {
    win.show();
    win.focus();
  };
  app.on("second-instance", show);
  app.on("activate", show);
  win.webContents.on("before-input-event", (e, input) => {
    if (
      input.type === "keyDown" &&
      input.key === "F11" &&
      !input.isAutoRepeat
    ) {
      e.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });
  Menu.setApplicationMenu(null);
  tray = new Tray(icon.resize({ width: 18, height: 18 }));
  tray.setToolTip("SiTimbang Putri Cempo");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Buka SiTimbang", click: show },
      { label: "Keluar", click: () => app.quit() },
    ]),
  );
  tray.on("click", show);
  win.on("close", (e) => {
    if (!quitting && !dev) {
      e.preventDefault();
      win.hide();
    }
  });
  app.on("before-quit", () => {
    quitting = true;
  });
  setInterval(() => void store.sync(), 20000);
  setInterval(() => void backupNow(), 1800000);
  await win.loadURL(local + "/login");
  if (app.isPackaged && process.platform === "win32" && UPDATE_FEED) {
    const { autoUpdater } = await import("electron-updater");
    autoUpdater.on("error", (e) => console.warn(e.message));
    autoUpdater.setFeedURL({ provider: "generic", url: UPDATE_FEED });
    void autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  }
}
if (!app.requestSingleInstanceLock()) app.quit();
else
  app
    .whenReady()
    .then(start)
    .catch((e) => {
      dialog.showErrorBox("SiTimbang gagal dibuka", e.message);
      app.quit();
    });
