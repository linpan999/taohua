self.SOLO = true; // 独立版
navigator.storage?.persist?.().catch(() => { });
if ("serviceWorker" in navigator && self.isSecureContext) navigator.serviceWorker.register("sw.js").catch(() => { });
