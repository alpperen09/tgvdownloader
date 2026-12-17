# Geliştirici notları

## Erişim ve veriler

- Uzantı yalnızca `web.telegram.org`, `webk.telegram.org` ve `webz.telegram.org` üzerindeki HTTPS sayfalarının ana çerçevesinde çalışır. Telegram hesabınıza normal şekilde giriş yapmış olmanız gerekir.
- `src/tel_download.js`, Web K’nin yerel medya bilgilerini okuyabilmek için sayfayla aynı JavaScript ortamında çalışır. İndirme, mevcut oturum ve tarayıcının dosya seçicisi üzerinden gerçekleşir. Tarama otomatik indirme başlatmaz.
- `src/bridge.js` araç çubuğu menüsüne durum ve sayı bilgisi verir. Tekli kayıt sırasında kullanıcı tıklamasıyla başlayan aktarım için `src/downloads.js` ve [Chrome indirmeler API’si](https://developer.chrome.com/docs/extensions/reference/api/downloads) kullanılır. 3.2.0 sürümünde bu işlem için `downloads` izni eklendi. Klasör seçimi toplu indirmelerle sınırlıdır.
- Tekli dosyalar önce tarayıcıdaki geçici depolamaya yazılır. Chrome kaydı tamamladığında geçici dosya kaldırılır. Büyük dosyalar için yeterli boş alan gerekir. Toplu indirmeler doğrudan hedef klasöre yazılır.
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
