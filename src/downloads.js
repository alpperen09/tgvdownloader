// Single saves only. Chrome resolves a bare filename inside the default
// Downloads directory and uniquifies collisions. Never accept a network URL.
const origins = new Set(["https://web.telegram.org", "https://webk.telegram.org", "https://webz.telegram.org"]);
const mediaName = /^[^<>:"/\\|?*\x00-\x1f\u202a-\u202e\u2066-\u2069]{1,255}\.(mp4|m4v|webm|mov|mkv|ogg|oga|opus|mp3|m4a|aac|wav|jpg|jpeg|png|webp|gif|heic|avif|tiff?|bmp|bin)$/i;

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || !sender.tab ||
      !origins.has(sender.origin) || message?.type !== "saveSingle") return;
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
