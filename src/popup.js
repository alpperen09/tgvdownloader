(() => {
  const STORAGE_KEY = "channelConfig";
  const DEFAULT_API = "https://api.telegram.org";
  const el = id => document.getElementById(id);
  el("version").textContent = "v" + chrome.runtime.getManifest().version;

  function show(data) {
    const connected = data && data.state !== "unavailable";
    const status = el("status");
    status.classList.toggle("live", !!connected);
    status.textContent = connected ? "Telegram Web’e bağlı" : "Bağlantı bekleniyor";
    el("launch").hidden = !!connected;
    el("open").hidden = data?.state !== "ready";
    let title, help;
    if (!connected) {
      title = "Telegram Web’i açın";
      help = "Telegram zaten açıksa kurulumdan sonra sekmeyi yenileyin. Eski Toplu Video betiği açıksa kapatın.";
    } else if (data.state === "idle") {
      title = "Bir kanal seçin";
      help = "Kanal adına tıklayıp Medya sekmesini açın. Videolar otomatik olarak listelenir.";
    } else if (data.state === "batch") {
      title = data.done === data.total ? "İşlem tamamlandı" : "İşlem sürüyor";
      help = `${data.done} / ${data.total} dosya işlendi. Ayrıntıları Telegram’daki panelde görebilirsiniz.`;
    } else if (data.state === "selected") {
      title = `${data.found} video seçildi`;
      help = "İndirmek veya kanala göndermek için Telegram sayfasındaki düğmeleri kullanın.";
    } else {
      title = data.found === null ? "Toplu video" : `${data.found} video bulundu`;
      help = data.found === null
        ? "Sohbetteki videoları seçin veya kanalın Medya sekmesini açın."
        : `${data.ready} video seçime hazır. Daha eski videoları bulmak için galeriyi kaydırın.`;
      if (data.state === "open") help += " Seçim paneli açık.";
    }
    el("heading").textContent = title;
    el("help").textContent = help;
  }

  let config = { mode: "webk", keepCaption: true, botToken: "", botChatId: "", botLabel: "", botApiBase: "", webkTarget: null };

  const setFeedback = (text, kind = "") => {
    const node = el("bot-feedback");
    node.textContent = text;
    node.className = kind;
    node.hidden = !text;
  };

  const renderConfig = () => {
    const mode = config.mode === "bot" ? "bot" : "webk";
    el("send-mode").value = mode;
    el("bot-fields").hidden = mode !== "bot";
    el("webk-note").hidden = mode !== "webk";
    el("keep-caption").checked = config.keepCaption !== false;
    el("bot-token").value = config.botToken || "";
    el("bot-chat").value = config.botChatId || "";
    el("bot-api").value = config.botApiBase || "";

    if (mode === "webk") {
      const target = config.webkTarget;
      const label = target?.title || (target?.username ? "@" + target.username : target?.peerId ? String(target.peerId) : "");
      el("webk-note").textContent = label
        ? `Kayıtlı hedef kanal: ${label}. Telegram sayfasındaki Toplu video panelinden değiştirebilirsiniz.`
        : "Hedef kanalı Telegram Web K sayfasındaki Toplu video panelinden seçin. Bot gerekmez; hesabınızın dosya limiti (2 GB / 4 GB) geçerlidir.";
      el("channel-summary").textContent = label || "Web K";
    } else {
      const configured = Boolean(config.botToken && config.botChatId);
      el("channel-summary").textContent = configured ? `Bot · ${config.botLabel || config.botChatId}` : "Bot (ayarlanmadı)";
    }
  };

  const saveConfig = async patch => {
    config = { ...config, ...patch };
    await chrome.storage.local.set({ [STORAGE_KEY]: config });
    renderConfig();
  };

  const loadConfig = async () => {
    try {
      const data = await chrome.storage.local.get(STORAGE_KEY);
      config = { mode: "webk", keepCaption: true, ...(data[STORAGE_KEY] || {}) };
    } catch { /* Keep defaults. */ }
    renderConfig();
  };

  el("send-mode").onchange = () => {
    setFeedback("");
    saveConfig({ mode: el("send-mode").value === "bot" ? "bot" : "webk" });
  };

  el("keep-caption").onchange = () => {
    saveConfig({ keepCaption: el("keep-caption").checked });
  };

  el("bot-clear").onclick = async () => {
    setFeedback("");
    await saveConfig({ botToken: "", botChatId: "", botLabel: "", botApiBase: "" });
    setFeedback("Bot ayarları temizlendi.", "ok");
  };

  el("bot-save").onclick = async () => {
    const botToken = el("bot-token").value.trim();
    const botChatId = el("bot-chat").value.trim();
    const botApiBase = el("bot-api").value.trim().replace(/\/+$/, "");
    if (!botToken || !botChatId) {
      setFeedback("Bot Token ve Kanal ID girin.", "err");
      return;
    }
    if (botApiBase && botApiBase !== DEFAULT_API) {
      let origin;
      try {
        const parsed = new URL(botApiBase);
        if (parsed.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(parsed.hostname)) {
          throw new Error();
        }
        origin = parsed.origin + "/*";
      } catch {
        setFeedback("Özel Bot API adresi yalnızca http://localhost veya http://127.0.0.1 olabilir.", "err");
        return;
      }
      const granted = await chrome.permissions.request({ origins: [origin] }).catch(() => false);
      if (!granted) {
        setFeedback("Yerel Bot API adresi için erişim izni verilmedi.", "err");
        return;
      }
    }
    const saveBtn = el("bot-save");
    saveBtn.disabled = true;
    setFeedback("Bağlantı test ediliyor…");
    try {
      const res = await chrome.runtime.sendMessage({
        type: "testBotConfig",
        botToken,
        botChatId,
        botApiBase,
      });
      if (!res?.ok) {
        setFeedback(res?.error || "Bağlantı doğrulanamadı.", "err");
        return;
      }
      await saveConfig({
        mode: "bot",
        botToken,
        botChatId: res.chatId || botChatId,
        botLabel: res.chatTitle || botChatId,
        botApiBase,
      });
      const botName = res.botUsername ? `@${res.botUsername} → ` : "";
      setFeedback(`Kaydedildi: ${botName}${res.chatTitle || botChatId}`, "ok");
    } catch (error) {
      setFeedback(error.message || "Bağlantı hatası.", "err");
    } finally {
      saveBtn.disabled = false;
    }
  };

  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      config = { mode: "webk", keepCaption: true, ...(changes[STORAGE_KEY].newValue || {}) };
      renderConfig();
    }
  });

  async function init() {
    await loadConfig();
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const request = type => chrome.tabs.sendMessage(tab.id, { type }, { frameId: 0 });
      show(await request("status"));
      el("open").onclick = async () => {
        try {
          const data = await request("open");
          if (data?.state === "open" || data?.state === "batch") window.close();
          else show(data);
        } catch {
          el("error").hidden = false;
        }
      };
    } catch {
      show(null);
    }
  }
  init();
})();
