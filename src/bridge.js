// ISOLATED world. Trusted clicks grant single saves or Bot API upload sessions.
// Secrets (Bot Token) remain in chrome.storage.local and the service worker,
// never entering the page's MAIN world.
(() => {
  const STORAGE_KEY = "channelConfig";
  const DEFAULT_API = "https://api.telegram.org";
  const CHUNK_SIZE = 1024 * 1024;

  const sanitizePublicConfig = raw => {
    const cfg = raw && typeof raw === "object" ? raw : {};
    const apiBase = String(cfg.botApiBase || "").trim();
    const target = cfg.webkTarget && typeof cfg.webkTarget === "object" &&
      Number.isSafeInteger(Number(cfg.webkTarget.peerId)) && Number(cfg.webkTarget.peerId) !== 0
      ? {
          peerId: Number(cfg.webkTarget.peerId),
          title: String(cfg.webkTarget.title || "").slice(0, 128),
          username: String(cfg.webkTarget.username || "").slice(0, 64),
        }
      : null;
    return {
      mode: cfg.mode === "bot" ? "bot" : "webk",
      botConfigured: Boolean(String(cfg.botToken || "").trim() && String(cfg.botChatId || "").trim()),
      botChatId: String(cfg.botChatId || "").trim(),
      botLabel: String(cfg.botLabel || cfg.botChatId || "").trim(),
      botCustomApi: Boolean(apiBase && !/^https:\/\/api\.telegram\.org\/?$/i.test(apiBase)),
      keepCaption: cfg.keepCaption !== false,
      language: (cfg.language === "tr" || cfg.language === "en") ? cfg.language : "auto",
      webkTarget: target,
    };
  };

  let configPort = null;
  const broadcastConfig = raw => {
    if (!configPort) return;
    try {
      configPort.postMessage({ type: "config", config: sanitizePublicConfig(raw) });
    } catch { /* Port closed. */ }
  };

  const loadConfig = async () => {
    try {
      const data = await chrome.storage.local.get(STORAGE_KEY);
      return data[STORAGE_KEY] || {};
    } catch {
      return {};
    }
  };

  const bytesToBase64 = bytes => {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  };

  let singleClick = null;
  let botClick = null;
  document.addEventListener("click", event => {
    singleClick = event.isTrusted && event.target.closest?.(
      "button[data-tgvdownload], #tel-task-list button[data-single-retry]"
    ) ? event : null;
    botClick = event.isTrusted && event.target.closest?.(
      "button[data-tgvsend], #tel-bulk button.batch-send, #tel-bulk button.batch-send-selected, #tel-task-list button[data-channel-retry]"
    ) ? event : null;
  }, true);

  document.addEventListener("tgvdownloader:single", event => {
    if (!singleClick?.eventPhase || event.ports?.length !== 1) return;
    singleClick = null;
    event.preventDefault();
    const port = event.ports[0];
    port.onmessage = async ({ data }) => {
      port.onmessage = null;
      let url;
      try {
        if (!(data?.file instanceof Blob) || !data.file.size) throw new Error("Invalid media");
        url = URL.createObjectURL(data.file);
        const result = await chrome.runtime.sendMessage({ type: "saveSingle", url, filename: data.filename });
        port.postMessage(result || { error: "Download unavailable" });
      } catch (error) {
        port.postMessage({ error: error.message });
      } finally {
        if (url) URL.revokeObjectURL(url);
        port.close();
      }
    };
  });

  document.addEventListener("tgvdownloader:botSession", event => {
    if (!botClick?.eventPhase || event.ports?.length !== 1) return;
    const batch = Boolean(botClick.target.closest?.("#tel-bulk button.batch-send, #tel-bulk button.batch-send-selected"));
    botClick = null;
    event.preventDefault();
    const port = event.ports[0];
    const active = new Map();
    let used = false;

    const cleanup = () => {
      for (const entry of active.values()) {
        entry.cancelled = true;
        try { entry.runtimePort?.disconnect(); } catch { /* Already disconnected. */ }
      }
      active.clear();
      port.onmessage = null;
      port.close();
    };

    port.onmessage = async ({ data }) => {
      if (!data || typeof data !== "object") return;
      if (data.type === "dispose") {
        cleanup();
        return;
      }
      if (data.type === "cancel") {
        const entry = active.get(data.id);
        if (entry) {
          entry.cancelled = true;
          try { entry.runtimePort?.disconnect(); } catch { /* Already disconnected. */ }
          active.delete(data.id);
        }
        return;
      }
      if (data.type !== "upload") return;
      const id = data.id;
      if (!batch && used) {
        port.postMessage({ type: "result", id, error: "Session already used" });
        return;
      }
      used = true;
      const entry = { cancelled: false, runtimePort: null };
      active.set(id, entry);
      try {
        const file = data.file;
        if (!(file instanceof Blob) || !file.size) throw new Error("Invalid media");
        const runtimePort = chrome.runtime.connect({ name: "botUpload" });
        entry.runtimePort = runtimePort;
        let settled = false;
        const finish = payload => {
          if (settled) return;
          settled = true;
          active.delete(id);
          try { runtimePort.disconnect(); } catch { /* Ignore. */ }
          port.postMessage({ type: "result", id, ...payload });
          if (!batch) cleanup();
        };
        runtimePort.onMessage.addListener(msg => {
          if (msg?.type === "progress") {
            port.postMessage({ type: "progress", id, loaded: msg.loaded, total: msg.total });
          } else if (msg?.type === "result") {
            finish(msg);
          }
        });
        runtimePort.onDisconnect.addListener(() => {
          const reason = chrome.runtime.lastError?.message;
          finish({ error: entry.cancelled ? "USER_CANCELED" : (reason || "Upload interrupted") });
        });

        runtimePort.postMessage({
          type: "start",
          filename: String(data.filename || "video.mp4"),
          mime: String(data.mime || file.type || "video/mp4"),
          kind: String(data.kind || "video"),
          caption: String(data.caption || ""),
          size: file.size,
        });

        for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
          if (entry.cancelled || settled) return;
          const slice = file.slice(offset, Math.min(file.size, offset + CHUNK_SIZE));
          const buffer = await slice.arrayBuffer();
          if (entry.cancelled || settled) return;
          runtimePort.postMessage({ type: "chunk", data: bytesToBase64(new Uint8Array(buffer)) });
          port.postMessage({
            type: "progress",
            id,
            loaded: Math.min(file.size, offset + buffer.byteLength),
            total: file.size,
            stage: "transfer",
          });
        }
        if (entry.cancelled || settled) return;
        runtimePort.postMessage({ type: "commit" });
      } catch (error) {
        active.delete(id);
        port.postMessage({ type: "result", id, error: error.message || String(error) });
        if (!batch) cleanup();
      }
    };
  });

  document.addEventListener("tgvdownloader:configChannel", event => {
    if (event.ports?.length !== 1) return;
    event.preventDefault();
    if (configPort) {
      try { configPort.close(); } catch { /* Ignore. */ }
    }
    configPort = event.ports[0];
    configPort.onmessage = async ({ data }) => {
      if (!data || data.type !== "update" || !data.patch || typeof data.patch !== "object") return;
      const patch = data.patch;
      const current = await loadConfig();
      const next = { ...current };
      if (patch.mode === "webk" || patch.mode === "bot") next.mode = patch.mode;
      if (typeof patch.keepCaption === "boolean") next.keepCaption = patch.keepCaption;
      if ("webkTarget" in patch) {
        const t = patch.webkTarget;
        next.webkTarget = t && typeof t === "object" && Number.isSafeInteger(Number(t.peerId)) && Number(t.peerId) !== 0
          ? {
              peerId: Number(t.peerId),
              title: String(t.title || "").slice(0, 128),
              username: String(t.username || "").slice(0, 64),
            }
          : null;
      }
      try {
        await chrome.storage.local.set({ [STORAGE_KEY]: next });
      } catch { /* Storage unavailable. */ }
      broadcastConfig(next);
    };
    loadConfig().then(broadcastConfig);
  });

  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      broadcastConfig(changes[STORAGE_KEY].newValue || {});
    }
  });

  document.dispatchEvent(new Event("tgvdownloader:bridgeReady"));

  const popup = chrome.runtime.getURL("popup.html");
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || sender.url !== popup ||
        !["status", "open"].includes(message?.type)) return;

    const host = document.querySelector("#tel-bulk[data-tgvdownloader]");
    if (!host || host.hidden) {
      respond({ state: host ? "idle" : "unavailable" });
      return;
    }
    const picker = host.querySelector("#tel-bulk-picker");
    const button = host.querySelector(".batch-open");
    if (message.type === "open" && picker.hidden && !Number(button.dataset.selected)) button.click();
    const badge = host.querySelector(".batch-badge");
    const progress = host.querySelector(".batch-progress:not([hidden]) progress");
    respond({
      state: progress ? "batch" : !picker.hidden ? "open" : Number(button.dataset.selected) ? "selected" : "ready",
      found: badge.hidden ? null : Number(badge.textContent),
      ready: Number(badge.dataset.ready || 0),
      done: progress?.value,
      total: progress?.max,
    });
  });
})();
