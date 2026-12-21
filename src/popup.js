(() => {
  const STORAGE_KEY = "channelConfig";
  const DEFAULT_API = "https://api.telegram.org";
  const el = id => document.getElementById(id);

  const MESSAGES = {
    en: {
      checkingConnection: "Checking connection",
      checkingTab: "Checking the current tab.",
      openBulkPanel: "Open batch video panel",
      openWebK: "Open Telegram Web K ↗",
      tabChangedError: "Tab changed. Reload Telegram Web and try again.",
      channelSettings: "Channel sending settings",
      sendMethod: "Sending method",
      modeWebK: "Telegram Web K session (2 GB / 4 GB)",
      modeBot: "Telegram Bot API (Web K & Web A)",
      botToken: "Bot Token",
      botChat: "Channel ID or @username",
      botChatPlaceholder: "@mychannel or -1001234567890",
      botApiUrl: "Bot API URL (optional)",
      botLimitNote: "Standard Bot API supports up to 50 MB. Add the bot as an administrator to your channel.",
      botSave: "Save & test",
      botClear: "Clear",
      keepCaption: "Keep original video caption",
      languageLabel: "Language",
      langAuto: "Auto (Browser)",
      connected: "Connected to Telegram Web",
      waitingConnection: "Waiting for connection",
      openTelegramHeading: "Open Telegram Web",
      openTelegramHelp: "If Telegram is already open, reload the tab after installation. Disable any older userscript version.",
      chooseChannelHeading: "Select a channel",
      chooseChannelHelp: "Click a channel name and open the Media tab. Videos are listed automatically.",
      batchDone: "Transfer complete",
      batchRunning: "Transfer in progress",
      batchHelp: "{done} / {total} files processed. View details in the Telegram page panel.",
      selectedHeading: "{count} video(s) selected",
      selectedHelp: "Use the buttons on the Telegram page to download or send to your channel.",
      bulkTitle: "Batch videos",
      foundHeading: "{found} video(s) found",
      foundNullHelp: "Select videos in chat or open the channel’s Media tab.",
      foundReadyHelp: "{ready} video(s) ready to select. Scroll the gallery to find older videos.",
      pickerOpenSuffix: " Selection panel is open.",
      webkSavedNote: "Saved target channel: {label}. You can change it from the Batch videos panel on Telegram.",
      webkDefaultNote: "Select your target channel from the Batch videos panel on Telegram Web K. No bot required; your account limit (2 GB / 4 GB) applies.",
      botNotSet: "Bot (not set)",
      botCleared: "Bot settings cleared.",
      botMissingFields: "Enter both Bot Token and Channel ID.",
      botInvalidApi: "Custom Bot API URL can only be http://localhost or http://127.0.0.1.",
      botPermissionDenied: "Access permission for the local Bot API URL was not granted.",
      botTesting: "Testing connection…",
      botVerifyFailed: "Could not verify connection.",
      botSaved: "Saved: {bot}{target}",
      connectionError: "Connection error.",
    },
    tr: {
      checkingConnection: "Bağlantı kontrol ediliyor",
      checkingTab: "Geçerli sekme kontrol ediliyor.",
      openBulkPanel: "Toplu video panelini aç",
      openWebK: "Telegram Web K’yi aç ↗",
      tabChangedError: "Sekme değişti. Telegram Web’i yenileyip tekrar deneyin.",
      channelSettings: "Kanala gönderme ayarları",
      sendMethod: "Gönderim yöntemi",
      modeWebK: "Telegram Web K oturumu (2 GB / 4 GB)",
      modeBot: "Telegram Bot API (Web K & Web A)",
      botToken: "Bot Token",
      botChat: "Kanal ID veya @kullaniciadi",
      botChatPlaceholder: "@benimkanalim veya -1001234567890",
      botApiUrl: "Bot API adresi (isteğe bağlı)",
      botLimitNote: "Standart Bot API en fazla 50 MB destekler. Botu kanala yönetici olarak ekleyin.",
      botSave: "Kaydet ve test et",
      botClear: "Temizle",
      keepCaption: "Orijinal video açıklamasını (caption) koru",
      languageLabel: "Dil / Language",
      langAuto: "Otomatik (Tarayıcı)",
      connected: "Telegram Web’e bağlı",
      waitingConnection: "Bağlantı bekleniyor",
      openTelegramHeading: "Telegram Web’i açın",
      openTelegramHelp: "Telegram zaten açıksa kurulumdan sonra sekmeyi yenileyin. Eski Toplu Video betiği açıksa kapatın.",
      chooseChannelHeading: "Bir kanal seçin",
      chooseChannelHelp: "Kanal adına tıklayıp Medya sekmesini açın. Videolar otomatik olarak listelenir.",
      batchDone: "İşlem tamamlandı",
      batchRunning: "İşlem sürüyor",
      batchHelp: "{done} / {total} dosya işlendi. Ayrıntıları Telegram’daki panelde görebilirsiniz.",
      selectedHeading: "{count} video seçildi",
      selectedHelp: "İndirmek veya kanala göndermek için Telegram sayfasındaki düğmeleri kullanın.",
      bulkTitle: "Toplu video",
      foundHeading: "{found} video bulundu",
      foundNullHelp: "Sohbetteki videoları seçin veya kanalın Medya sekmesini açın.",
      foundReadyHelp: "{ready} video seçime hazır. Daha eski videoları bulmak için galeriyi kaydırın.",
      pickerOpenSuffix: " Seçim paneli açık.",
      webkSavedNote: "Kayıtlı hedef kanal: {label}. Telegram sayfasındaki Toplu video panelinden değiştirebilirsiniz.",
      webkDefaultNote: "Hedef kanalı Telegram Web K sayfasındaki Toplu video panelinden seçin. Bot gerekmez; hesabınızın dosya limiti (2 GB / 4 GB) geçerlidir.",
      botNotSet: "Bot (ayarlanmadı)",
      botCleared: "Bot ayarları temizlendi.",
      botMissingFields: "Bot Token ve Kanal ID girin.",
      botInvalidApi: "Özel Bot API adresi yalnızca http://localhost veya http://127.0.0.1 olabilir.",
      botPermissionDenied: "Yerel Bot API adresi için erişim izni verilmedi.",
      botTesting: "Bağlantı test ediliyor…",
      botVerifyFailed: "Bağlantı doğrulanamadı.",
      botSaved: "Kaydedildi: {bot}{target}",
      connectionError: "Bağlantı hatası.",
    },
  };

  const resolveBrowserLocale = () => {
    const candidates = [
      ...(Array.isArray(navigator.languages) ? navigator.languages : []),
      navigator.language,
      chrome.i18n?.getUILanguage?.(),
    ].filter(Boolean);
    for (const tag of candidates) {
      const base = String(tag).toLowerCase().replace(/_/g, "-").split("-")[0];
      if (base === "tr") return "tr";
      if (base === "en") return "en";
    }
    return "en";
  };

  let config = { mode: "webk", keepCaption: true, language: "auto", botToken: "", botChatId: "", botLabel: "", botApiBase: "", webkTarget: null };
  const normalizeLanguagePref = value => (value === "tr" || value === "en") ? value : "auto";
  const resolveLocale = () => {
    const pref = normalizeLanguagePref(config.language);
    return pref === "auto" ? resolveBrowserLocale() : pref;
  };

  let locale = resolveLocale();
  const t = (key, params = {}) =>
    (MESSAGES[locale]?.[key] ?? MESSAGES.en[key] ?? key).replace(
      /\{(\w+)\}/g,
      (placeholder, name) => Object.hasOwn(params, name) ? String(params[name]) : placeholder
    );

  const applyStaticLocale = () => {
    document.documentElement.lang = locale;
    document.querySelectorAll("[data-i18n]").forEach(node => {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
      node.placeholder = t(node.dataset.i18nPlaceholder);
    });
  };

  el("version").textContent = "v" + chrome.runtime.getManifest().version;
  applyStaticLocale();

  let lastStatusData;
  function show(data) {
    lastStatusData = data;
    const connected = data && data.state !== "unavailable";
    const status = el("status");
    status.classList.toggle("live", !!connected);
    status.textContent = connected ? t("connected") : t("waitingConnection");
    el("launch").hidden = !!connected;
    el("open").hidden = data?.state !== "ready";
    let title, help;
    if (!connected) {
      title = t("openTelegramHeading");
      help = t("openTelegramHelp");
    } else if (data.state === "idle") {
      title = t("chooseChannelHeading");
      help = t("chooseChannelHelp");
    } else if (data.state === "batch") {
      title = data.done === data.total ? t("batchDone") : t("batchRunning");
      help = t("batchHelp", { done: data.done, total: data.total });
    } else if (data.state === "selected") {
      title = t("selectedHeading", { count: data.found });
      help = t("selectedHelp");
    } else {
      title = data.found === null ? t("bulkTitle") : t("foundHeading", { found: data.found });
      help = data.found === null
        ? t("foundNullHelp")
        : t("foundReadyHelp", { ready: data.ready });
      if (data.state === "open") help += t("pickerOpenSuffix");
    }
    el("heading").textContent = title;
    el("help").textContent = help;
  }

  const refreshLocaleUI = () => {
    locale = resolveLocale();
    applyStaticLocale();
    renderConfig();
    if (lastStatusData !== undefined) show(lastStatusData);
  };

  const setFeedback = (text, kind = "") => {
    const node = el("bot-feedback");
    node.textContent = text;
    node.className = kind;
    node.hidden = !text;
  };

  const renderConfig = () => {
    const mode = config.mode === "bot" ? "bot" : "webk";
    el("send-mode").value = mode;
    el("ui-language").value = normalizeLanguagePref(config.language);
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
        ? t("webkSavedNote", { label })
        : t("webkDefaultNote");
      el("channel-summary").textContent = label || "Web K";
    } else {
      const configured = Boolean(config.botToken && config.botChatId);
      el("channel-summary").textContent = configured ? `Bot · ${config.botLabel || config.botChatId}` : t("botNotSet");
    }
  };

  const saveConfig = async patch => {
    config = { ...config, ...patch };
    await chrome.storage.local.set({ [STORAGE_KEY]: config });
    refreshLocaleUI();
  };

  const loadConfig = async () => {
    try {
      const data = await chrome.storage.local.get(STORAGE_KEY);
      config = { mode: "webk", keepCaption: true, language: "auto", ...(data[STORAGE_KEY] || {}) };
    } catch { /* Keep defaults. */ }
    refreshLocaleUI();
  };

  window.addEventListener("languagechange", refreshLocaleUI);

  el("ui-language").onchange = () => {
    saveConfig({ language: normalizeLanguagePref(el("ui-language").value) });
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
    setFeedback(t("botCleared"), "ok");
  };

  el("bot-save").onclick = async () => {
    const botToken = el("bot-token").value.trim();
    const botChatId = el("bot-chat").value.trim();
    const botApiBase = el("bot-api").value.trim().replace(/\/+$/, "");
    if (!botToken || !botChatId) {
      setFeedback(t("botMissingFields"), "err");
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
        setFeedback(t("botInvalidApi"), "err");
        return;
      }
      const granted = await chrome.permissions.request({ origins: [origin] }).catch(() => false);
      if (!granted) {
        setFeedback(t("botPermissionDenied"), "err");
        return;
      }
    }
    const saveBtn = el("bot-save");
    saveBtn.disabled = true;
    setFeedback(t("botTesting"));
    try {
      const res = await chrome.runtime.sendMessage({
        type: "testBotConfig",
        botToken,
        botChatId,
        botApiBase,
        lang: locale,
      });
      if (!res?.ok) {
        setFeedback(res?.error || t("botVerifyFailed"), "err");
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
      setFeedback(t("botSaved", { bot: botName, target: res.chatTitle || botChatId }), "ok");
    } catch (error) {
      setFeedback(error.message || t("connectionError"), "err");
    } finally {
      saveBtn.disabled = false;
    }
  };

  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      config = { mode: "webk", keepCaption: true, language: "auto", ...(changes[STORAGE_KEY].newValue || {}) };
      refreshLocaleUI();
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
