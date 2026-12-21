// Single saves and optional Bot API uploads.
// Chrome resolves bare filenames inside Downloads; Bot tokens never leave extension context.
const origins = new Set(["https://web.telegram.org", "https://webk.telegram.org", "https://webz.telegram.org"]);
const mediaName = /^[^<>:"/\\|?*\x00-\x1f\u202a-\u202e\u2066-\u2069]{1,255}\.(mp4|m4v|webm|mov|mkv|ogg|oga|opus|mp3|m4a|aac|wav|jpg|jpeg|png|webp|gif|heic|avif|tiff?|bmp|bin)$/i;
const STORAGE_KEY = "channelConfig";
const DEFAULT_BOT_API = "https://api.telegram.org";
const BOT_API_MAX_BYTES = 50 * 1024 * 1024;
const LOCAL_BOT_API_MAX_BYTES = 2000 * 1024 * 1024;

const normalizeApiBase = raw => {
  const text = String(raw || "").trim().replace(/\/+$/, "");
  if (!text) return DEFAULT_BOT_API;
  let parsed;
  try { parsed = new URL(text); } catch { return null; }
  if (parsed.origin === DEFAULT_BOT_API && parsed.pathname === "/") return DEFAULT_BOT_API;
  if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
    return parsed.origin;
  }
  return null;
};

const base64ToBytes = encoded => {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const scrubToken = (text, token) => {
  const msg = String(text || "Bot API error");
  return token ? msg.split(token).join("[bot-token]") : msg;
};

const botApiCall = async (apiBase, token, method, body, signal) => {
  const url = `${apiBase}/bot${encodeURIComponent(token)}/${method}`;
  const response = await fetch(url, { method: "POST", body, signal });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`HTTP ${response.status}`);
  }
  if (!response.ok || !payload?.ok) {
    const err = new Error(payload?.description || `HTTP ${response.status}`);
    err.status = response.status;
    err.retryAfter = Number(payload?.parameters?.retry_after || 0);
    throw err;
  }
  return payload.result;
};

