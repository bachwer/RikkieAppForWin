const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

// node-fetch lazy import (for Electron CommonJS)
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

let mainWindow = null;
let loginWindow = null;
let serverProcess = null;
let ACTIVE_PORT = null;

// ================= START SERVER =================
function startServer() {
  serverProcess = spawn("node", ["server.js"], {
    cwd: path.join(__dirname, "server"),
    shell: true
  });

  serverProcess.stdout.on("data", (data) => {
    const text = data.toString();
    console.log("[SERVER]", text);
    const match = text.match(/localhost:(\d+)/);
    if (match) {
      ACTIVE_PORT = match[1];
      console.log("ACTIVE_PORT =", ACTIVE_PORT);
    }
  });

  serverProcess.stderr.on("data", (err) => {
    console.error("[SERVER ERROR]", err.toString());
  });
}

// ================= MAIN WINDOW =================
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // React (Vite dev)
  mainWindow.loadURL("http://localhost:5177");
}

// ================= IPC =================
ipcMain.handle("open-face-login", () => {
  if (loginWindow) return;

  loginWindow = new BrowserWindow({
    width: 420,
    height: 440,
    parent: mainWindow,
    modal: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  loginWindow.loadURL("http://localhost:5177/face-login");

  loginWindow.on("closed", () => {
    loginWindow = null;
  });
});

ipcMain.handle("auth-success", async (_, payload) => {
  if (!ACTIVE_PORT) return;

  await fetch(`http://localhost:${ACTIVE_PORT}/api/student-auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (loginWindow) {
    loginWindow.close();
    loginWindow = null;
  }
});

ipcMain.handle("get-server-port", () => ACTIVE_PORT);

// ================= APP LIFECYCLE =================
app.whenReady().then(() => {
  startServer();
  createMainWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    if (serverProcess) serverProcess.kill();
    app.quit();
  }
});