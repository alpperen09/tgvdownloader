# tgvdownloader

Telegram Web’de videoları tek tek veya toplu indirmenizi sağlayan bir Chrome uzantısıdır. **İndirmenin kapalı olduğu kanallarda** da Telegram Web’in oynatıcıya yüklediği videoları kaydedebilirsiniz. Tampermonkey gerekmez.

## Kurulum

1. [tgvdownloader 3.3.1 ZIP dosyasını indirin](https://github.com/alpperen09/tgvdownloader/releases/download/v3.3.1/tgvdownloader-3.3.1.zip) ve kalıcı bir klasöre çıkarın.
2. Chrome’da `chrome://extensions` sayfasında **Geliştirici modu** seçeneğini açın.
3. **Paketlenmemiş öğe yükle** düğmesine basın ve `manifest.json` dosyasının bulunduğu klasörü seçin.
4. [Telegram Web K](https://web.telegram.org/k/) sayfasını açın. Sekme zaten açıksa yenileyin.

## Video indirme

- **Seçilen videolar** — Sohbette veya **Kanal bilgisi → Medya** bölümünde videoları işaretleyin. **Seçilenleri indir** düğmesine basıp bir klasör seçin.
- **Toplu indirme** — **Medya** sekmesini kaydırarak daha eski videoları yükleyin. **Toplu video** panelinde kutuları işaretleyip **İndir** düğmesine basın. Her grup için klasör bir kez sorulur.
- **Tek video** — Videoyu açın. Telegram indirme düğmesini gizlediğinde tgvdownloader aynı yere kendi mavi **İndir** düğmesini ekler. Düğmeye bastığınızda video Chrome’un varsayılan indirme klasörüne kaydedilir.

İndirmeler bitene kadar sekmeyi açık tutun. Yalnızca indirme hakkınız olan içerikleri kaydedin.

[Ayrıntılı kullanım ve sorun giderme](./TOPLU-VIDEO.md) · [Geliştirme](./docs/GELISTIRME.md) · [GPL-3.0](./LICENSE)

Nestor Qin ve katkıda bulunanların [Telegram Media Downloader](https://github.com/Neet-Nestor/Telegram-Media-Downloader) projesinden uyarlanmıştır.