const waitAbortable = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason || new DOMException("Cancelled", "AbortError"));
  const onAbort = () => {
    clearTimeout(timer);
    reject(signal.reason || new DOMException("Cancelled", "AbortError"));
  };
  const timer = setTimeout(() => {
    signal?.removeEventListener("abort", onAbort);
    resolve();
  }, ms);
  signal?.addEventListener("abort", onAbort, { once: true });
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;

  // Popup-only Bot API verification.
  if (message?.type === "testBotConfig" && sender.url === chrome.runtime.getURL("popup.html")) {
    const langRaw = message.lang || chrome.i18n?.getUILanguage?.() || navigator.language || "";
    const isTr = String(langRaw).toLowerCase().startsWith("tr");
    const token = String(message.botToken || "").trim();
    const chatId = String(message.botChatId || "").trim();
    const apiBase = normalizeApiBase(message.botApiBase);
    if (!token || !chatId) {
      reply({ error: isTr ? "Bot Token ve Kanal ID gerekli." : "Bot Token and Channel ID are required." });
      return;
    }
    if (!apiBase) {
      reply({ error: isTr
        ? "Geçersiz Bot API adresi. Varsayılan https://api.telegram.org veya localhost kullanın."
        : "Invalid Bot API URL. Use default https://api.telegram.org or localhost." });
      return;
    }
    (async () => {
      try {
        const me = await botApiCall(apiBase, token, "getMe");
        const chatForm = new FormData();
        chatForm.set("chat_id", chatId);
        const chat = await botApiCall(apiBase, token, "getChat", chatForm);
        const label = chat?.title || (chat?.username ? "@" + chat.username : chatId);
        reply({ ok: true, botUsername: me?.username || "", chatTitle: label, chatId: String(chat?.id || chatId) });
      } catch (error) {
        reply({ error: scrubToken(error.message, token) });
      }
    })();
    return true;
  }

  if (sender.frameId !== 0 || !sender.tab || !origins.has(sender.origin) || message?.type !== "saveSingle") return;
  const { url, filename } = message;
  const prefix = "blob:" + sender.origin + "/";
  if (typeof url !== "string" || !url.startsWith(prefix) || !/^[\da-f-]{36}$/i.test(url.slice(prefix.length)) ||
      typeof filename !== "string" || new TextEncoder().encode(filename).length > 255 || !mediaName.test(filename)) {
    reply({ error: "Invalid media file" });
    return;
  }
  chrome.downloads.download({ url, filename, conflictAction: "uniquify", saveAs: false })
    .then(async id => {
      // A small download can finish before the listener is attached.
      let settled = false;
      const finish = result => {
        if (settled) return;
        settled = true;
        chrome.downloads.onChanged.removeListener(changed);
        chrome.downloads.onErased.removeListener(erased);
        reply(result);
      };
      const update = (state, reason) => {
        if (state === "complete") finish({ ok: true });
        if (state === "interrupted") finish({ error: reason || "Interrupted" });
      };
      const changed = delta => {
        if (delta.id === id) update(delta.state?.current, delta.error?.current);
      };
      const erased = erasedId => {
        if (erasedId === id) finish({ error: "Download removed" });
      };
      chrome.downloads.onChanged.addListener(changed);
      chrome.downloads.onErased.addListener(erased);
      try {
        const [item] = await chrome.downloads.search({ id });
        if (item) update(item.state, item.error);
        else erased(id);
      } catch (error) {
        finish({ error: error.message });
      }
    }, error => reply({ error: error.message }));
  return true;
});

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== "botUpload") return;
  const sender = port.sender;
  if (!sender || sender.id !== chrome.runtime.id || sender.frameId !== 0 ||
      !sender.tab || !origins.has(sender.origin)) {
    port.disconnect();
    return;
  }

  const controller = new AbortController();
  const chunks = [];
  let meta = null;
  let received = 0;
  let maxBytes = LOCAL_BOT_API_MAX_BYTES;
  let configPromise = null;
  let closed = false;

  const respond = payload => {
    if (closed) return;
    try { port.postMessage(payload); } catch { /* Port closed. */ }
  };

  port.onDisconnect.addListener(() => {
    closed = true;
    controller.abort(new DOMException("Cancelled", "AbortError"));
    chunks.length = 0;
  });

  port.onMessage.addListener(async msg => {
    if (closed || !msg || typeof msg !== "object") return;
    if (msg.type === "start") {
      meta = {
        filename: String(msg.filename || "video.mp4"),
        mime: String(msg.mime || "video/mp4"),
        kind: ["video", "image", "audio"].includes(msg.kind) ? msg.kind : "video",
        caption: String(msg.caption || "").slice(0, 1024),
        size: Number(msg.size || 0),
      };
      if (!mediaName.test(meta.filename)) {
        meta.filename = meta.kind === "image" ? "photo.jpg" : meta.kind === "audio" ? "audio.ogg" : "video.mp4";
      }
      configPromise = chrome.storage.local.get(STORAGE_KEY).then(res => res[STORAGE_KEY] || {});
      const cfg = await configPromise;
      const apiBase = normalizeApiBase(cfg.botApiBase);
      if (!String(cfg.botToken || "").trim() || !String(cfg.botChatId || "").trim()) {
        respond({ type: "result", error: "BOT_NOT_CONFIGURED" });
        return;
      }
      if (!apiBase) {
        respond({ type: "result", error: "Invalid Bot API URL" });
        return;
      }
      maxBytes = apiBase === DEFAULT_BOT_API ? BOT_API_MAX_BYTES : LOCAL_BOT_API_MAX_BYTES;
      if (meta.size > maxBytes) {
        respond({ type: "result", error: "BOT_FILE_TOO_LARGE" });
        return;
      }
      return;
    }

    if (msg.type === "chunk" && meta) {
      if (typeof msg.data !== "string") return;
      try {
        const bytes = base64ToBytes(msg.data);
        received += bytes.byteLength;
        if (received > maxBytes) {
          chunks.length = 0;
          respond({ type: "result", error: "BOT_FILE_TOO_LARGE" });
          return;
        }
        chunks.push(bytes);
      } catch (error) {
        chunks.length = 0;
        respond({ type: "result", error: error.message || "Corrupt upload chunk" });
      }
      return;
    }

    if (msg.type === "commit" && meta) {
      let token = "";
      try {
        const cfg = (await configPromise) || {};
        token = String(cfg.botToken || "").trim();
        const chatId = String(cfg.botChatId || "").trim();
        const apiBase = normalizeApiBase(cfg.botApiBase);
        if (!token || !chatId) {
          respond({ type: "result", error: "BOT_NOT_CONFIGURED" });
          return;
        }
        if (!apiBase) {
          respond({ type: "result", error: "Invalid Bot API URL" });
          return;
        }
        maxBytes = apiBase === DEFAULT_BOT_API ? BOT_API_MAX_BYTES : LOCAL_BOT_API_MAX_BYTES;
        if (received > maxBytes) {
          chunks.length = 0;
          respond({ type: "result", error: "BOT_FILE_TOO_LARGE" });
          return;
        }
        if (!received) {
          respond({ type: "result", error: "Empty media file" });
          return;
        }
        const blob = new Blob(chunks, { type: meta.mime });
        chunks.length = 0;
        const spec = meta.kind === "image"
          ? { method: "sendPhoto", field: "photo" }
          : meta.kind === "audio"
            ? { method: "sendAudio", field: "audio" }
            : { method: "sendVideo", field: "video" };
        for (let attempt = 0; ; attempt++) {
          const form = new FormData();
          form.set("chat_id", chatId);
          form.set(spec.field, blob, meta.filename);
          if (spec.method === "sendVideo") form.set("supports_streaming", "true");
          if (meta.caption) form.set("caption", meta.caption);
          try {
            const sent = await botApiCall(apiBase, token, spec.method, form, controller.signal);
            respond({ type: "result", ok: true, messageId: sent?.message_id || null });
            return;
          } catch (error) {
            if (controller.signal.aborted || error.name === "AbortError") {
              respond({ type: "result", error: "USER_CANCELED" });
              return;
            }
            if (error.status === 429 && error.retryAfter > 0 && error.retryAfter <= 60 && attempt < 2) {
              await waitAbortable((error.retryAfter + 1) * 1000, controller.signal);
              continue;
            }
            throw error;
          }
        }
      } catch (error) {
        if (controller.signal.aborted || error.name === "AbortError") {
          respond({ type: "result", error: "USER_CANCELED" });
        } else {
          respond({ type: "result", error: scrubToken(error.message, token) });
        }
      } finally {
        chunks.length = 0;
      }
    }
  });
});
