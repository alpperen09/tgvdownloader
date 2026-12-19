# tgvdownloader

Telegram Web’de videoları tek tek veya toplu indirmenizi sağlayan bir Chrome uzantısıdır. **İndirmenin kapalı olduğu kanallarda** da Telegram Web’in oynatıcıya yüklediği videoları kaydedebilirsiniz. Tampermonkey gerekmez.

## Kurulum

1. [tgvdownloader 3.4.1 ZIP dosyasını indirin](https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip) ve kalıcı bir klasöre çıkarın.
2. Chrome’da `chrome://extensions` sayfasında **Geliştirici modu** seçeneğini açın.
3. **Paketlenmemiş öğe yükle** düğmesine basın ve `manifest.json` dosyasının bulunduğu klasörü seçin.
4. [Telegram Web K](https://web.telegram.org/k/) sayfasını açın. Sekme zaten açıksa yenileyin.

## Video indirme ve kanala gönderme

- **Seçilen videolar** — Sohbette veya **Kanal bilgisi → Medya** bölümünde videoları işaretleyin. Bilgisayara kaydetmek için **Seçilenleri indir**, doğrudan kendi kanalınıza aktarmak için **Kanala gönder** düğmesine basın.
- **Toplu indirme / kanala aktarma** — **Medya** sekmesini kaydırarak daha eski videoları yükleyin. **Toplu video** panelinde videoları seçip **İndir** veya **Kanala gönder** düğmesine basın.
- **Tek video** — Videoyu açın. Mavi **İndir** düğmesi videoyu Chrome’un İndirilenler klasörüne kaydeder; yanındaki yeşil **Kanala gönder** düğmesi videoyu doğrudan seçili kanalınıza gönderir.
- **Kanala gönderme yöntemleri** — Varsayılan **Telegram Web K oturumu** bot gerektirmez, **cihazınıza geçici dosya kaydetmez** ve Telegram hesabınızın 2 GB / 4 GB limitiyle çalışır: korumasız kanallarda anında sunucu içi kopyalar, korumalı (`noforwards`) kanallarda ise videoyu diske yazmadan RAM’de 512 KiB parçalar halinde doğrudan hedef kanalınıza akıtır. İsteğe bağlı olarak araç çubuğundaki uzantı menüsünden **Bot API** (Bot Token + Kanal ID veya yerel Bot API sunucusu) yapılandırabilir ve orijinal video açıklamasının (caption) korunup korunmayacağını seçebilirsiniz.

İndirmeler bitene kadar sekmeyi açık tutun. Yalnızca indirme hakkınız olan içerikleri kaydedin.

[Ayrıntılı kullanım ve sorun giderme](./TOPLU-VIDEO.md) · [Geliştirme](./docs/GELISTIRME.md) · [GPL-3.0](./LICENSE)

Nestor Qin ve katkıda bulunanların [Telegram Media Downloader](https://github.com/Neet-Nestor/Telegram-Media-Downloader) projesinden uyarlanmıştır.
