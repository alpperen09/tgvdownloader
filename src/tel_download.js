// tgvdownloader · Nestor Qin and local contributors · GNU GPLv3 (see LICENSE).
// Based on https://github.com/Neet-Nestor/Telegram-Media-Downloader (f5d1cf4).
// Modified 2026-12-17 for standalone Chrome support, gallery scanning and parallel saves.

(function () {
  // The Web K media cache is accessible in the page's MAIN world. Keep all
  // extension APIs out of this context and create at most one queue per tab.
  if (window.top !== window || document.getElementById("tel-downloader-progress-bar-container")) return;
  const UI_LANGUAGES = {
    en: "English", tr: "Türkçe", "zh-CN": "简体中文", "zh-TW": "繁體中文", ru: "Русский", my: "မြန်မာ",
  };
  const UI_MESSAGES = {
    en: {
      downloads: "Downloads", downloadsCount: "Downloads ({count})", mediaDownloads: "Media downloads",
      download: "Download", loadingMedia: "Media is loading", hide: "Hide", show: "Show",
      dismiss: "Dismiss download", progress: "Download progress", cancel: "Cancel", retry: "Retry",
      settings: "Settings",
      preparing: "Preparing", queued: "Queued", downloading: "Downloading", saving: "Saving",
      completed: "Completed", failed: "Failed", cancelled: "Cancelled",
      rate: "{speed}/s", video: "video", audio: "audio", image: "image", unknownType: "an unknown file type",
      errorHttp: "Download request failed (HTTP {status})",
      errorMime: "Expected {kind}, received {mime}",
      errorRangeMissing: "Missing or invalid Content-Range",
      errorRangeInconsistent: "Inconsistent media range; download stopped to avoid a corrupt file",
      errorRangeUnsupported: "Server stopped supporting partial downloads",
      errorLength: "Invalid Content-Length", errorEmpty: "Empty media response",
      errorTooLarge: "Media response exceeds the expected size",
      errorIncomplete: "Incomplete media response; received byte count does not match",
      errorTimeout: "No data received for 30 seconds. Please retry.",
      errorUnexpected: "Download failed: {message}",
    },
    tr: {
      downloads: "İndirmeler", downloadsCount: "İndirmeler ({count})", mediaDownloads: "Medya indirmeleri",
      download: "İndir", loadingMedia: "Medya yükleniyor", hide: "Gizle", show: "Göster",
      dismiss: "Listeden kaldır", progress: "İndirme ilerlemesi", cancel: "İptal", retry: "Tekrar dene",
      settings: "Ayarlar",
      preparing: "Hazırlanıyor", queued: "Sırada", downloading: "İndiriliyor", saving: "Kaydediliyor",
      completed: "Kaydedildi", failed: "Başarısız", cancelled: "İptal edildi",
      rate: "{speed}/sn", video: "video", audio: "ses", image: "resim", unknownType: "bilinmeyen tür",
      errorHttp: "İstek başarısız (HTTP {status})", errorMime: "{kind} beklenirken {mime} alındı",
      errorRangeMissing: "Content-Range başlığı eksik veya geçersiz",
      errorRangeInconsistent: "Parçalar uyuşmadığı için indirme durduruldu",
      errorRangeUnsupported: "Sunucu kısmi indirmeyi durdurdu",
      errorLength: "Content-Length geçersiz", errorEmpty: "Yanıt boş",
      errorTooLarge: "Beklenenden fazla veri alındı", errorIncomplete: "Dosya eksik indirildi",
      errorTimeout: "30 saniyedir veri alınamadı. Tekrar deneyin.",
      errorUnexpected: "İndirme hatası ({message})",
    },
    "zh-CN": {
      downloads: "下载", downloadsCount: "下载（{count}）", mediaDownloads: "媒体下载",
      download: "下载", loadingMedia: "媒体正在加载", hide: "收起", show: "展开",
      dismiss: "移除下载卡片", progress: "下载进度", cancel: "取消", retry: "重试",
      settings: "设置",
      preparing: "准备中", queued: "排队中", downloading: "下载中", saving: "保存中",
      completed: "已完成", failed: "失败", cancelled: "已取消",
      rate: "{speed}/秒", video: "视频", audio: "音频", image: "图片", unknownType: "未知文件类型",
      errorHttp: "下载请求失败（HTTP {status}）",
      errorMime: "预期为{kind}，实际收到 {mime}",
      errorRangeMissing: "缺少 Content-Range，或其格式无效",
      errorRangeInconsistent: "媒体数据范围不一致；已停止下载，避免保存损坏的文件",
      errorRangeUnsupported: "服务器不再支持分段下载",
      errorLength: "Content-Length 无效", errorEmpty: "媒体响应为空",
      errorTooLarge: "收到的媒体数据超出预期大小",
      errorIncomplete: "媒体数据不完整；收到的字节数与预期不符",
      errorTimeout: "已连续 30 秒未收到数据，请重试。",
      errorUnexpected: "下载失败：{message}",
    },
    "zh-TW": {
      downloads: "下載", downloadsCount: "下載（{count}）", mediaDownloads: "媒體下載",
      download: "下載", loadingMedia: "媒體正在載入", hide: "收合", show: "展開",
      dismiss: "移除下載卡片", progress: "下載進度", cancel: "取消", retry: "重試",
      settings: "設定",
      preparing: "準備中", queued: "排隊中", downloading: "下載中", saving: "儲存中",
      completed: "已完成", failed: "失敗", cancelled: "已取消",
      rate: "{speed}/秒", video: "影片", audio: "音訊", image: "圖片", unknownType: "未知檔案類型",
      errorHttp: "下載請求失敗（HTTP {status}）",
      errorMime: "預期為{kind}，實際收到 {mime}",
      errorRangeMissing: "缺少 Content-Range，或其格式無效",
      errorRangeInconsistent: "媒體資料範圍不一致；已停止下載，避免儲存損壞的檔案",
      errorRangeUnsupported: "伺服器不再支援分段下載",
      errorLength: "Content-Length 無效", errorEmpty: "媒體回應為空",
      errorTooLarge: "收到的媒體資料超出預期大小",
      errorIncomplete: "媒體資料不完整；收到的位元組數與預期不符",
      errorTimeout: "已連續 30 秒未收到資料，請重試。",
      errorUnexpected: "下載失敗：{message}",
    },
    ru: {
      downloads: "Загрузки", downloadsCount: "Загрузки ({count})", mediaDownloads: "Загрузка медиа",
      download: "Скачать", loadingMedia: "Медиа загружается", hide: "Свернуть", show: "Развернуть",
      dismiss: "Убрать карточку загрузки", progress: "Ход загрузки", cancel: "Отменить", retry: "Повторить",
      settings: "Настройки",
      preparing: "Подготовка", queued: "В очереди", downloading: "Загрузка", saving: "Сохранение",
      completed: "Завершено", failed: "Ошибка", cancelled: "Отменено",
      rate: "{speed}/с", video: "видео", audio: "аудио", image: "изображение", unknownType: "неизвестный тип файла",
      errorHttp: "Ошибка запроса загрузки (HTTP {status})",
      errorMime: "Ожидалось: {kind}. Получено: {mime}",
      errorRangeMissing: "Заголовок Content-Range отсутствует или некорректен",
      errorRangeInconsistent: "Диапазоны данных не совпадают; загрузка остановлена во избежание повреждения файла",
      errorRangeUnsupported: "Сервер больше не поддерживает загрузку по частям",
      errorLength: "Некорректный Content-Length", errorEmpty: "Получен пустой ответ с медиа",
      errorTooLarge: "Размер полученных данных превышает ожидаемый",
      errorIncomplete: "Данные неполные; число полученных байтов не совпадает с ожидаемым",
      errorTimeout: "Нет данных в течение 30 секунд. Повторите попытку.",
      errorUnexpected: "Не удалось скачать: {message}",
    },
    my: {
      downloads: "ဒေါင်းလုဒ်များ", downloadsCount: "ဒေါင်းလုဒ်များ ({count})", mediaDownloads: "မီဒီယာဒေါင်းလုဒ်များ",
      download: "ဒေါင်းလုဒ်လုပ်ရန်", loadingMedia: "မီဒီယာကို ဖွင့်နေသည်", hide: "ဖျောက်ရန်", show: "ပြရန်",
      dismiss: "ဒေါင်းလုဒ်ကတ်ကို ဖယ်ရှားရန်", progress: "ဒေါင်းလုဒ်တိုးတက်မှု", cancel: "ပယ်ဖျက်ရန်", retry: "ထပ်စမ်းရန်",
      settings: "ဆက်တင်များ",
      preparing: "ပြင်ဆင်နေသည်", queued: "စောင့်ဆိုင်းနေသည်", downloading: "ဒေါင်းလုဒ်လုပ်နေသည်", saving: "သိမ်းဆည်းနေသည်",
      completed: "ပြီးစီးပြီ", failed: "မအောင်မြင်ပါ", cancelled: "ပယ်ဖျက်ပြီး",
      rate: "{speed}/စက္ကန့်", video: "ဗီဒီယို", audio: "အသံ", image: "ပုံ", unknownType: "အမည်မသိ ဖိုင်အမျိုးအစား",
      errorHttp: "ဒေါင်းလုဒ်တောင်းဆိုမှု မအောင်မြင်ပါ (HTTP {status})",
      errorMime: "မျှော်လင့်ထားသည်မှာ {kind}၊ ရရှိသည်မှာ {mime}",
      errorRangeMissing: "Content-Range မရှိပါ သို့မဟုတ် မမှန်ကန်ပါ",
      errorRangeInconsistent: "မီဒီယာဒေတာအပိုင်းများ မကိုက်ညီပါ။ ဖိုင်မပျက်စီးစေရန် ဒေါင်းလုဒ်ကို ရပ်လိုက်သည်",
      errorRangeUnsupported: "ဆာဗာသည် အပိုင်းလိုက်ဒေါင်းလုဒ်ကို မပံ့ပိုးတော့ပါ",
      errorLength: "Content-Length မမှန်ကန်ပါ", errorEmpty: "မီဒီယာတုံ့ပြန်မှုတွင် ဒေတာမပါပါ",
      errorTooLarge: "ရရှိသော မီဒီယာဒေတာသည် မျှော်လင့်ထားသည့် ပမာဏထက် ကျော်လွန်နေသည်",
      errorIncomplete: "မီဒီယာဒေတာ မပြည့်စုံပါ။ ရရှိသော ဘိုက်အရေအတွက် မကိုက်ညီပါ",
      errorTimeout: "စက္ကန့် ၃၀ ကြာ ဒေတာမရရှိပါ။ ထပ်စမ်းပါ။",
      errorUnexpected: "ဒေါင်းလုဒ် မအောင်မြင်ပါ: {message}",
    },
  };
  const bulkLabels = {
    en: {
      title: "Batch videos", all: "Select all", close: "Close", folder: "Download",
      downloadSelected: "Download selected", notReady: "Some selected videos are not ready. Wait for them to load and try again.",
      clear: "Clear", rescan: "Scan again", history: "Clear saved downloads from the list",
      unsupported: "Direct disk saving is unavailable. Open Telegram Web in Chrome.",
      files: "Parallel files", parts: "Parts per video",
      stop: "Stop batch", skipped: "{skipped} already downloading", waiting: "Waiting for folder…",
      gallery: "Media · {ready} of {found} ready. Scroll the gallery for more videos.",
      hint: "Scroll the chat or open Media in the channel info.",
      empty: "No loaded videos yet", count: "{chosen} of {total} selected",
      results: "{ok} saved · {failed} failed · {cancelled} cancelled",
    },
    tr: {
      title: "Toplu video", all: "Tümünü seç", close: "Kapat", folder: "İndir",
      downloadSelected: "Seçilenleri indir", notReady: "Bazı videolar henüz hazır değil. Yüklenmelerini bekleyip tekrar deneyin.",
      clear: "Temizle", rescan: "Yeniden tara", history: "Kaydedilenleri listeden temizle",
      unsupported: "Doğrudan diske kayıt desteklenmiyor. Telegram Web’i Chrome’da açın.",
      files: "Eşzamanlı dosya", parts: "Video başına parça",
      stop: "Tümünü durdur", skipped: "{skipped} zaten indiriliyor", waiting: "Klasör seçiliyor…",
      gallery: "Medya · {found} videodan {ready} tanesi hazır. Daha fazlası için galeriyi kaydır.",
      hint: "Sohbeti kaydır veya kanal bilgisinden Medya sekmesini aç.",
      empty: "Henüz video yüklenmedi", count: "{total} videodan {chosen} tanesi seçili",
      results: "{ok} kaydedildi · {failed} hata · {cancelled} iptal",
    },
    "zh-CN": {
      title: "批量下载视频", all: "全选", close: "关闭", folder: "下载",
      downloadSelected: "下载所选视频", notReady: "部分视频尚未就绪。请等待加载后重试。",
      clear: "清空", rescan: "重新扫描", history: "清除已保存的记录",
      unsupported: "无法直接保存到磁盘。请在 Chrome 中打开 Telegram Web。",
      files: "并行文件数", parts: "每个视频的并行分段数",
      stop: "停止批量下载", skipped: "{skipped} 个已在下载中", waiting: "正在选择文件夹…",
      gallery: "媒体 · {found} 个视频中 {ready} 个已就绪。滚动媒体列表添加更多。",
      hint: "滚动聊天，或打开频道资料中的媒体。",
      empty: "暂无已加载的视频", count: "已选 {chosen} 个，共 {total} 个",
      results: "已保存 {ok} · 失败 {failed} · 已取消 {cancelled}",
    },
    "zh-TW": {
      title: "批次下載影片", all: "全選", close: "關閉", folder: "下載",
      downloadSelected: "下載所選影片", notReady: "部分影片尚未就緒。請等待載入後重試。",
      clear: "清空", rescan: "重新掃描", history: "清除已儲存的記錄",
      unsupported: "無法直接儲存到磁碟。請在 Chrome 中開啟 Telegram Web。",
      files: "並行檔案數", parts: "每個影片的並行分段數",
      stop: "停止批次下載", skipped: "{skipped} 個已在下載中", waiting: "正在選取資料夾…",
      gallery: "媒體 · {found} 部影片中 {ready} 部已就緒。捲動媒體清單加入更多。",
      hint: "捲動聊天，或開啟頻道資訊中的媒體。",
      empty: "尚無已載入的影片", count: "已選 {chosen} 個，共 {total} 個",
      results: "已儲存 {ok} · 失敗 {failed} · 已取消 {cancelled}",
    },
    ru: {
      title: "Видео чата", all: "Выбрать все", close: "Закрыть", folder: "Скачать",
      downloadSelected: "Скачать выбранные", notReady: "Некоторые видео ещё не загружены. Подождите и попробуйте снова.",
      clear: "Очистить", rescan: "Сканировать снова", history: "Очистить сохранённые загрузки",
      unsupported: "Запись на диск недоступна. Откройте Telegram Web в Chrome.",
      files: "Файлов одновременно", parts: "Частей на видео",
      stop: "Остановить", skipped: "Уже скачивается {skipped}", waiting: "Выбор папки…",
      gallery: "Медиа · Готово {ready} из {found}. Прокрутите галерею, чтобы добавить видео.",
      hint: "Прокрутите чат или откройте «Медиа» в профиле канала.",
      empty: "Видео пока нет", count: "Выбрано {chosen} из {total}",
      results: "Сохранено {ok} · Ошибок {failed} · Отменено {cancelled}",
    },
    my: {
      title: "ဗီဒီယိုများ", all: "အားလုံးရွေး", close: "ပိတ်ရန်", folder: "ဒေါင်းလုဒ်လုပ်ရန်",
      downloadSelected: "ရွေးထားသည်များကို ဒေါင်းလုဒ်လုပ်ရန်", notReady: "ဗီဒီယိုအချို့ အဆင်သင့် မဖြစ်သေးပါ။ ခဏစောင့်ပြီး ထပ်စမ်းကြည့်ပါ။",
      clear: "ရှင်းမည်", rescan: "ပြန်ရှာမည်", history: "သိမ်းပြီးစာရင်း ရှင်းမည်",
      unsupported: "ဒစ်သို့ တိုက်ရိုက်သိမ်း၍ မရပါ။ Chrome တွင် Telegram Web ဖွင့်ပါ။",
      files: "တစ်ပြိုင်နက် ဖိုင်များ", parts: "ဗီဒီယိုတစ်ခုစီအတွက် အပိုင်းများ",
      stop: "အားလုံးရပ်ရန်", skipped: "{skipped} ခု ဒေါင်းလုဒ်လုပ်နေပြီး", waiting: "ဖိုင်တွဲ ရွေးနေသည်…",
      gallery: "မီဒီယာ · {found} ခုမှ {ready} ခု အသင့်ဖြစ်ပါပြီ။ နောက်ထပ်ဗီဒီယိုများအတွက် အောက်သို့ရွှေ့ပါ။",
      hint: "ချတ်ကို ရွှေ့ပါ သို့မဟုတ် ချန်နယ်အချက်အလက်ရှိ မီဒီယာကို ဖွင့်ပါ။",
      empty: "ဗီဒီယို မရှိသေးပါ", count: "{total} ခုမှ {chosen} ခု ရွေးထားသည်",
      results: "သိမ်းပြီး {ok} · မအောင်မြင် {failed} · ပယ်ဖျက် {cancelled}",
    },
  };
  for (const [locale, labels] of Object.entries(bulkLabels)) {
    for (const [key, text] of Object.entries(labels)) UI_MESSAGES[locale][`bulk.${key}`] = text;
  }
  const matchLanguage = (tag) => {
    const parts = String(tag || "").toLowerCase().replace(/_/g, "-").split("-");
    if (parts[0] === "zh") {
      if (parts.includes("hant")) return "zh-TW";
      if (parts.includes("hans")) return "zh-CN";
      return parts.some(part => ["tw", "hk", "mo"].includes(part)) ? "zh-TW" : "zh-CN";
    }
    return Object.hasOwn(UI_LANGUAGES, parts[0]) ? parts[0] : null;
  };
  const resolveLanguage = () =>
    (navigator.languages || [navigator.language]).map(matchLanguage).find(Boolean) || "en";
  let uiLanguage = resolveLanguage();
  const translate = (language, key, params = {}) =>
    (UI_MESSAGES[language]?.[key] ?? UI_MESSAGES.en[key] ?? key).replace(
      /\{(\w+)\}/g, (placeholder, name) => Object.hasOwn(params, name) ? String(params[name]) : placeholder
    );
  const t = (key, params) => translate(uiLanguage, key, params);
  let integerFormat = new Intl.NumberFormat(uiLanguage, { maximumFractionDigits: 0 });
  let decimalFormat = new Intl.NumberFormat(uiLanguage, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const downloadError = (key, params = {}, name = "Error") => {
    // Keep diagnostic messages stable; render the structured error in the current UI language.
    const diagnostic = { ...params };
    if (key === "errorMime") {
      diagnostic.kind = translate("en", params.kind);
      diagnostic.mime ||= translate("en", "unknownType");
    }
    return Object.assign(new Error(translate("en", key, diagnostic)), { name, translationKey: key, params });
  };
  const formatDownloadError = (error) => {
    if (!error) return "";
    if (!error.translationKey) return t("errorUnexpected", { message: error.message || String(error) });
    const params = { ...error.params };
    if (error.translationKey === "errorMime") {
      params.kind = t(params.kind);
      params.mime ||= t("unknownType");
    }
    return t(error.translationKey, params);
  };
  const localizeDownloadButton = (button, loading = false) => {
    const label = "tgvdownloader · " + t(loading ? "loadingMedia" : "download");
    if (button.title !== label) button.title = label;
    if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
    if (button.lang !== uiLanguage) button.lang = uiLanguage;
  };
  const logger = {
    info: (message, fileName = null) => {
      console.log(
        `[Tel Download] ${fileName ? `${fileName}: ` : ""}${message}`
      );
    },
    error: (message, fileName = null) => {
      console.error(
        `[Tel Download] ${fileName ? `${fileName}: ` : ""}${message}`
      );
    },
  };
  // Render our own mark in Telegram's download slot. Never unhide, invoke,
  // or take over the click handler of a native control.
  const downloadIcon = `<span class="tel-download-icon" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="26" height="26" focusable="false">
      <path fill="white" fill-rule="evenodd" d="M11 5h10v10h4l-9 9-9-9h4z M14 8v8l6-4z"/>
      <path d="M6 22v2q0 3 3 3h14q3 0 3-3v-2" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
  </span>`;
  const nativeDownload = button => button.matches(
    ".quality-download-options-button-menu, .tgico-download, [data-testid='download']"
  ) || button.querySelector(".icon-download, .tgico-download") ||
    [button.title, button.getAttribute("aria-label")].some(label =>
      label && Object.values(UI_MESSAGES).some(messages => messages.download === label.trim()));
  const mountDownload = (container, classes, onDownload, options = {}) => {
    if (!container) return;
    const children = Array.from(container.children).filter(element => element.tagName === "BUTTON");
    let button = children.find(element => element.hasAttribute("data-tgvdownload"));
    const originals = children.filter(element => !element.hasAttribute("data-tgvdownload") && nativeDownload(element));
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = classes;
      button.dataset.tgvdownload = "";
      button.innerHTML = downloadIcon;
      button.onclick = event => {
        event.preventDefault();
        event.stopPropagation();
        if (event.isTrusted) onDownload();
      };
    }
    const disabled = !!options.loading;
    if (button.disabled !== disabled) button.disabled = disabled;
    localizeDownloadButton(button, disabled);
    const original = originals[0];
    if (original) {
      if (button.nextElementSibling !== original) original.before(button);
    } else if (!button.isConnected) {
      if (options.after) options.after.after(button);
      else if (options.append) container.append(button);
      else container.prepend(button);
    }
    for (const child of children) {
      if (child !== button) child.toggleAttribute("data-tgv-replaced", originals.includes(child));
    }
  };

  const contentRangeRegex = /^bytes (\d+)-(\d+)\/(\d+)$/;
  const REFRESH_DELAY = 2000;
  const DOWNLOAD_CHUNK_SIZE = 4 * 1024 * 1024;
  const MAX_REQUESTS = 8;
  const limits = { files: 4, parts: 4 };
  const maximum = { files: 6, parts: 4 };
  const settingKey = key => `tel-media-downloader-${key}`;
  for (const key of Object.keys(limits)) {
    try {
      const n = Number(localStorage.getItem(settingKey(key)));
      if (Number.isInteger(n) && n >= 1 && n <= maximum[key]) limits[key] = n;
    } catch { /* Storage disabled. Keep the in-memory preference. */ }
  }

  // All files on the page share one FIFO request budget. A slot is held until
  // the response body is consumed, including any streaming writes.
  const waitingRequests = [];
  let activeRequests = 0, pauseUntil = 0, wakeTimer;
  const pumpRequests = () => {
    while (activeRequests < MAX_REQUESTS && waitingRequests.length) {
      const delay = pauseUntil - Date.now();
      if (delay > 0) {
        clearTimeout(wakeTimer);
        wakeTimer = setTimeout(pumpRequests, Math.min(delay, 2147483647));
        return;
      }
      const ticket = waitingRequests.shift();
      ticket.signal.removeEventListener("abort", ticket.cancel);
      activeRequests++;
      ticket.start().then(ticket.resolve, ticket.reject).finally(() => {
        activeRequests--;
        pumpRequests();
      });
    }
  };
  const requestSlot = (signal, start) => new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const ticket = { signal, start, resolve, reject, cancel: () => {
      const index = waitingRequests.indexOf(ticket);
      if (index >= 0) waitingRequests.splice(index, 1);
      reject(signal.reason);
    } };
    signal.addEventListener("abort", ticket.cancel, { once: true });
    waitingRequests.push(ticket);
    pumpRequests();
  });
  const pauseRequests = (response) => {
    const value = response.headers.get("Retry-After");
    const now = Date.now();
    const retryAt = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
    const fallback = response.status === 429 ? 1500 : 0;
    const delay = Number.isFinite(retryAt) ? Math.max(0, retryAt - now) : fallback;
    pauseUntil = Math.max(pauseUntil, now + delay);
  };
  const fetchMediaPart = async (url, offset, total, kind, options = {}) => {
    const controller = new AbortController();
    const abort = () => controller.abort(options.signal.reason);
    let timer;
    let reader;
    const resetTimeout = () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(
        downloadError("errorTimeout", {}, "TimeoutError")
      ), 30000);
    };
    const checkAborted = () => {
      if (controller.signal.aborted) throw controller.signal.reason;
    };
    if (options.signal?.aborted) abort();
    options.signal?.addEventListener("abort", abort, { once: true });
    resetTimeout();
    try {
      checkAborted();
      const last = options.last ?? offset + DOWNLOAD_CHUNK_SIZE - 1;
      const headers = { Range: `bytes=${offset}-${last}` };
      const res = await fetch(url, { headers, signal: controller.signal });
      checkAborted();
      if (res.status !== 200 && res.status !== 206) {
        if (res.status === 429 || res.status === 503) pauseRequests(res);
        throw downloadError("errorHttp", { status: res.status });
      }
      const mime = res.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
      if (!mime?.startsWith(`${kind}/`)) {
        throw downloadError("errorMime", { kind, mime });
      }
      let expectedSize;
      let totalSize;
      if (res.status === 206) {
        const match = res.headers.get("Content-Range")?.match(contentRangeRegex);
        if (!match) throw downloadError("errorRangeMissing");
        const [start, end, size] = match.slice(1).map(Number);
        if (![start, end, size].every(Number.isSafeInteger) ||
            start !== offset || end < start || end > last || size <= end ||
            (total !== null && total !== size) || (options.mime && mime !== options.mime) ||
            (options.etag && res.headers.get("ETag") !== options.etag)) {
          throw downloadError("errorRangeInconsistent");
        }
        expectedSize = end - start + 1;
        totalSize = size;
        const tag = res.headers.get("ETag");
        if (res.body) options.onRange?.(expectedSize, size, mime, tag?.startsWith('"') ? tag : null);
      } else {
        if (offset !== 0) throw downloadError("errorRangeUnsupported");
        const length = res.headers.get("Content-Length");
        if (length !== null && !res.headers.has("Content-Encoding")) {
          if (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length))) {
            throw downloadError("errorLength");
          }
          expectedSize = Number(length);
          totalSize = expectedSize;
        }
      }
      if (!res.body) throw downloadError("errorEmpty");
      options.onName?.(res.headers.get("Content-Disposition"));
      reader = res.body.getReader();
      controller.signal.addEventListener("abort", () => {
        reader.cancel().catch(() => {});
      }, { once: true });
      const chunks = [];
      let received = 0;
      options.onProgress?.(offset, totalSize ?? null);
      while (true) {
        checkAborted();
        const { value, done } = await reader.read();
        checkAborted();
        if (done) break;
        received += value.byteLength;
        if (expectedSize !== undefined && received > expectedSize) {
          throw downloadError("errorTooLarge");
        }
        // Wait for disk writes before reading more data, so slow disks do not
        // cause an unbounded queue of writes or large in-memory responses.
        clearTimeout(timer);
        if (options.write) await options.write(value, mime);
        else chunks.push(value);
        checkAborted();
        resetTimeout();
        options.onProgress?.(offset + received, totalSize ?? null);
      }
      if (!received || (expectedSize !== undefined && received !== expectedSize)) {
        throw downloadError("errorIncomplete");
      }
      return {
        blob: options.write ? null : new Blob(chunks, { type: mime }),
        mime, totalSize: totalSize ?? received, nextOffset: offset + received,
      };
    } catch (error) {
      controller.abort(error);
      throw controller.signal.reason || error;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      if (reader) {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
  };
  const hashCode = (s) => {
    var h = 0,
      l = s.length,
      i = 0;
    if (l > 0) {
      while (i < l) {
        h = ((h << 5) - h + s.charCodeAt(i++)) | 0;
      }
    }
    return h >>> 0;
  };

  const getMediaMetadata = url => {
    try {
      const path = new URL(url, location.href).pathname;
      const value = JSON.parse(decodeURIComponent(path.split("/").pop()));
      return value && typeof value === "object" ? value : {};
    } catch {
      return {};
    }
  };
  const firstName = (...names) => names.find(value => typeof value === "string" && value.trim()) || "";
  const documentName = doc => {
    const attr = Array.isArray(doc?.attributes) && doc.attributes.find(item => item?.file_name || item?.fileName);
    return firstName(attr?.file_name, attr?.fileName, doc?.file_name, doc?.fileName, doc?.filename);
  };
  const dispositionName = header => {
    if (!header) return "";
    const encoded = header.match(/(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i);
    if (encoded) {
      try { return decodeURIComponent(encoded[1].trim()); } catch { /* Try filename below. */ }
    }
    const plain = header.match(/(?:^|;)\s*filename\s*=\s*(?:"((?:\\.|[^"])*)"|([^;]+))/i);
    return plain?.[1]?.replace(/\\(["\\])/g, "$1") || plain?.[2]?.trim() || "";
  };
  const mediaId = (url, meta) => {
    const id = meta?.location?.id ?? url.match(/\/progressive\/document(-?\d+)(?:[?#]|$)/)?.[1];
    return id != null && /^-?\d+$/.test(String(id)) ? String(id) : "";
  };
  // Keep a bounded name index for opening a video already seen in the gallery.
  // Only the document id (or identical URL) can associate a name with a viewer.
  const mediaNames = new Map();
  const rememberName = (url, id, name) => {
    if (!name) return;
    mediaNames.set(url, name);
    if (id) mediaNames.set("doc:" + id, name);
    while (mediaNames.size > 1000) mediaNames.delete(mediaNames.keys().next().value);
  };
  const mediaSource = (element, url) => {
    const container = element?.closest(".album-item, .bubble, .Message, [data-message-id], .media-viewer-aspecter, .MediaViewerSlide--active, .grid-item, .Media");
    const meta = getMediaMetadata(url);
    const id = mediaId(url, meta);
    const named = element?.closest("[data-file-name], [data-filename]");
    const name = firstName(named?.dataset.fileName, named?.dataset.filename,
      container?.querySelector("a[download]")?.getAttribute("download"),
      container?.querySelector(".document-name, .file-name, .FileName")?.textContent?.trim(),
      mediaNames.get(url), id && mediaNames.get("doc:" + id), documentName(meta));
    const peer = Number(element?.closest("[data-peer-id]")?.dataset.peerId);
    const mid = Number(element?.closest("[data-mid]")?.dataset.mid);
    return { name, peer, mid, id };
  };
  const getDownloadFileName = (url, mime, kind, sourceName = "") => {
    const extensions = {
      "video/mp4": ["mp4", "m4v"], "video/webm": ["webm"],
      "video/quicktime": ["mov"], "video/x-matroska": ["mkv"],
      "audio/ogg": ["ogg", "oga", "opus"], "audio/mpeg": ["mp3"],
      "audio/mp4": ["m4a"], "audio/webm": ["webm"], "audio/aac": ["aac"],
      "audio/wav": ["wav"], "audio/x-wav": ["wav"],
      "image/tiff": ["tiff", "tif"], "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"],
      "image/webp": ["webp"], "image/gif": ["gif"], "image/avif": ["avif"],
      "image/heic": ["heic"], "image/bmp": ["bmp"], "image/svg+xml": ["svg"],
    };
    const metadata = getMediaMetadata(url);
    let name = firstName(sourceName, documentName(metadata));
    if (!name) {
      try {
        const parsed = new URL(url, location.href);
        const basename = decodeURIComponent(parsed.pathname.split("/").pop());
        name = firstName(parsed.searchParams.get("file_name"), parsed.searchParams.get("fileName"),
          parsed.searchParams.get("filename"), /\.[a-z0-9]{2,5}$/i.test(basename) ? basename : "");
      } catch {
        // Some blob URLs do not carry a filename.
      }
    }
    name = (name || mediaId(url, metadata) || hashCode(url).toString(36)).replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g, "_");
    // Until the response arrives, keep an existing media suffix in the preview.
    if (!mime && Object.entries(extensions).some(([type, endings]) =>
      type.startsWith(kind + "/") && endings.includes(name.slice(name.lastIndexOf(".") + 1).toLowerCase()) && name.includes("."))) return name;
    const allowed = extensions[mime?.toLowerCase()] || (mime ? null :
      (kind === "video" ? ["mp4"] : kind === "audio" ? ["ogg"] : ["jpg"]));
    const dot = name.lastIndexOf(".");
    if (!allowed) return (dot > 0 ? name.slice(0, dot) : name) + ".bin";
    if (dot > 0 && allowed.includes(name.slice(dot + 1).toLowerCase())) return name;
    return (dot > 0 ? name.slice(0, dot) : name) + "." + allowed[0];
  };
  // A single download has no access to a batch's directory. Reserve the
  // isolated bridge during the click, before any queueing or asynchronous work.
  // Stream to a temporary file so a large video need not fit in JS memory.
  const reserveSingle = () => {
    const { port1, port2 } = new MessageChannel();
    const accepted = !document.dispatchEvent(new MessageEvent("tgvdownloader:single", {
      ports: [port2], cancelable: true,
    }));
    const temp = "tgvdownloader-" + crypto.randomUUID() + ".part";
    let root, handle;
    return {
      async open(filename, type) {
        if (!accepted) throw downloadError("bulk.unsupported");
        root = await navigator.storage.getDirectory();
        handle = await root.getFileHandle(temp, { create: true });
        const writer = await handle.createWritable();
        return {
          write: chunk => writer.write(chunk),
          abort: () => writer.abort(),
          async close() {
            await writer.close();
            const file = new Blob([await handle.getFile()], { type });
            await new Promise((resolve, reject) => {
              port1.onmessage = ({ data }) => {
                if (data?.ok) resolve();
                else if (data?.error === "USER_CANCELED") reject(new DOMException("Cancelled", "AbortError"));
                else reject(new Error(data?.error || "Download failed"));
              };
              port1.onmessageerror = () => reject(new Error("Download unavailable"));
              port1.postMessage({ file, filename });
            });
          },
        };
      },
      async dispose() {
        port1.close();
        if (handle) await root.removeEntry(temp).catch(() => {});
      },
    };
  };

  const downloadTasks = new Map();
  const activeDownloads = new Map();
  const downloadQueue = [];
  let runningDownloads = 0;

  const filenameEncoder = new TextEncoder();
  const outputName = (name, n = 1) => {
    const stem = name.replace(/\.[^.]+$/, "").replace(/[\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/[. ]+$/, "").replace(/^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i, "_$1") || "media";
    const extension = name.match(/\.[A-Za-z0-9]{1,5}$/)?.[0] || ".bin";
    const suffix = (n === 1 ? "" : ` (${n})`) + extension;
    // Reserve space for the extension and collision suffix, preserving full
    // Unicode code points instead of imposing an arbitrary character count.
    if (filenameEncoder.encode(stem + suffix).length <= 255) return stem + suffix;
    let result = "", remaining = 255 - suffix.length;
    for (const char of stem) {
      remaining -= filenameEncoder.encode(char).length;
      if (remaining < 0) break;
      result += char;
    }
    return result + suffix;
  };

  // Serialize only name reservation across tabs. Media transfers stay parallel.
  const createOutput = (directory, name, signal) =>
    navigator.locks.request("tgvdownloader.reserve", { signal }, async () => {
      for (let n = 1; ; n++) {
        signal.throwIfAborted();
        const fileName = outputName(name, n);
        try {
          await directory.getFileHandle(fileName);
          continue;
        } catch (error) {
          if (error.name === "TypeMismatchError") continue; // name belongs to a directory
          if (error.name !== "NotFoundError") throw error;
        }
        signal.throwIfAborted();
        const handle = await directory.getFileHandle(fileName, { create: true });
        return { handle, fileName };
      }
    });

  const cancelTask = task => {
    if (task.finished || task.state === "saving") return;
    task.controller.abort(new DOMException("Download cancelled", "AbortError"));
    if (!task.running) {
      finishTask(task, "cancelled");
      task.single?.dispose();
      task.single = null;
    }
  };

  const formatBytes = (bytes) => {
    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), units.length - 1);
    return `${(index ? decimalFormat : integerFormat).format(bytes / (1024 ** index))} ${units[index]}`;
  };
  const updateTaskPanel = () => {
    const panel = document.getElementById("tel-downloader-progress-bar-container");
    if (!panel) return;
    panel.hidden = !panel.querySelector(".tel-task");
    panel.querySelector(".tel-clear").hidden = !panel.querySelector('.tel-task[data-state="completed"]');
    if (panel.hidden) setSettingsOpen(false);
    panel.querySelector(".tel-panel-title").textContent = activeDownloads.size
      ? t("downloadsCount", { count: integerFormat.format(activeDownloads.size) }) : t("downloads");
  };
  const dismissTask = (task) => {
    document.getElementById("tel-downloader-progress-" + task.id)?.remove();
    if (task.finished) downloadTasks.delete(task.id);
    updateTaskPanel();
  };
  const showTask = (task) => {
    const panel = document.getElementById("tel-downloader-progress-bar-container");
    const list = panel.querySelector(".tel-task-list");
    list.hidden = false;
    const toggle = panel.querySelector(".tel-panel-toggle");
    toggle.textContent = t("hide");
    toggle.setAttribute("aria-expanded", "true");
    let card = document.getElementById("tel-downloader-progress-" + task.id);
    if (!card) {
      card = document.createElement("div");
      card.id = "tel-downloader-progress-" + task.id;
      card.className = "tel-task";
      card.tabIndex = -1;
      card.innerHTML = `
        <div class="tel-task-heading"><p class="filename" dir="auto"></p><button type="button" data-action="dismiss">&times;</button></div>
        <span class="tel-task-state" role="status" aria-live="polite"></span>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div></div><p></p></div>
        <p class="tel-task-details"></p><p class="tel-task-error"></p>
        <div class="tel-task-actions"><button type="button" data-action="cancel"></button><button type="button" data-action="retry" hidden></button></div>`;
      card.querySelector('[data-action="dismiss"]').onclick = () => dismissTask(task);
      card.querySelector('[data-action="cancel"]').onclick = () => cancelTask(task);
      const retry = card.querySelector('[data-action="retry"]');
      retry.toggleAttribute("data-single-retry", !task.batch);
      retry.onclick = event => {
        if (!event.isTrusted) return;
        if (activeDownloads.has(task.key)) {
          showTask(activeDownloads.get(task.key)).scrollIntoView({ block: "nearest" });
          return;
        }
        if (task.batch) task.batch.retry(task);
        else {
          dismissTask(task);
          downloadMedia(task.url, task.kind, null, task.source);
        }
      };
      list.append(card);
    }
    renderTask(task);
    return card;
  };
  const renderTask = (task) => {
    const card = document.getElementById("tel-downloader-progress-" + task.id);
    if (!card) return;
    const label = t(task.state);
    if (card.dataset.state !== task.state) {
      card.dataset.state = task.state;
      // Reorder only on transitions, never on every network progress tick.
      const rank = task.state === "completed" ? 3 : task.finished ? 2 : task.state === "queued" ? 1 : 0;
      if (Number(card.dataset.rank) !== rank) {
        card.dataset.rank = rank;
        const list = card.parentElement;
        const next = Array.from(list.children).find(node => Number(node.dataset.rank) > rank);
        if (card.nextElementSibling !== (next || null)) list.insertBefore(card, next || null);
      }
    }
    const title = card.querySelector(".filename");
    title.textContent = task.fileName;
    title.title = task.fileName;
    const state = card.querySelector(".tel-task-state");
    if (state.textContent !== label) state.textContent = label;
    const progress = card.querySelector(".progress");
    progress.setAttribute("aria-label", t("progress"));
    card.querySelector('[data-action="dismiss"]').setAttribute("aria-label", t("dismiss"));
    const percent = task.total ? Math.min(100, Math.floor(task.received * 100 / task.total)) : null;
    progress.classList.toggle("tel-indeterminate", task.state === "downloading" && percent === null);
    if (percent === null) progress.removeAttribute("aria-valuenow");
    else progress.setAttribute("aria-valuenow", percent);
    progress.setAttribute("aria-valuetext", label);
    progress.querySelector("div").style.width = (percent ?? 0) + "%";
    progress.querySelector("p").textContent = task.state === "downloading" && percent !== null ? `${integerFormat.format(percent)}%` : label;
    const speed = task.received / Math.max((performance.now() - task.startedAt) / 1000, 0.1);
    card.querySelector(".tel-task-details").textContent =
      formatBytes(task.received) + (task.total !== null ? ` / ${formatBytes(task.total)}` : "") +
      (task.state === "downloading" && task.received ? ` · ${t("rate", { speed: formatBytes(speed) })}` : "");
    const error = card.querySelector(".tel-task-error");
    error.textContent = formatDownloadError(task.error);
    error.hidden = !task.error;
    const cancel = card.querySelector('[data-action="cancel"]');
    cancel.textContent = t("cancel");
    cancel.hidden = task.finished;
    cancel.disabled = task.state === "saving";
    const retry = card.querySelector('[data-action="retry"]');
    retry.textContent = t("retry");
    retry.hidden = !["failed", "cancelled"].includes(task.state);
    task.renderedAt = performance.now();
    task.renderedBytes = task.received;
    updateTaskPanel();
  };
  const finishTask = (task, state, error) => {
    if (task.finished) return;
    task.finished = true;
    clearTimeout(task.progressTimer);
    task.state = state;
    task.error = error;
    if (activeDownloads.get(task.key) === task) activeDownloads.delete(task.key);
    if (error) logger.error(error, task.fileName);
    renderTask(task);
    if (!document.getElementById("tel-downloader-progress-" + task.id)) downloadTasks.delete(task.id);
    if (state === "completed") task.batch = null;
    updateTaskPanel();
    task.resolve({ state, fileName: task.fileName, received: task.received });
  };
  const retryDelay = (signal, ms) => new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });

  // One streaming first request handles both full responses and range probes.
  // Subsequent windows may finish out of order. Only the head is committed,
  // so even a slow disk or a stalled early part cannot grow the window.
  const transferMedia = async (task, write) => {
    const failure = new AbortController();
    const signal = AbortSignal.any([task.controller.signal, failure.signal]);
    const pending = [];
    let total, mime, etag, step, next;
    const updateProgress = (bytes, size) => {
      task.received += bytes;
      task.total = size;
      if ((!task.renderedBytes && bytes) || performance.now() - task.renderedAt >= 100) {
        renderTask(task);
      } else if (!task.progressTimer) {
        task.progressTimer = setTimeout(() => {
          task.progressTimer = null;
          renderTask(task);
        }, 100);
      }
    };
    const request = async (offset, last, first = false) => {
      // Count each byte at most once, including a partially read retry.
      let highWater = offset;
      const options = {
        signal, last, mime, etag,
        write: first ? write : undefined,
        onName: first ? header => {
          if (!task.source.name) task.source.name = dispositionName(header);
        } : undefined,
        onRange: first ? startWindow : undefined,
        onProgress: (received, size) => {
          if (received > highWater) {
            updateProgress(received - highWater, size);
            highWater = received;
          }
        },
      };
      for (let attempt = 0; ; attempt++) {
        try {
          return await requestSlot(signal, () =>
            fetchMediaPart(task.url, offset, first ? null : total, task.kind, options));
        } catch (error) {
          signal.throwIfAborted();
          // Continuations are buffered. No retry can duplicate a disk write.
          const transient = [429, 502, 503, 504].includes(error.params?.status) ||
            (!first && (error.name === "TimeoutError" || error.name === "TypeError"));
          if (!transient || attempt >= 2) throw error;
          await retryDelay(signal, 250 * 2 ** attempt + Math.random() * 100);
        }
      }
    };
    const block = async (start, last) => {
      const blobs = [];
      // Some Telegram responses are shorter than requested. Fill the gap
      // within this block only, without touching the next worker's range.
      while (start <= last) {
        const part = await request(start, last);
        blobs.push(part.blob);
        start = part.nextOffset;
      }
      return blobs.length === 1 ? blobs[0] : new Blob(blobs, { type: mime });
    };
    const fill = (firstRunning = 0) => {
      const depth = task.kind === "video" ?
        Math.min(limits.parts, Math.ceil(MAX_REQUESTS / Math.max(1, runningDownloads))) : 1;
      while (pending.length + firstRunning < depth && next < total) {
        const start = next;
        next = Math.min(total, start + step);
        pending.push(block(start, next - 1).catch(error => {
          // A later block can fail before we await the head. Propagate its
          // original error and stop the other readers immediately.
          failure.abort(error);
        }));
      }
    };
    function startWindow(length, size, type, tag) {
      total = size;
      mime = type;
      etag = tag;
      step = length;
      next = length;
      fill(1);
    }
    try {
      const first = await request(0, DOWNLOAD_CHUNK_SIZE - 1, true);
      signal.throwIfAborted();
      let committed = first.nextOffset;
      task.total = first.totalSize;
      // A complete HTTP 200 never opens a range window.
      while (committed < first.totalSize) {
        fill();
        const blob = await pending.shift();
        signal.throwIfAborted();
        // Overlap the next request with the current write. The window can
        // hold at most one extra (currently committing) block per file.
        fill();
        await write(blob, mime);
        committed += blob.size;
      }
      if (committed !== first.totalSize || task.received !== committed) {
        throw downloadError("errorIncomplete");
      }
    } catch (error) {
      failure.abort(error);
      await Promise.all(pending);
      throw signal.reason;
    }
  };

  const runTask = async (task) => {
    let writable;
    let output;
    const directory = task.batch?.directory;
    const checkCancelled = () => {
      if (task.controller.signal.aborted) throw task.controller.signal.reason;
    };
    try {
      checkCancelled();
      const source = task.source;
      if (!source.name && source.mid && source.peer && isWebK) {
        try {
          const doc = (await messageWithDocument(window, source.peer, source.mid))?.media.document;
          if (doc && (!source.id || source.id === String(doc.id)) && doc.mime_type?.startsWith(task.kind + "/")) {
            source.name = documentName(doc);
            rememberName(task.url, doc.id, source.name);
          }
        } catch { /* URL metadata and the response remain available. */ }
        checkCancelled();
      }
      task.state = "downloading";
      task.startedAt = performance.now();
      renderTask(task);
      // Defer creating files until the first validated bytes arrive. This
      // also lets the actual response type determine the file extension.
      const write = async (chunk, type) => {
        if (!writable) {
          const name = getDownloadFileName(task.url, type, task.kind, task.source.name);
          if (task.single) {
            task.fileName = outputName(name).replace(/\.svg$/i, ".bin");
            writable = await task.single.open(task.fileName, type);
          } else {
            output = await createOutput(directory, name, task.controller.signal);
            task.fileName = output.fileName;
            checkCancelled();
            writable = await output.handle.createWritable();
          }
        }
        checkCancelled();
        await writable.write(chunk);
      };
      await transferMedia(task, write);
      checkCancelled();
      task.state = "saving";
      renderTask(task);
      await writable.close();
      finishTask(task, "completed");
    } catch (error) {
      if (writable) {
        try { await writable.abort(); } catch { /* Already closed or errored. */ }
      }
      if (output) {
        try {
          // Only discard our own empty placeholder, never a replaced file.
          const current = await directory.getFileHandle(output.fileName);
          if (await current.isSameEntry(output.handle) && (await current.getFile()).size === 0) {
            await directory.removeEntry(output.fileName);
          }
        } catch { /* Permission may have been revoked, or the entry removed. */ }
      }
      if (task.controller.signal.aborted || error.name === "AbortError") finishTask(task, "cancelled");
      else finishTask(task, "failed", error);
    } finally {
      await task.single?.dispose();
      task.single = null;
    }
  };
  const pumpDownloads = () => {
    while (runningDownloads < limits.files && downloadQueue.length) {
      const task = downloadQueue.shift();
      if (task.finished) continue;
      runningDownloads++;
      task.running = true;
      runTask(task).finally(() => {
        task.running = false;
        runningDownloads--;
        pumpDownloads();
      });
    }
  };
  const downloadMedia = (url, kind, batch = null, source = {}) => {
    if (typeof url !== "string" || !url) return Promise.resolve();
    const key = `${kind}:${url}`;
    const existing = activeDownloads.get(key);
    if (existing) {
      const card = showTask(existing);
      card.scrollIntoView({ block: "nearest" });
      card.focus({ preventScroll: true });
      return existing.promise;
    }
    // Keep failed rows available for retry even in a large batch.
    if (downloadTasks.size >= 200) {
      for (const previous of downloadTasks.values()) {
        if (downloadTasks.size < 200) break;
        if (previous.state === "completed") dismissTask(previous);
      }
    }
    const task = {
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      key, url, kind, batch, source: { ...source }, single: batch ? null : reserveSingle(),
      fileName: outputName(getDownloadFileName(url, getMediaMetadata(url)?.mimeType, kind, source.name)),
      state: "preparing", received: 0, total: null, controller: new AbortController(),
      startedAt: performance.now(), renderedAt: 0, finished: false,
    };
    task.promise = new Promise(resolve => { task.resolve = resolve; });
    downloadTasks.set(task.id, task);
    activeDownloads.set(key, task);
    showTask(task);
    task.state = "queued";
    renderTask(task);
    downloadQueue.push(task);
    pumpDownloads();
    return task.promise;
  };
  const downloadElement = (element, kind) => {
    const url = getMediaSource(element);
    if (url) return downloadMedia(url, kind, null, mediaSource(element, url));
  };
  const getMediaSource = (media) =>
    media?.getAttribute("src") ? media.src :
      media?.currentSrc || media?.querySelector("source")?.src;

  const getPinnedMedia = () => {
    const pinned = document.querySelector(".pinned-audio");
    const mid = pinned?.getAttribute("data-mid");
    if (!mid) return null;
    const peer = pinned.getAttribute("data-peer-id");
    const candidates = Array.from(document.querySelectorAll("audio-element")).filter(
      (element) => element.closest(".bubble") && element.getAttribute("data-mid") === mid &&
        (!peer || element.closest("[data-peer-id]")?.getAttribute("data-peer-id") === peer)
    );
    const element = candidates.length === 1 ? candidates[0] :
      candidates.find((candidate) => candidate.audio && !candidate.audio.paused);
    const url = getMediaSource(element?.audio);
    return url ? { url, source: mediaSource(element, url), kind: element.audio.tagName === "AUDIO" ? "audio" : "video" } : null;
  };

  const downloadCurrentWebKMedia = () => {
    // The toolbar can outlive its media node. Resolve both at click time.
    const viewer = document.querySelector(".media-viewer-whole");
    if (!viewer) return;
    const media = viewer.querySelector(".media-viewer-movers .media-viewer-aspecter");
    const video = media?.querySelector("video");
    if (video) downloadElement(video, "video");
    else downloadElement(media?.querySelector("img.thumbnail"), "image");
  };

  logger.info("Initialized");

  const downloadCurrentWebAMedia = () => {
    const media = document.querySelector("#MediaViewer .MediaViewerSlide--active");
    const video = media?.querySelector(".VideoPlayer video");
    if (video) downloadElement(video, "video");
    else downloadElement(media?.querySelector(".MediaViewerContent > div > img"), "image");
  };

  const refreshWebA = () => {
    const story = document.getElementById("StoryViewer");
    if (story) {
      const header = story.querySelector(".GrsJNw3y") || story.querySelector(".DropdownMenu")?.parentNode;
      mountDownload(header, "Button TkphaPyQ tiny translucent-white round tel-download", () => {
        const current = document.getElementById("StoryViewer");
        const video = current?.querySelector("video");
        const images = current?.querySelectorAll("img.PVZ8TOWS");
        if (video) downloadElement(video, "video");
        else downloadElement(images?.[images.length - 1], "image");
      });
    }
    const media = document.querySelector("#MediaViewer .MediaViewerSlide--active");
    const actions = document.querySelector("#MediaViewer .MediaViewerActions");
    if (!media || !actions) return;
    const video = media.querySelector(".VideoPlayer video");
    const image = media.querySelector(".MediaViewerContent > div > img");
    const loading = !getMediaSource(video || image);
    const classes = "Button smaller translucent-white round tel-download";
    mountDownload(actions, classes, downloadCurrentWebAMedia, { loading });
    const controls = media.querySelector(".VideoPlayerControls .buttons");
    if (video && controls) mountDownload(controls, classes, downloadCurrentWebAMedia, {
      loading, after: controls.querySelector(".spacer"), append: true,
    });
  };

  const refreshWebK = () => {
    const pinned = document.querySelector(".pinned-audio .pinned-container-wrapper-utils");
    if (pinned) mountDownload(pinned, "btn-icon _tel_download_button_pinned_container", () => {
      const media = getPinnedMedia();
      if (media) downloadMedia(media.url, media.kind, null, media.source);
    }, { loading: !getPinnedMedia(), append: true });

    const stories = document.getElementById("stories-viewer");
    if (stories) {
      const saveStory = () => {
        const video = stories.querySelector("video.media-video");
        if (video) downloadElement(video, "video");
        else downloadElement(stories.querySelector("img.media-photo"), "image");
      };
      for (const controls of stories.querySelectorAll("[class*='_ViewerStoryHeaderRight'], [class*='_ViewerStoryFooterRight']")) {
        mountDownload(controls, "btn-icon tel-download", saveStory);
      }
    }

    const viewer = document.querySelector(".media-viewer-whole");
    const media = viewer?.querySelector(".media-viewer-movers .media-viewer-aspecter");
    if (!media) return;
    const video = media.querySelector("video");
    const image = media.querySelector("img.thumbnail");
    const loading = !getMediaSource(video || image);
    const toolbar = viewer.querySelector(".media-viewer-topbar .media-viewer-buttons");
    mountDownload(toolbar, "btn-icon tel-download", downloadCurrentWebKMedia, { loading });
    const controls = media.querySelector(".ckin__controls .bottom-controls .right-controls");
    if (video) mountDownload(controls, "btn-icon default__button tel-download", downloadCurrentWebKMedia, { loading });
  };

  const videoURL = src => {
    if (!src || typeof src !== "string") return;
    let url;
    try { url = new URL(src, location.href); } catch { return; }
    if (url.origin !== location.origin || !["https:", "blob:"].includes(url.protocol) ||
        url.username || url.password || /\.m3u8$/i.test(url.pathname)) return;
    return url;
  };
  const ignoredVideo = "[hidden], [aria-hidden=true], .bubbles-remover, .avatar, .Avatar, .media-gif-wrapper, .Sticker, .sticker, .emoji, .custom-emoji, .reply, .Reply, .replies";
  const videoCandidate = (video) => {
    if (video.closest(ignoredVideo)) return;
    const url = videoURL(getMediaSource(video));
    if (!url) return;
    const meta = getMediaMetadata(url.href);
    const source = mediaSource(video, url.href);
    const key = source.id ? "doc:" + source.id : url.href;
    const container = video.closest(".album-item, .bubble, .Message, [data-message-id], .media-viewer-aspecter, .MediaViewerSlide--active");
    const caption = container?.querySelector(".translatable-message, .text-content, .message-text")?.textContent?.trim();
    const duration = Number.isFinite(video.duration) && video.duration > 0
      ? `${Math.floor(video.duration / 60)}:${String(Math.floor(video.duration % 60)).padStart(2, "0")}` : "";
    const details = [duration, Number(meta?.size) > 0 ? formatBytes(Number(meta.size)) : ""].filter(Boolean);
    const name = getDownloadFileName(url.href, meta?.mimeType, "video", source.name);
    return {
      key, url: url.href, source, label: name,
      detail: [caption?.slice(0, 100), ...details].filter(Boolean).join(" · "),
    };
  };

  // The Web K Media grid renders only an image and a duration. Look up
  // exactly those messages in Telegram's existing local cache. No playback,
  // media fetches, history searches or thumbnail URLs are needed.
  const mediaGrid = webK => {
    const sidebar = document.querySelector(webK ? "#column-right" : "#RightColumn");
    if (!sidebar || sidebar.closest('[hidden], [inert], [aria-hidden="true"], .is-hidden')) return;
    if (webK && sidebar.matches(".sidebar-right") && !document.body.classList.contains("is-right-column-shown")) return;
    const selector = webK ? ".search-super-container-media.active" : ".Media[id^=shared-media]";
    for (const el of sidebar.querySelectorAll(selector)) {
      if (el.closest('[hidden], [inert], [aria-hidden="true"], .sidebar-slider-item:not(.active), .is-hidden')) continue;
      const root = webK ? el : el.parentElement;
      const rect = root.getBoundingClientRect();
      if (!root.getClientRects().length || getComputedStyle(root).visibility === "hidden" ||
          rect.left >= innerWidth || rect.right < 0) continue;
      return { root, sidebar };
    }
  };
  const messageWithDocument = async (page, peer, mid) => {
    const proxy = page.apiManagerProxy;
    let message;
    try { message = await proxy?.getMessageByPeer?.(peer, mid); } catch { /* Try the worker cache. */ }
    if (!message?.media?.document) {
      message = await page.rootScope?.managers?.appMessagesManager?.getMessageByPeer?.(peer, mid) || message;
    }
    if (!message || Number(message.peerId) !== peer || Number(message.mid) !== mid) return;
    return message.media?.document ? message : null;
  };
  const kGridCandidate = async (page, entry) => {
    const { peer, mid, duration } = entry;
    const message = await messageWithDocument(page, peer, mid);
    const doc = message?.media?.document;
    if (!doc) return message === null ? null : undefined;
    if ((doc.type && doc.type !== "video") || !doc.mime_type?.startsWith("video/")) return null;
    entry.video = true;
    const cache = entry.direct || await page.apiManagerProxy?.getCacheContext?.(doc);
    const url = videoURL(cache?.url);
    if (!url) return;
    const meta = getMediaMetadata(url.href);
    if (meta?.location?.id != null && String(meta.location.id) !== String(doc.id)) return;
    const source = { name: firstName(documentName(doc), entry.direct?.source.name, documentName(cache)) };
    rememberName(url.href, doc.id, source.name);
    const name = getDownloadFileName(url.href, doc.mime_type, "video", source.name);
    const caption = message.message?.trim().slice(0, 100);
    return {
      key: doc.id != null ? `doc:${doc.id}` : url.href,
      url: url.href, source, label: name,
      detail: [caption, duration, doc.size > 0 && formatBytes(doc.size)].filter(Boolean).join(" · "),
    };
  };

  // Keep only small descriptors when Telegram virtualizes the grid. Limit
  // outstanding cache calls and retry misses when its local mirror catches up.
  const createGallery = (page, webK, root, peer, scope, changed) => {
    const entries = new Map(), ready = new Map();
    const cleared = new Set(), skippedKeys = new Set();
    let stopped = false, dirty = true, timer, workers = 0;
    const queue = [];
    const publish = () => {
      if (stopped || timer) return;
      timer = setTimeout(() => {
        timer = null;
        if (!stopped) changed();
      }, 40);
    };
    const resolve = async () => {
      workers++;
      try {
        while (!stopped && queue.length) {
          const entry = queue.shift();
          let candidate;
          try {
            entry.lookup = kGridCandidate(page, entry);
            candidate = await entry.lookup;
          } catch { /* The Telegram tab or its message mirror may be loading. */ }
          entry.lookup = null;
          if (stopped) return;
          if (entries.get(entry.mid) !== entry) continue; // Cleared while resolving.
          candidate ||= entry.direct;
          entry.direct = null;
          if (!entry.candidate && candidate) {
            entry.candidate = candidate;
            if (!skippedKeys.has(candidate.key)) ready.set(candidate.key, candidate);
            publish();
          } else if (!entry.candidate && entry.attempt < 4) {
            entry.retryAt = Date.now() + 1000 * 2 ** (entry.attempt - 1);
          }
        }
      } finally { workers--; }
    };
    const schedule = entry => {
      entry.attempt++;
      entry.retryAt = 0;
      queue.push(entry);
    };
    const scan = () => {
      if (dirty) {
        dirty = false;
        const tiles = root.querySelectorAll(webK ? ".grid-item[data-mid][data-peer-id]" : ".Media[id^=shared-media]");
        for (const tile of tiles) {
          if (tile.closest('[hidden], [aria-hidden="true"], .media-gif-wrapper, .search-super-ghost')) continue;
          const video = tile.querySelector("video");
          const duration = tile.querySelector(webK ? ".video-time" : ".video-duration")?.textContent.trim();
          if ((!duration && !video) || /gif/i.test(duration || "")) continue;
          const mid = Number(tile.dataset.mid);
          if (webK && (Number(tile.dataset.peerId) !== peer || !Number.isSafeInteger(mid) || !mid)) continue;
          const id = webK ? mid : tile.id;
          if (cleared.has(id)) continue;
          let entry = entries.get(id);
          if (entry?.candidate) continue;
          const direct = video && videoCandidate(video);
          if (!entry) {
            entry = { peer, mid, duration, attempt: 0 };
            entries.set(id, entry);
          }
          if (direct && webK && !entry.attempt) {
            // A playable stream can still have a numeric transport name.
            // Prefer the Telegram document's filename, retaining the stream as fallback.
            entry.direct = direct;
            schedule(entry);
          } else if (direct && !entry.direct) {
            entry.candidate = direct;
            if (!skippedKeys.has(direct.key)) ready.set(direct.key, direct);
          } else if (webK && !entry.attempt) schedule(entry);
        }
      }
      const now = Date.now();
      for (const entry of entries.values()) {
        if (!entry.candidate && entry.retryAt && now >= entry.retryAt) schedule(entry);
      }
      while (workers < 6 && queue.length) void resolve();
    };
    const observer = new MutationObserver(() => {
      dirty = true;
      publish();
    });
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["data-mid", "data-peer-id", "src", "hidden", "aria-hidden", "id"] });
    return {
      root, peer, scope, entries, ready, scan, skippedKeys,
      get hasCleared() { return cleared.size > 0 || skippedKeys.size > 0; },
      clear() {
        for (const id of entries.keys()) cleared.add(id);
        for (const key of ready.keys()) skippedKeys.add(key);
        queue.length = 0;
        entries.clear();
        ready.clear();
      },
      rescan() {
        cleared.clear();
        skippedKeys.clear();
        dirty = true;
      },
      stop() {
        stopped = true;
        clearTimeout(timer);
        observer.disconnect();
        queue.length = 0;
        entries.clear();
        ready.clear();
      },
    };
  };

  // Telegram has independent selections in the chat and in the Media sidebar.
  // A group and its individual children may all be marked at the same time.
  const chatItem = ".bubble, .album-item, .grouped-item, .Message, [data-message-id], .album-item-select-wrapper";
  const gridItem = ".grid-item[data-mid], .Media[id^=shared-media]";
  const selectionMark = ".is-selected, [aria-selected=true], [aria-checked=true]";
  const selectionField = ".checkbox-field > input[type=checkbox], .checkbox-field > .checkbox-field-input";
  const selectionHidden = "[hidden], [inert], [aria-hidden=true], .is-hidden, .bubbles-remover, .search-super-ghost, .reply, .Reply";
  const selectedNodes = (root, selector) => {
    const nodes = new Set();
    for (const mark of root.querySelectorAll(`${selectionMark}, :is(${selectionField}):checked`)) {
      const node = mark.matches(selectionField) ? mark.parentElement.parentElement : mark;
      if (!node?.matches(selector) || node.closest(selectionHidden)) continue;
      // Web K leaves is-selected in place during the deselection animation.
      const field = node.querySelector(":scope > .checkbox-field > input");
      if (field ? !field.checked : node.matches(".backwards, [aria-selected=false], [aria-checked=false]")) continue;
      nodes.add(node);
    }
    for (const node of [...nodes]) {
      if (!node.matches(".bubble, .Message")) continue;
      const children = node.querySelectorAll(".album-item, .grouped-item");
      if (!children.length) continue;
      nodes.delete(node);
      if (![...nodes].some(child => node.contains(child))) {
        for (const child of children) if (!child.closest(selectionHidden)) nodes.add(child);
      }
    }
    return nodes;
  };

  const readTelegramSelection = (webK, root, gallery, previous) => {
    if (!root || root.closest(selectionHidden)) return;
    const nodes = selectedNodes(root, gallery ? gridItem : chatItem);
    const chat = webK && window.appImManager?.chat;
    const owner = gallery ? chat?.sharedMediaTab?.searchSuper : chat;
    // Where Telegram exposes its selection, include messages scrolled out of
    // the DOM. Never borrow the selection from another chat or a hidden tab.
    const mids = owner?.container?.contains?.(root) && owner.selection?.selectedMids;
    const prior = previous?.root === root && previous.gallery === gallery ? previous.entries : null;
    if (!nodes.size && !mids?.size && !prior) return;
    const peer = gallery?.peer || Number(chat?.peerId || root.closest("[data-peer-id]")?.dataset.peerId ||
      root.querySelector(".bubble[data-peer-id]")?.dataset.peerId) || null;
    const ids = mids instanceof Map && peer ? new Set(mids.get(peer)) : null;
    const entries = new Map();
    const add = (key, data) => {
      const old = prior?.get(key);
      if (old && !data.candidate && old.peer === data.peer) {
        if (!old.excluded) old.video ||= data.video;
        entries.set(key, old);
      } else entries.set(key, data);
    };
    for (const node of nodes) {
      const mid = Number(node.dataset.mid);
      const channel = Number(node.closest("[data-peer-id]")?.dataset.peerId) || peer;
      if (gallery && webK && channel !== peer) continue;
      if (ids && mid && (channel !== peer || !ids.delete(mid))) continue;
      const duration = node.querySelector(".video-time, .video-duration, .message-media-duration");
      const time = duration && !duration.closest(ignoredVideo) && duration.textContent.trim();
      if (/gif/i.test(time || "") || node.closest(".media-gif-wrapper, .is-gif, .is-sticker, .sticker, .Sticker")) continue;
      const cached = gallery?.entries.get(webK ? mid : node.id)?.candidate;
      const key = webK && channel && mid ? `${channel}:${mid}` : null;
      if (cached) {
        add(key || cached.key, { peer: channel, mid, candidate: cached });
        continue;
      }
      const videos = [...node.querySelectorAll("video")].filter(video => !video.closest(ignoredVideo));
      const direct = videos.map(videoCandidate).filter(Boolean);
      if (direct.length) {
        for (const candidate of direct) add((direct.length === 1 && key) || candidate.key, { peer: channel, mid, candidate });
      } else if (key && Number.isSafeInteger(mid) && Number.isSafeInteger(channel)) {
        const video = !!(time || videos.length || node.matches(".is-video"));
        if (!video && (gallery || node.matches(".is-photo"))) continue;
        add(key, { peer: channel, mid, video });
      } else if (time || videos.length) {
        add(node.id || node, { video: true });
      }
    }
    if (ids) {
      for (const mid of ids) {
        const key = `${peer}:${mid}`;
        if (!Number.isSafeInteger(mid) || entries.has(key)) continue;
        const entry = gallery?.entries.get(mid);
        add(key, { peer, mid, candidate: entry?.candidate, video: !!entry });
      }
    } else if (webK && prior && root.closest(".is-selecting:not(.backwards)")) {
      // DOM-only builds recycle rows. Keep only absent rows while selection
      // mode lasts. A mounted, unchecked row explicitly removes its video.
      const visible = new Set([...root.querySelectorAll("[data-mid]")].map(n => Number(n.dataset.mid)));
      for (const [key, item] of prior) {
        if (item.mid && item.peer === peer && !visible.has(item.mid)) entries.set(key, item);
      }
    }
    if (entries.size) return { root, gallery, entries, peer };
  };

  const selectedVideos = entries => {
    const videos = new Map();
    for (const [id, item] of entries || []) {
      if (item.candidate || item.video) videos.set(item.candidate?.key || id, item.candidate);
    }
    return [...videos.values()];
  };

  // Resolve thumbnail-only messages in the same cache used by the gallery.
  // Share in-flight lookups and discard superseded selections while scrolling.
  const resolveSelection = (selection, current, changed) => {
    const queue = [...selection.entries.values()].filter(item =>
      item.mid && item.peer && !item.candidate && !item.excluded && (!item.retryAt || item.retryAt <= Date.now()));
    if (!queue.length) return;
    const work = async () => {
      while (queue.length && current() === selection) {
        const item = queue.shift();
        if (!item.lookup) {
          const lookup = selection.gallery?.entries.get(item.mid)?.lookup || kGridCandidate(window, item);
          const wasVideo = item.video;
          item.lookup = lookup.catch(() => undefined).then(candidate => {
            item.lookup = null;
            item.excluded = candidate === null;
            if (item.excluded) item.video = false;
            if (candidate) item.candidate = candidate;
            else item.retryAt = Date.now() + 2000;
            if (candidate || wasVideo !== item.video) changed();
          });
        }
        await item.lookup;
      }
    };
    return Promise.all(Array.from({ length: Math.min(queue.length, 6) }, work));
  };

  // Both selectors control the same queue, including individual downloads.
  const limitControls = [];
  const addLimits = container => {
    for (const key of Object.keys(limits)) {
      const label = document.createElement("label");
      const title = document.createElement("span");
      const select = document.createElement("select");
      select.dataset.limit = key;
      for (let i = 1; i <= maximum[key]; i++) select.add(new Option(i, i));
      select.value = String(limits[key]);
      select.onchange = () => {
        const n = Number(select.value);
        if (!Number.isInteger(n) || n < 1 || n > maximum[key]) return;
        limits[key] = n;
        for (const entry of limitControls) {
          if (entry.key === key) entry.select.value = select.value;
        }
        try { localStorage.setItem(settingKey(key), select.value); } catch { /* In memory only. */ }
        pumpDownloads();
      };
      label.append(title, select);
      container.append(label);
      limitControls.push({ key, select, title });
    }
  };

  const createBulkPanel = webK => {
    const host = document.createElement("section");
    host.id = "tel-bulk";
    host.dataset.tgvdownloader = "true";
    host.dir = "ltr";
    host.hidden = true;
    host.innerHTML = `
      <button type="button" class="batch-open" aria-expanded="false" aria-controls="tel-bulk-picker">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
          <path d="M3 3h11M3 8h8M3 13h5M16 6v11m-4-4 4 4 4-4M3 18v3h18v-3"/>
        </svg><span class="batch-label"></span><span class="batch-badge" hidden></span>
      </button>
      <p class="selection-error" role="alert" hidden></p>
      <div id="tel-bulk-picker" hidden>
        <header><strong data-i18n="title"></strong><button type="button" class="batch-close">×</button></header>
        <div class="batch-choose">
          <p class="batch-hint"></p>
          <div class="batch-summary">
            <label><input type="checkbox" class="batch-all" checked> <span data-i18n="all"></span></label>
            <span class="batch-count"></span>
          </div>
          <div class="batch-list"></div>
          <p class="batch-empty" data-i18n="empty"></p>
          <div class="tel-limits"></div>
          <p class="batch-error" role="alert" hidden></p>
          <div class="batch-actions">
            <button type="button" class="batch-clear"></button>
            <button type="button" class="batch-folder" data-i18n="folder"></button>
          </div>
        </div>
        <div class="batch-progress" hidden>
          <progress></progress>
          <div class="batch-summary">
            <strong class="batch-done"></strong>
            <button type="button" class="batch-stop" data-i18n="stop"></button>
          </div>
          <p aria-live="polite" class="batch-result"></p>
        </div>
      </div>`;
    const el = selector => host.querySelector(selector);
    addLimits(el(".tel-limits"));
    const open = el(".batch-open"), picker = el("#tel-bulk-picker"), list = el(".batch-list");
    const all = el(".batch-all"), folder = el(".batch-folder");
    const stop = el(".batch-stop"), close = el(".batch-close"), error = el(".batch-choose .batch-error");
    const label = el(".batch-label"), selectionError = el(".selection-error");
    const clear = el(".batch-clear");
    const items = new Map(), clearedChat = new Set();
    let clearedScope, clearedRoot;
    const badge = el(".batch-badge"), hint = el(".batch-hint");
    let gallery, telegram, selectionTimer;
    let collecting = false, choosing = false, batch = null, scope, chatRoot;
    let checkNewItems = true;
    const selected = () => Array.from(items.values()).filter(item => item.check.checked);
    const text = (key, params) => t("bulk." + key, params);
    const canRescan = () => !items.size && (gallery ? !gallery.entries.size && gallery.hasCleared : clearedChat.size > 0);
    const updateGalleryLabel = () => {
      const videos = selectedVideos(telegram?.entries);
      const count = videos.length;
      const found = count || gallery?.entries.size || 0;
      const summary = count ? text("downloadSelected") :
        gallery ? text("gallery", { found, ready: gallery.ready.size }) : text("hint");
      const title = text(count ? "downloadSelected" : "title");
      if (label.textContent !== title) label.textContent = title;
      if (open.dataset.selected !== String(count)) {
        open.dataset.selected = String(count);
        selectionError.hidden = true;
      }
      badge.hidden = !gallery && !count;
      const ready = String(count ? videos.filter(Boolean).length : gallery?.ready.size || 0);
      if (badge.dataset.ready !== ready) badge.dataset.ready = ready;
      if (badge.textContent !== String(found)) badge.textContent = String(found);
      if (hint.textContent !== summary) hint.textContent = summary;
      if (open.title !== summary) open.title = summary;
    };
    const render = () => {
      const total = items.size, chosen = selected().length;
      const inProgress = batch && batch.done < batch.total;
      picker.hidden = !collecting && !batch;
      open.hidden = !picker.hidden;
      open.disabled = choosing;
      if (open.hidden) selectionError.hidden = true;
      open.setAttribute("aria-expanded", String(!picker.hidden));
      close.disabled = Boolean(inProgress || choosing);
      close.hidden = Boolean(inProgress);
      el(".batch-choose").hidden = !!batch;
      el(".batch-progress").hidden = !batch;
      if (batch) {
        el("progress").max = batch.total;
        el("progress").value = batch.done;
        el(".batch-done").textContent = `${batch.done} / ${batch.total}`;
        el(".batch-result").textContent = text("results", batch) +
          (batch.skipped ? " · " + text("skipped", batch) : "");
        stop.hidden = !inProgress;
        return;
      }
      el(".batch-count").textContent = choosing ? text("waiting") : text("count", { chosen, total });
      el(".batch-empty").hidden = total > 0;
      all.checked = total > 0 && chosen === total;
      all.indeterminate = chosen > 0 && chosen < total;
      all.disabled = !total || choosing;
      el(".tel-limits").inert = choosing;
      folder.disabled = !chosen || choosing;
      clear.textContent = text(canRescan() ? "rescan" : "clear");
      clear.disabled = choosing || (!total && !gallery?.entries.size && !canRescan());
      list.inert = choosing;
    };
    const localize = () => {
      host.lang = uiLanguage;
      host.setAttribute("aria-label", text("title"));
      close.setAttribute("aria-label", text("close"));
      el("progress").setAttribute("aria-label", t("progress"));
      updateGalleryLabel();
      host.querySelectorAll("[data-i18n]").forEach(node => {
        node.textContent = text(node.dataset.i18n);
      });
      render();
    };
    const clearItems = () => {
      checkNewItems = true;
      items.clear();
      list.replaceChildren();
      error.hidden = true;
    };
    const reset = () => {
      collecting = false;
      clearItems();
      batch = null;
      stop.disabled = false;
      render();
    };
    const collect = candidate => {
      if (!candidate || (!gallery && clearedChat.has(candidate.key))) return;
      const previous = items.get(candidate.key);
      if (previous) {
        previous.url = candidate.url;
        if (candidate.source?.name || !previous.source) previous.source = candidate.source;
        if (!previous.detail.textContent && candidate.detail) previous.detail.textContent = candidate.detail;
        return;
      }
      const row = document.createElement("div");
      row.className = "batch-row";
      row.innerHTML = `<input type="checkbox"><span class="batch-index"></span>
        <span class="batch-name"><b dir="auto"></b><small dir="auto"></small></span>`;
      const check = row.querySelector("input");
      check.setAttribute("aria-label", candidate.label);
      check.checked = checkNewItems;
      check.onchange = () => {
        checkNewItems = false;
        render();
      };
      row.querySelector(".batch-index").textContent = String(items.size + 1).padStart(2, "0");
      row.querySelector("b").textContent = candidate.label;
      row.title = candidate.label;
      const detail = row.querySelector("small");
      detail.textContent = candidate.detail;
      items.set(candidate.key, { check, detail, url: candidate.url, source: candidate.source });
      list.appendChild(row);
    };
    const currentScope = () => location.pathname + location.search + location.hash.split("?")[0];
    const selectionChanged = () => {
      if (!selectionTimer) selectionTimer = setTimeout(() => {
        selectionTimer = null;
        scan();
      }, 40);
    };
    const scan = () => {
      if (batch || choosing) return;
      const root = webK
        ? document.querySelector("#column-center .chat.active .bubbles-inner:not(.bubbles-remover), .chat.active .bubbles-inner:not(.bubbles-remover)") ||
          document.querySelector(".bubbles-inner:not(.bubbles-remover), #column-center .bubbles, .bubble[data-mid]")?.closest(".bubbles-inner, .bubbles, .chat, #column-center")
        : document.querySelector("#MiddleColumn .MessageList, #MiddleColumn .messages-container") ||
          document.querySelector("#MiddleColumn, .MessageList");
      const viewer = document.querySelector(webK ? ".media-viewer-whole" : "#MediaViewer .MediaViewerSlide--active");
      if (clearedChat.size && (clearedScope !== currentScope() || (clearedRoot && root && clearedRoot !== root))) {
        clearedChat.clear();
        clearedRoot = null;
      }
      const grid = mediaGrid(webK);
      const peer = webK && grid ? Number(grid.root.querySelector(".grid-item[data-peer-id]")?.dataset.peerId) : null;
      const validGrid = grid && (!webK || (peer && Number.isSafeInteger(peer)));
      if (gallery && (!validGrid || gallery.root !== grid.root || gallery.peer !== peer || gallery.scope !== currentScope())) {
        gallery.stop();
        gallery = null;
        stack.style.removeProperty("right");
        if (collecting) { clearItems(); render(); }
      }
      if (validGrid && !gallery) {
        gallery = createGallery(window, webK, grid.root, peer, currentScope(), scan);
        if (collecting) { clearItems(); render(); }
      }
      if (gallery) {
        const edge = grid.sidebar.getBoundingClientRect().left;
        const right = edge >= 390 ? Math.round(innerWidth - edge) + 12 + "px" : "";
        if (stack.style.right !== right) stack.style.right = right;
        gallery.scan();
        // Web A can omit the source from its thumbnails. Preserve the existing
        // viewer workflow there, without clicking thumbnails on the user's behalf.
        if (collecting && viewer && !webK) {
          for (const video of viewer.querySelectorAll(webK ? ".media-viewer-aspecter video" : ".VideoPlayer video")) {
            const candidate = videoCandidate(video);
            if (candidate && !gallery.skippedKeys.has(candidate.key) && !gallery.ready.has(candidate.key)) gallery.ready.set(candidate.key, candidate);
          }
        }
      }
      const prior = telegram?.scope === currentScope() ? telegram : null;
      telegram = (gallery && readTelegramSelection(webK, gallery.root, gallery, prior)) ||
        readTelegramSelection(webK, root, null, prior);
      if (telegram) {
        telegram.scope = currentScope();
        telegram.pending = resolveSelection(telegram, () => telegram, selectionChanged);
      }
      const priorFound = badge.textContent;
      updateGalleryLabel();
      if (collecting && Number(open.dataset.selected)) reset();
      if (collecting && priorFound !== badge.textContent) render();
      host.hidden = !root && !viewer && !collecting && !gallery;
      if (!collecting) return;
      if (scope !== currentScope() || (!gallery && chatRoot && root && root !== chatRoot)) {
        reset();
        return;
      }
      chatRoot ||= root;
      const before = items.size;
      if (gallery) {
        if (gallery.ready.size !== before) {
          for (const candidate of gallery.ready.values()) {
            if (!items.has(candidate.key)) collect(candidate);
          }
          render();
        }
        return;
      }
      for (const video of root?.querySelectorAll(webK
        ? ".bubble video, .album-item video"
        : ".Message video, [data-message-id] video") || []) collect(videoCandidate(video));
      for (const video of viewer?.querySelectorAll(webK ? ".media-viewer-aspecter video" : ".VideoPlayer video") || []) {
        collect(videoCandidate(video));
      }
      if (items.size !== before) render();
    };
    const start = async (event, native = null) => {
      if (!event.isTrusted || choosing || batch) return;
      const previousGallery = gallery;
      if (!native) {
        if (!collecting || scope !== currentScope()) return;
        scan();
        if (!collecting || gallery !== previousGallery) return;
      }
      // Capture the clicked selection before opening the OS dialog. Keep
      // showDirectoryPicker in the trusted click, even for a single video.
      let selection = native ? selectedVideos(native.entries) : selected();
      if (!selection.length) return;
      const alert = native ? selectionError : error;
      alert.hidden = true;
      let directory, timeout;
      choosing = true;
      render();
      try {
        if (typeof window.showDirectoryPicker !== "function") throw downloadError("bulk.unsupported");
        directory = await window.showDirectoryPicker({ mode: "readwrite", id: "tgvdownloader" });
        if (native) {
          if (native.pending) await Promise.race([native.pending, new Promise((_, reject) => {
            timeout = setTimeout(() => reject(downloadError("bulk.notReady")), 5000);
          })]);
          selection = selectedVideos(native.entries);
          if (!selection.length || selection.includes(undefined)) throw downloadError("bulk.notReady");
        }
      } catch (reason) {
        if (reason.name !== "AbortError") {
          alert.textContent = formatDownloadError(reason);
          alert.hidden = false;
        }
        return;
      } finally {
        clearTimeout(timeout);
        choosing = false;
        render();
        scan();
      }
      if (!directory || gallery !== previousGallery) return;
      if (native) {
        if (native.scope !== currentScope() || native.root !== telegram?.root || native.peer !== telegram.peer) return;
      } else if (!collecting || scope !== currentScope()) return;
      selection = selection.map(({ url, source }) => ({ url, source }));
      telegram = null;
      const run = batch = {
        directory, total: selection.length, done: 0, ok: 0, failed: 0, cancelled: 0, skipped: 0,
        cursor: 0, stopping: false,
      };
      collecting = false;
      gallery?.stop();
      gallery = null;
      stack.style.removeProperty("right");
      items.clear();
      list.replaceChildren();
      render();
      const results = { completed: "ok", failed: "failed", cancelled: "cancelled" };
      const record = state => {
        if (state) run[results[state]]++;
        else run.skipped++;
        run.done++;
        if (run.done === run.total && !run.failed && !run.cancelled) run.directory = null;
        if (batch === run) render();
      };
      run.retry = async task => {
        if (run.stopping && run.done < run.total) return;
        if (run.done === run.total) {
          run.stopping = false;
          if (batch === run) stop.disabled = false;
        }
        dismissTask(task);
        run[results[task.state]]--;
        run.done--;
        if (batch === run) render();
        const result = await downloadMedia(task.url, task.kind, run, task.source);
        record(result.state);
      };
      // Large selections keep a compact URL queue instead of constructing a
      // promise, controller and live progress card for every queued video.
      const existing = new Set(activeDownloads.keys());
      const consume = async () => {
        while (!run.stopping && run.cursor < selection.length) {
          const i = run.cursor++;
          const { url, source } = selection[i];
          const key = `video:${url}`;
          if (existing.has(key) || activeDownloads.has(key)) record();
          else record((await downloadMedia(url, "video", run, source)).state);
        }
      };
      await Promise.all(Array.from({ length: Math.min(run.total, maximum.files + 2) }, consume));
    };
    open.onclick = event => {
      if (batch || choosing || collecting) return;
      const wasSelected = Number(open.dataset.selected);
      scan();
      if (Number(open.dataset.selected)) return start(event, telegram);
      if (wasSelected) return;
      scope = currentScope();
      chatRoot = null;
      collecting = true;
      scan();
      render();
    };
    clear.onclick = () => {
      if (choosing || batch || !collecting) return;
      if (canRescan()) {
        if (gallery) gallery.rescan();
        else clearedChat.clear();
      } else if (gallery) {
        gallery.clear();
      } else {
        clearedScope = scope;
        clearedRoot = chatRoot;
        for (const key of items.keys()) clearedChat.add(key);
      }
      clearItems();
      scan();
      render();
    };
    all.onchange = () => {
      checkNewItems = all.checked;
      items.forEach(item => { item.check.checked = all.checked; });
      render();
    };
    close.onclick = () => {
      reset();
      scan();
    };
    folder.onclick = event => start(event);
    stop.onclick = () => {
      if (!batch || batch.stopping) return;
      batch.stopping = true;
      stop.disabled = true;
      const unstarted = batch.total - batch.cursor;
      batch.done += unstarted;
      batch.cancelled += unstarted;
      for (const task of activeDownloads.values()) {
        if (task.batch === batch) cancelTask(task);
      }
      render();
    };
    stack.appendChild(host);
    localize();
    return { scan, localize, get collecting() { return collecting; } };
  };

  // Keep the batch summary above the downloads as the list grows or collapses.
  const stack = document.createElement("div");
  stack.id = "tel-download-stack";
  stack.dir = "ltr";
  const panel = document.createElement("section");
  panel.id = "tel-downloader-progress-bar-container";
  panel.dir = "ltr";
  panel.hidden = true;
  panel.innerHTML = `
    <div class="tel-panel-heading">
      <strong class="tel-panel-title"></strong>
      <div class="tel-panel-tools">
        <button type="button" class="tel-clear" hidden></button>
        <button class="tel-settings-toggle" type="button" aria-expanded="false" aria-controls="tel-download-settings">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 2h4l.6 3 2 1.2 2.9-.9 2 3.4-2.3 2v2.6l2.3 2-2 3.4-2.9-.9-2 1.2L14 22h-4l-.6-3-2-1.2-2.9.9-2-3.4 2.3-2v-2.6l-2.3-2 2-3.4 2.9.9 2-1.2Z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button class="tel-panel-toggle" type="button" aria-expanded="true" aria-controls="tel-task-list"></button>
      </div>
    </div>
    <div id="tel-download-settings" hidden>
      <div class="tel-limits"></div>
    </div>
    <div id="tel-task-list" class="tel-task-list"></div>`;
  const settings = panel.querySelector("#tel-download-settings");
  addLimits(settings.querySelector(".tel-limits"));
  panel.querySelector(".tel-clear").onclick = () => {
    for (const task of downloadTasks.values()) {
      if (task.state === "completed") dismissTask(task);
    }
  };
  const settingsToggle = panel.querySelector(".tel-settings-toggle");
  const setSettingsOpen = (open) => {
    const returnFocus = !open && settings.contains(document.activeElement);
    settings.hidden = !open;
    settingsToggle.setAttribute("aria-expanded", String(open));
    if (open) settings.querySelector('[data-limit="files"]').focus();
    else if (returnFocus && !panel.hidden) settingsToggle.focus();
  };
  settingsToggle.onclick = () => setSettingsOpen(settings.hidden);
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape" && !settings.hidden) {
      event.preventDefault();
      event.stopPropagation();
      setSettingsOpen(false);
    }
  });
  // Wait for the click: closing settings moves this bottom-anchored panel,
  // which must not move a control between pointer-down and pointer-up.
  document.addEventListener("click", event => {
    if (!settings.hidden && !settings.contains(event.target) && !settingsToggle.contains(event.target)) {
      setSettingsOpen(false);
    }
  });
  const isWebK = location.hostname === "webk.telegram.org" || location.pathname.startsWith("/k/");
  const isWebA = location.hostname === "webz.telegram.org" || location.pathname.startsWith("/a/");
  const bulk = (isWebK || isWebA) ? createBulkPanel(isWebK) : null;
  const refreshLanguage = () => {
    uiLanguage = resolveLanguage();
    integerFormat = new Intl.NumberFormat(uiLanguage, { maximumFractionDigits: 0 });
    decimalFormat = new Intl.NumberFormat(uiLanguage, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    panel.lang = uiLanguage;
    bulk?.localize();
    const clearSaved = panel.querySelector(".tel-clear");
    clearSaved.textContent = t("bulk.clear");
    clearSaved.title = t("bulk.history");
    clearSaved.setAttribute("aria-label", clearSaved.title);
    for (const { title, key } of limitControls) title.textContent = t("bulk." + key);
    panel.setAttribute("aria-label", t("mediaDownloads"));
    settingsToggle.title = t("settings");
    settingsToggle.setAttribute("aria-label", t("settings"));
    panel.querySelector(".tel-panel-toggle").textContent = t(panel.querySelector(".tel-task-list").hidden ? "show" : "hide");
    for (const task of downloadTasks.values()) renderTask(task);
    updateTaskPanel();
    document.querySelectorAll("button.tel-download, button._tel_download_button_pinned_container").forEach(button => {
      localizeDownloadButton(button, button.disabled);
    });
  };
  window.addEventListener("languagechange", refreshLanguage);
  panel.querySelector(".tel-panel-toggle").onclick = () => {
    const list = panel.querySelector(".tel-task-list");
    list.hidden = !list.hidden;
    if (list.hidden) setSettingsOpen(false);
    const toggle = panel.querySelector(".tel-panel-toggle");
    toggle.textContent = t(list.hidden ? "show" : "hide");
    toggle.setAttribute("aria-expanded", String(!list.hidden));
  };
  const style = document.createElement("style");
  style.textContent = `
    button[data-tgvdownload] ~ button[data-tgv-replaced] { display: none !important; }
    button[data-tgvdownload] {
      display: inline-flex !important; align-items: center; justify-content: center;
      flex: 0 0 auto; min-width: 32px; min-height: 32px; padding: 3px;
      color: white; cursor: pointer; box-sizing: border-box;
    }
    button[data-tgvdownload]:disabled { opacity: .54; cursor: wait; }
    button[data-tgvdownload] .tel-download-icon {
      display: inline-flex; align-items: center; justify-content: center; pointer-events: none;
      width: 26px; height: 26px; border-radius: 8px; background: linear-gradient(145deg,#15bad8,#1046c5);
      box-shadow: 0 0 0 1px #ffffff70, 0 1px 4px #0018404d;
    }
    button[data-tgvdownload] .tel-download-icon svg { width: 26px; height: 26px; display: block; }
    button[data-tgvdownload]:hover .tel-download-icon { filter: brightness(1.16); }
    button[data-tgvdownload]:focus-visible { outline: 2px solid #57d0ff; outline-offset: 1px; }
    #tel-download-stack {
      --tel-bottom: max(12px, env(safe-area-inset-bottom));
      --tel-height: calc(100dvh - max(12px, env(safe-area-inset-top)) - var(--tel-bottom));
      position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: var(--tel-bottom);
      width: min(340px, calc(100vw - 24px)); max-height: var(--tel-height); z-index: 2147483647;
      display: flex; flex-direction: column; align-items: flex-end; gap: 8px; pointer-events: none;
    }
    /* Leave the launcher beside the chat until there is a download to show. */
    #tel-download-stack:has(> #tel-downloader-progress-bar-container[hidden]):has(.batch-progress[hidden]) {
      top: max(70px, env(safe-area-inset-top)); bottom: auto; width: min(356px, calc(100vw - 24px));
      max-height: calc(100dvh - max(70px, env(safe-area-inset-top)) - var(--tel-bottom));
    }
    #tel-downloader-progress-bar-container, #tel-bulk {
      --tel-bg: #fff; --tel-fg: #202b36; --tel-muted: #556472; --tel-line: #d9e1e8;
      --tel-track: #e9eef3; --tel-accent: #1967b3; --tel-error: #b42318;
      box-sizing: border-box; width: 100%; min-height: 0; pointer-events: auto;
      background: var(--tel-bg); color: var(--tel-fg); border: 1px solid var(--tel-line); border-radius: 12px;
      box-shadow: 0 6px 28px #0003; font: 13px/1.4 system-ui, sans-serif; overflow: hidden;
      display: flex; flex-direction: column; text-align: start;
    }
    html.night #tel-downloader-progress-bar-container, html.theme-dark #tel-downloader-progress-bar-container,
    html.night #tel-bulk, html.theme-dark #tel-bulk {
      --tel-bg: #202a35; --tel-fg: #f2f5f8; --tel-muted: #b0bdca; --tel-line: #455361;
      --tel-track: #394754; --tel-accent: #73b7ff; --tel-error: #ff9f97;
    }
    #tel-downloader-progress-bar-container [hidden], #tel-downloader-progress-bar-container[hidden],
    #tel-bulk [hidden], #tel-bulk[hidden] { display: none !important; }
    #tel-bulk { flex: none; max-height: inherit; border: 0; border-radius: 12px; }
    #tel-bulk:has(> .batch-open:not([hidden])) { width: auto; max-width: 100%; border-radius: 16px; }
    #tel-bulk:has(+ #tel-downloader-progress-bar-container:not([hidden])) {
      max-height: max(110px, calc(var(--tel-height) - 144px));
    }
    #tel-bulk * { box-sizing: border-box; }
    #tel-bulk button {
      background: transparent; color: var(--tel-accent); font: inherit; font-weight: 600;
      min-height: 34px; padding: 6px 10px; border: 0; border-radius: 10px; cursor: pointer;
    }
    #tel-bulk button:focus-visible, #tel-bulk input:focus-visible { outline: 2px solid var(--tel-accent); outline-offset: -2px; }
    #tel-bulk button:hover { background: var(--tel-track); }
    #tel-bulk button:disabled { opacity: .5; cursor: default; }
    #tel-bulk button.batch-folder, #tel-bulk button.batch-open {
      background: #1466b0; color: #fff !important; -webkit-text-fill-color: currentColor !important;
    }
    #tel-bulk button.batch-folder { font-weight: 700; opacity: 1; }
    #tel-bulk button.batch-folder:disabled {
      background: #596b7d; color: #edf2f7 !important; cursor: not-allowed;
    }
    #tel-bulk button.batch-folder:enabled:hover, #tel-bulk button.batch-open:enabled:hover { background: #105795; }
    #tel-bulk button.batch-open { display: flex; align-items: center; gap: 7px; padding: 9px 14px; }
    #tel-bulk .batch-badge {
      min-width: 22px; padding: 1px 6px; border-radius: 10px; font-size: 12px;
      background: #fff; color: #135491; font-variant-numeric: tabular-nums;
    }
    #tel-bulk-picker {
      display: flex; flex-direction: column; width: 100%; padding: 10px 14px 14px;
      border: 1px solid var(--tel-line); border-radius: inherit; overflow-y: auto; overscroll-behavior: contain;
    }
    #tel-bulk .batch-choose { display: flex; flex-direction: column; min-height: 0; }
    #tel-bulk .batch-choose > :not(.batch-list), #tel-bulk header { flex: none; }
    #tel-bulk .batch-list:not(:empty) { min-height: 56px; }
    #tel-bulk header, #tel-bulk .batch-summary, #tel-bulk .batch-actions {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px;
    }
    #tel-bulk header { position: static; background: transparent; color: inherit; font-size: 16px; }
    #tel-bulk .batch-close { font-size: 20px; line-height: 1; }
    #tel-bulk p { margin: 6px 0; color: var(--tel-muted); font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
    #tel-bulk .batch-summary { margin: 8px 0; }
    #tel-bulk label, #tel-bulk .batch-row { margin: 0; display: flex; align-items: center; gap: 8px; color: inherit; }
    #tel-bulk label { cursor: pointer; }
    #tel-bulk input[type=checkbox] {
      all: revert; display: inline-block !important; position: static !important; opacity: 1 !important;
      flex: none; width: 16px; height: 16px; margin: 0; cursor: pointer; accent-color: #1466b0;
    }
    #tel-bulk .batch-list { max-height: min(330px, 38dvh); overflow-y: auto; overscroll-behavior: contain; }
    #tel-bulk .batch-row { padding: 10px 3px; border-top: 1px solid var(--tel-line); cursor: default; }
    #tel-bulk .batch-index, #tel-bulk .batch-count, #tel-bulk small { color: var(--tel-muted); font-size: 12px; }
    #tel-bulk .batch-name { min-width: 0; }
    #tel-bulk .batch-name > * { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #tel-bulk .batch-name b { font-weight: 550; }
    #tel-bulk .batch-empty { text-align: center; padding: 16px 0; background: var(--tel-track); border-radius: 10px; }
    #tel-bulk .batch-actions { margin-top: 12px; }
    #tel-bulk .batch-actions .batch-folder { flex: 1; }
    #tel-bulk .batch-actions .batch-clear { flex: none; }
    #tel-downloader-progress-bar-container .tel-clear { font-size: 12px; padding-inline: 4px; }
    #tel-bulk .batch-stop, #tel-bulk .batch-error, #tel-bulk .selection-error { color: var(--tel-error); }
    #tel-bulk .selection-error { max-width: 290px; padding: 2px 12px 6px; }
    #tel-bulk progress { display: block; width: 100%; height: 9px; margin-top: 10px; accent-color: var(--tel-accent); }
    #tel-downloader-progress-bar-container * { box-sizing: border-box; }
    #tel-downloader-progress-bar-container p { margin: 0; }
    #tel-downloader-progress-bar-container .tel-panel-heading, #tel-downloader-progress-bar-container .tel-task-heading {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    #tel-downloader-progress-bar-container .tel-panel-heading { padding: 10px 12px; flex-shrink: 0; }
    #tel-downloader-progress-bar-container .tel-panel-title { min-width: 0; overflow-wrap: anywhere; }
    #tel-downloader-progress-bar-container .tel-panel-tools { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
    #tel-downloader-progress-bar-container select { width: 150px; max-width: 55%; min-width: 0; min-height: 32px; font: inherit; color: var(--tel-fg); background: var(--tel-bg); border: 1px solid var(--tel-line); border-radius: 6px; padding: 4px; }
    #tel-bulk .tel-limits, #tel-download-settings .tel-limits { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    #tel-bulk .tel-limits { margin-top: 10px; border-top: 1px solid var(--tel-line); padding-top: 10px; }
    #tel-download-settings .tel-limits { padding: 0 12px 10px; }
    #tel-bulk .tel-limits label, #tel-download-settings .tel-limits label {
      display: flex; align-items: center; justify-content: space-between; gap: 4px; line-height: 1.25;
      font-size: 12px; color: var(--tel-muted); min-width: 0; overflow-wrap: anywhere;
    }
    #tel-bulk .tel-limits select, #tel-download-settings .tel-limits select {
      flex: none; width: 44px; min-height: 30px; appearance: auto; cursor: pointer; font: inherit;
      background: var(--tel-bg); color: var(--tel-fg); border: 1px solid var(--tel-line); border-radius: 6px; padding: 3px;
    }
    #tel-downloader-progress-bar-container .tel-task-list { min-height: 0; overflow-y: auto; overflow-anchor: none; max-height: 440px; overscroll-behavior: contain; }
    #tel-downloader-progress-bar-container .tel-task { padding: 12px; border-top: 1px solid var(--tel-line); }
    #tel-downloader-progress-bar-container .filename { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    #tel-downloader-progress-bar-container button {
      appearance: none; background: transparent; color: var(--tel-accent); border: 1px solid transparent;
      font: inherit; border-radius: 6px; padding: 5px 8px; min-height: 32px; cursor: pointer; flex-shrink: 0;
    }
    #tel-downloader-progress-bar-container button:hover { background: var(--tel-track); }
    #tel-downloader-progress-bar-container .tel-settings-toggle { display: inline-flex; align-items: center; justify-content: center; width: 32px; padding: 5px; color: var(--tel-muted); }
    #tel-downloader-progress-bar-container .tel-settings-toggle:hover, #tel-downloader-progress-bar-container .tel-settings-toggle[aria-expanded="true"] { color: var(--tel-fg); background: var(--tel-track); }
    #tel-downloader-progress-bar-container button:focus-visible, #tel-downloader-progress-bar-container select:focus-visible, #tel-downloader-progress-bar-container .tel-task:focus-visible { outline: 2px solid var(--tel-accent); outline-offset: -2px; }
    #tel-downloader-progress-bar-container button:disabled { opacity: .5; cursor: default; }
    #tel-downloader-progress-bar-container [data-action="dismiss"] { color: var(--tel-muted); font-size: 20px; }
    #tel-downloader-progress-bar-container .progress { position: relative; min-height: 24px; margin: 8px 0; background: var(--tel-track); border-radius: 6px; overflow: hidden; }
    #tel-downloader-progress-bar-container .progress > div { position: absolute; height: 100%; background: var(--tel-accent); opacity: .35; }
    #tel-downloader-progress-bar-container .progress > p { position: relative; text-align: center; line-height: 1.5; padding: 3px 8px; overflow-wrap: anywhere; color: var(--tel-fg); }
    #tel-downloader-progress-bar-container .tel-task-details { color: var(--tel-muted); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    #tel-downloader-progress-bar-container .tel-task-error { color: var(--tel-error); margin-top: 8px; overflow-wrap: anywhere; }
    #tel-downloader-progress-bar-container .tel-task-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; margin-top: 4px; }
    #tel-downloader-progress-bar-container .tel-task-state { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    #tel-downloader-progress-bar-container [data-state="failed"] .progress > div { background: var(--tel-error); }
    #tel-downloader-progress-bar-container .tel-indeterminate > div { width: 35% !important; animation: tel-download-progress 1.4s infinite ease-in-out; }
    @keyframes tel-download-progress { from { left: -35%; } to { left: 100%; } }
    @media (prefers-reduced-motion: reduce) { #tel-downloader-progress-bar-container .tel-indeterminate > div { animation: none; left: 32%; } }
  `;
  document.head.appendChild(style);
  stack.appendChild(panel);
  document.body.appendChild(stack);
  refreshLanguage();

  if (isWebK || isWebA) {
    const refreshApp = () => {
      if (isWebK) refreshWebK();
      else refreshWebA();
      bulk?.scan();
    };
    const roots = isWebK
      ? ".media-viewer-whole, #stories-viewer, .pinned-audio, audio-element, #column-right .search-super-container-media"
      : "#MediaViewer, #StoryViewer, #RightColumn .Media";
    const selectionTargets = chatItem + ", .checkbox-field-input, .bubbles, .bubbles-inner, .MessageList, .search-super";
    let pending;
    const scheduleRefresh = () => {
      if (pending) return;
      pending = setTimeout(() => {
        pending = null;
        refreshApp();
      }, 100);
    };
    const observer = new MutationObserver((records) => {
      if (records.some((record) => {
        const target = record.target instanceof Element ? record.target : record.target.parentElement;
        if (target?.closest("#tel-bulk, #tel-downloader-progress-bar-container, .tel-download, ._tel_download_button_pinned_container")) return false;
        if (target === document.body || target?.matches("#column-right, .shared-media-container, #RightColumn, #RightColumn-wrapper")) return true;
        if (target?.matches(selectionTargets)) return true;
        if (target?.matches("video, video > source") && target.closest(selectionMark)) return true;
        if (record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(node =>
          node instanceof Element && (node.matches(selectionMark) || node.querySelector(selectionMark)))) return true;
        if (bulk?.collecting && (target?.matches("video, video > source") ||
            Array.from(record.addedNodes).some(node => node instanceof Element &&
              (node.matches("video, video > source") || node.querySelector("video"))))) return true;
        return target?.closest(roots) || Array.from(record.addedNodes).some((node) =>
          node instanceof Element && (node.matches(roots) || node.querySelector(roots))
        );
      })) scheduleRefresh();
    });
    observer.observe(document.body, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["class", "src", "data-mid", "data-peer-id", "data-message-id", "disabled", "aria-disabled",
        "hidden", "aria-hidden", "aria-selected", "aria-checked", "checked"],
    });
    // A fallback handles media source properties changed outside the DOM.
    setInterval(() => { if (!document.hidden) refreshApp(); }, REFRESH_DELAY);
    document.addEventListener("visibilitychange", scheduleRefresh);
    document.addEventListener("change", event => {
      if (event.target.matches?.(selectionField)) scheduleRefresh();
    }, true);
    window.addEventListener("hashchange", scheduleRefresh);
    window.addEventListener("resize", scheduleRefresh);
    document.addEventListener("loadedmetadata", scheduleRefresh, true);
    refreshApp();
  }

  logger.info("Completed script setup.");
})();
