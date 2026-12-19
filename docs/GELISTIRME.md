# Geliştirici notları

## Erişim ve veriler

- Uzantı yalnızca `web.telegram.org`, `webk.telegram.org` ve `webz.telegram.org` üzerindeki HTTPS sayfalarının ana çerçevesinde çalışır. Telegram hesabınıza normal şekilde giriş yapmış olmanız gerekir.
- `src/tel_download.js`, Web K’nin yerel medya bilgilerini okuyabilmek için sayfayla aynı JavaScript ortamında çalışır. İndirme, mevcut oturum ve tarayıcının dosya seçicisi üzerinden gerçekleşir. Tarama otomatik indirme başlatmaz.
- `src/bridge.js` araç çubuğu menüsüne durum ve sayı bilgisi verir, kanal gönderim ayarlarını (`chrome.storage.local`) güvenli biçimde senkronize eder ve Bot API modunda Bot Token’ı sayfa ortamına (`MAIN` world) açmadan arka plan hizmetine aktarır. Tekli kayıt için `src/downloads.js` ve [Chrome indirmeler API’si](https://developer.chrome.com/docs/extensions/reference/api/downloads) kullanılır.
- Kanala gönderim varsayılan olarak Web K oturumunu kullanır ve **cihazın diskine geçici dosya yazmaz**: korumasız kanallarda önce sunucu içi anında iletme (`messages.forwardMessages`, yazar gizli) dener; korumalı (`noforwards`) kanallarda ise videoyu yalnızca RAM’de 512 KiB’lık parçalar halinde doğrudan MTProto `requestFilePart`/`upload.getFile` → `upload.saveBigFilePart`/`upload.saveFilePart` → `messages.sendMedia` akışıyla hedef kanala aktarır (2 GB / 4 GB limit). İsteğe bağlı Bot API modu `src/downloads.js` servis çalışanı üzerinden `https://api.telegram.org` (veya izin verilen `localhost` Bot API sunucusu) adresine yükler.
- Tekli yerel indirmeler önce tarayıcıdaki geçici depolamaya (OPFS) yazılır; Chrome kaydı tamamladığında geçici dosya silinir. Toplu indirmeler doğrudan hedef klasöre yazılır. Kanala gönderim modunda OPFS/geçici disk dosyası oluşturulmaz.
- Panelin dili tarayıcıdan otomatik belirlenir. Ayarlar bölümünde yalnızca eşzamanlı dosya sayısı ve video başına parça sayısı bulunur. Bu iki tercih site depolamasında tutulur. Uzantının ayrıca bir sunucusu, analitik hizmeti veya API anahtarı yoktur. Yalnızca indirme hakkınız olan içerikleri kaydedin.

## Derleme ve testler

Hazır paketi yüklemek için Node.js gerekmez. Kaynak ağacında Node.js 22 veya üzeri ile `node scripts/build.cjs` çalıştırmak yeterlidir. Derleme `src/` altındaki uzantı dosyalarıyla lisansı `tgvdownloader/` klasörüne kopyalar. Değişiklikleri `src/` altında yapın.

```sh
npm ci
npx playwright-core install chromium --no-shell
npm run check
npm run build
npm test
npm run bench
```

`npm test` paketi yeniden oluşturur. Tarayıcı testlerinde geçici profiller, örnek sohbetler ve yapay medya kullanılır. `tests/extension.test.cjs` gerçek Manifest V3 paketini yükleyerek menüyü, Telegram’daki video seçimini, galeri taramasını, dosya içeriğini ve izin kapsamını doğrular. `TEL_TEST_BROWSER` ile birim testleri için farklı bir Chrome çalıştırılabilir dosyası seçilebilir. Uzantı testleri Playwright’ın Chromium sürümünü kullanır.

## Kaynak ve lisans

Nestor Qin ve katkıda bulunanların [Telegram Media Downloader](https://github.com/Neet-Nestor/Telegram-Media-Downloader) projesinin `f5d1cf4` sürümünden türetilmiştir. Yerel değişiklikler toplu indirme, paralel aktarım, galeri taraması ve 17 Aralık 2026 tarihli bağımsız Manifest V3 sürümünü içerir.

[GNU General Public License v3.0](../LICENSE)
