<div align="center">

![tgvdownloader](https://img.shields.io/badge/TGVDOWNLOADER-229ED9?style=for-the-badge&logo=telegram&logoColor=white)
![Chrome](https://img.shields.io/badge/CHROME-116%2B-0078D7?style=for-the-badge&logo=googlechrome&logoColor=white)
![License](https://img.shields.io/badge/LICENSE-GPLv3-2EA043?style=for-the-badge&logo=github&logoColor=white)
![Tests](https://img.shields.io/badge/TESTS-94_PASSED-0EA5E9?style=for-the-badge&logo=javascript&logoColor=white)
![Version](https://img.shields.io/badge/VERSION-v3.4.1-F97316?style=for-the-badge&logo=rocket&logoColor=white)

<h3>tgvdownloader • Telegram Web için toplu video indirme ve kanala gönderme</h3>

<p>
  <a href="#özellikler">Özellikler</a> •
  <a href="#arayüz-galerisi">Arayüz Galerisi</a> •
  <a href="#kurulum">Kurulum</a> •
  <a href="#kullanım">Kullanım</a> •
  <a href="#kanala-gönderme">Kanala Gönderme</a> •
  <a href="#sık-sorulan-sorular">Sık Sorulan Sorular</a> •
  <a href="#sürüm-geçmişi">Sürüm Geçmişi</a> •
  <a href="https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip">İndir</a>
</p>

<p>
  <strong>Türkçe</strong> &nbsp;|&nbsp; <a href="./README.en.md">English</a>
</p>

<br>

<img src="src/icons/128.png" alt="tgvdownloader" width="96">
<br><br>
<a href="https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip"><strong>Chrome uzantısını indir · v3.4.1 ZIP</strong></a>

</div>

---

## Nedir?

**tgvdownloader**, Telegram Web’de izlediğiniz bir videoyu bilgisayarınıza kaydetmenizi, birden fazla videoyu tek klasöre indirmenizi veya seçiminizi kendi kanalınıza göndermenizi sağlayan bir Chrome uzantısıdır. Telegram’ın indirme düğmesini gizlediği kanallarda da oynatıcının yükleyebildiği videoları kaydedebilirsiniz.

**Kardeş proje · [Telegram Worker](https://github.com/alpperen09/telegram-worker)** — Telegram Web’i açık tutmadan aktarım yapmak için Telegram Worker’ı Docker ile sunucunuzda çalıştırabilirsiniz. Geçmiş videoları arşivler ve yeni videoları otomatik olarak kanalınıza kopyalar.

> [!IMPORTANT]
> Yalnızca indirme veya paylaşma izniniz olan içerikler için kullanın. İşlem tamamlanana kadar Telegram Web sekmesini açık tutun.

---

## Arayüz Galerisi

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <strong>Video seçimi</strong><br><br>
      <img src="docs/tg331-choose.png" alt="Toplu video paneli" width="100%">
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Grup ilerlemesi</strong><br><br>
      <img src="docs/tg331-downloads.png" alt="İndirme durumu" width="100%">
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Ayarlar ve tekrar deneme</strong><br><br>
      <img src="docs/tg321-settings.png" alt="Paralel indirme ayarları" width="100%">
    </td>
  </tr>
</table>

_Görseller 3.2 ve 3.3 serilerindeki indirme ekranlarını gösterir. 3.4.1 sürümünde kanala gönderme seçenekleri de bulunur._

---

## Özellikler

| Yapmak istediğiniz işlem | Kullanacağınız kontrol | Sonuç |
| --- | --- | --- |
| Açık videoyu kaydetmek | Oynatıcıdaki mavi **İndir** düğmesi | Chrome’un varsayılan indirme klasörüne kaydeder. |
| Telegram’da işaretlediğiniz videoları indirmek | **Seçilenleri indir** | Grup için bir kez klasör sorar. |
| Eski gönderileri tarayıp liste oluşturmak | **Kanal bilgisi → Medya → Toplu video** | Yüklenen videoları listeler. Fotoğrafları, GIF’leri ve tekrarları ayıklar. |
| Videoları Telegram’da arşivlemek | **Kanala gönder** | Seçtiğiniz kanala veya Kayıtlı Mesajlar’a aktarır. |

---

## Kurulum

**Chrome 116 veya üzeri** ve açık bir Telegram Web oturumu yeterlidir. Hazır paket için Tampermonkey veya Node.js gerekmez.

1. [tgvdownloader v3.4.1 ZIP paketini indirin](https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip) ve kalıcı bir klasöre çıkarın.
2. Chrome adres çubuğuna `chrome://extensions` yazın ve **Geliştirici modu** seçeneğini açın.
3. **Paketlenmemiş öğe yükle** düğmesine basın. Doğrudan içinde `manifest.json` bulunan klasörü seçin.
4. [Telegram Web K](https://web.telegram.org/k/) sekmesini açın veya yenileyin. Araç çubuğundaki mavi uzantı simgesinden bağlantı durumunu kontrol edin.

> [!TIP]
> **Güncelleme** için yeni paketi aynı klasöre çıkarın. Uzantının kartındaki yeniden yükleme simgesine basın ve açık Telegram Web sekmelerini yenileyin.

## Kullanım

### Telegram’ın kendi seçimini kullanma

Sohbette veya **Kanal bilgisi → Medya** bölümünde videoları işaretleyin. Sayfada beliren **Seçilenleri indir** düğmesine basıp klasörü seçin. Tek bir video işaretlediğinizde de bu yöntemle hedef klasörü kendiniz belirleyebilirsiniz.

![Telegram seçiminde üç video](docs/tg330-selected.png)

### Galeriden toplu indirme

1. Kanal bilgilerini açın ve **Medya** sekmesinde aşağı kaydırın. Uzantı, Telegram’ın yüklediği videoları listeye ekler. Tarama sırasında indirme başlamaz.
2. **Toplu video** panelini açın. Başlangıçta tüm hazır videolar seçilidir. İstemediğiniz videoların işaretini kaldırın.
3. **İndir** düğmesine basın ve bu gruba ait klasörü seçin. Aynı isimli bir dosya varsa yeni dosyanın adına `(2)` gibi bir ek gelir.
4. **İndirmeler** panelinden ilerlemeyi izleyin. Bir dosya başarısız olursa **Tekrar dene** ile yalnızca o dosyayı ilk klasöre yeniden kaydedebilirsiniz.

### Paralel indirme ayarları

| Ayar | Aralık | Varsayılan | İşlev |
| --- | :---: | :---: | --- |
| Eşzamanlı dosya | 1–6 | 4 | Aynı anda işlenen dosya sayısını sınırlar. |
| Video başına parça | 1–4 | 4 | Bir videonun farklı bölümleri için paralel istek sayısını belirler. |

Bağlantı zorlanıyorsa önce eşzamanlı dosya sayısını düşürün. **Tümünü durdur** yalnızca mevcut gruptaki bekleyen ve devam eden işleri durdurur. Tamamlanmış dosyalar korunur.

[Ayrıntılı kullanım ve sorun giderme rehberi](./TOPLU-VIDEO.md)

---

## Kanala Gönderme

**Toplu video** panelinde **Hedef kanal** alanından gönderi paylaşabildiğiniz bir kanalı veya **Kayıtlı Mesajlar**’ı seçin. **Video açıklamasını koru** tercihini belirleyip **Kanala gönder** düğmesine basın. Aynı işlemi Telegram’daki seçiminizden veya oynatıcıdaki yeşil düğmeden de başlatabilirsiniz.

| Yöntem | Nerede çalışır? | Gerekenler |
| --- | --- | --- |
| **Telegram Web K oturumu** | Web K | Mevcut Telegram oturumu yeterlidir. Varsayılan yöntemdir. |
| **Bot API** | Web K ve Web A | Kanalda paylaşım yetkisi olan bot, bot tokenı ve hedef kanal kimliği. |

Web K yöntemi uygun videoları Telegram içinde kopyalar. Akış gerektiğinde video, geçici dosya oluşturmadan RAM üzerinden 512 KiB parçalarla aktarılır. **Video başına parça** ayarıyla en fazla dört paralel indirme ve dört paralel yükleme yapılabilir.

Bot kullanmak için uzantı menüsündeki **Kanala gönderme ayarları** bölümünü açın. Kendi yerel Bot API sunucunuzu da tanımlayabilirsiniz. Tokenı ekran görüntülerinde veya hata bildirimlerinde paylaşmayın.

---

## Sık Sorulan Sorular

<details>
<summary><strong>Bulunan video sayısı neden hazır video sayısından yüksek?</strong></summary>

Telegram bazen önizlemeyi video kaynağından önce yükler. Biraz bekleyin ve galeriyi kaydırın. [Web A](https://web.telegram.org/a/) kullanıyorsanız bazı videoları oynatıcıda açmanız gerekebilir.
</details>

<details>
<summary><strong>“Bağlantı bekleniyor” mesajı kaybolmuyor. Ne yapmalıyım?</strong></summary>

Telegram Web sekmesini etkinleştirip yenileyin. Chrome’da uzantının etkin olduğunu ve kurulum klasörünün taşınmadığını kontrol edin. Aynı sayfada çalışan eski indirme betiklerini kapatın.
</details>

<details>
<summary><strong>Temizle düğmesi dosyalarımı siler mi?</strong></summary>

Hayır. Seçim panelinde bulunan videoları, indirme geçmişinde ise kaydedilen satırları temizler. Diskteki dosyalar korunur. Liste boşaldığında **Yeniden tara** ile görünür videoları tekrar bulabilirsiniz.
</details>

## Sürüm Geçmişi

<details open>
<summary><strong>v3.4.1</strong> — Kanala doğrudan aktarım</summary>

Web K üzerinden geçici dosyasız aktarım, isteğe bağlı Bot API, açıklamayı koruma ve dar ekranlarda katlanabilir kanal seçimi.
</details>

<details>
<summary><strong>v3.3.1</strong> — Toplu seçim ve paralel indirmeler</summary>

Telegram seçimini kullanarak indirme, grup ilerlemesi ve paralel dosya kontrolleri.
</details>

> [!NOTE]
> **Dil seçimi** v3.4.1 ZIP paketi yayımlandıktan sonra `main` dalına eklendi. Kaynaktan derlediğiniz sürümde uzantı menüsünden otomatik dil, Türkçe veya İngilizce seçebilirsiniz.

---

## Mimari, Testler ve Katkı

`src/tel_download.js` Telegram sayfasındaki videoları algılar. `src/bridge.js` sayfa ile uzantıyı bağlar. `src/downloads.js` Chrome indirmelerini ve Bot API isteklerini yönetir. Araç çubuğu menüsü `src/popup.js` içindedir.

Node.js 22 veya üzeriyle proje dizininde çalıştırın. Derleme, Chrome’a yükleyebileceğiniz `tgvdownloader/` klasörünü oluşturur.

```bash
npm ci
npx playwright-core install chromium --no-shell
npm run check
npm run build
npm test
```

[Geliştirici notları](./docs/GELISTIRME.md) • [Hata bildirimi ve öneriler](https://github.com/alpperen09/tgvdownloader/issues)

### Kaynak ve Lisans

Nestor Qin ve katkıda bulunanların [Telegram Media Downloader](https://github.com/Neet-Nestor/Telegram-Media-Downloader) projesinden uyarlanmıştır. [GNU Genel Kamu Lisansı v3.0](./LICENSE) ile dağıtılır.

---

<div align="center">
  <sub>tgvdownloader • Telegram Web • <a href="./README.en.md">English Documentation</a></sub>
</div>
