(() => {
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
      title = data.done === data.total ? "İşlem tamamlandı" : "İndirme sürüyor";
      help = `${data.done} / ${data.total} dosya işlendi. Ayrıntıları Telegram’daki panelde görebilirsiniz.`;
    } else if (data.state === "selected") {
      title = `${data.found} video seçildi`;
      help = "Klasör seçmek için Telegram sayfasındaki “Seçilenleri indir” düğmesine basın.";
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

  async function init() {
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
