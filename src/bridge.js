// ISOLATED world. A trusted click grants exactly one single-media save.
// Only an object URL minted here is allowed to reach chrome.downloads.
(() => {
  let click;
  document.addEventListener("click", event => {
    click = event.isTrusted && event.target.closest?.(
      "button[data-tgvdownload], #tel-task-list button[data-single-retry]"
    ) ? event : null;
  }, true);
  document.addEventListener("tgvdownloader:single", event => {
    if (!click?.eventPhase || event.ports?.length !== 1) return;
    click = null;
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
