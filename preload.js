const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("authAPI", {
    openFaceLogin: () => ipcRenderer.invoke("open-face-login"),
    sendAuthPayload: (p) => ipcRenderer.invoke("auth-success", p),
    getServerPort: () => ipcRenderer.invoke("get-server-port"),
    checkPayload: async () => {
        const port = await ipcRenderer.invoke("get-server-port");
        return fetch(`http://localhost:${port}/api/payload-status`).then(r => r.json());
    },
    logout: () => ipcRenderer.invoke("logout"),
});