# tgvdownloader 3.4.1 · Toplu video

**tgvdownloader**, Telegram Web için bağımsız bir Chrome uzantısıdır. [Kurulum ve güncelleme](./README.md) adımlarını tamamladıktan sonra araç çubuğundaki mavi indirme simgesiyle bağlantı durumunu kontrol edebilirsiniz.

## Telegram’ın seçim özelliğiyle indirme

1. Sohbette veya **Kanal bilgisi → Medya** sekmesinde Telegram’ın kendi seçim modunu kullanarak istediğiniz videoları işaretleyin.
2. İlk videoyu işaretlediğinizde **Toplu video** düğmesi **Seçilenleri indir** olur. Sayaç aynı videoyu bir kez sayar. Fotoğraflar ve GIF’ler gruba eklenmez. Medya sekmesinde seçim varsa önce o sekmedeki videolar kullanılır.
3. **Seçilenleri indir** düğmesine basın. Tek video seçtiğinizde de doğrudan klasör penceresi açılır. Bu işlemdeki tüm dosyalar için bir kez klasör seçin. İptal ederseniz indirme başlamaz.
4. Sonuç panelini kapatıp Telegram’daki video seçimini kaldırdığınızda **Toplu video** düğmesi geri gelir.

![Seçilenleri indir düğmesi](./docs/tg330-selected.png)

Bir videonun kaynağı henüz hazır değilse Telegram’ın yüklemesini bekleyip tekrar deneyin. Web A’da bazı videoların kaynağı yalnızca oynatıcıda açıldıklarında görünür. Araç çubuğu menüsünden seçili sayısını takip edebilirsiniz. Klasör seçimini açmak için Telegram sayfasındaki düğmeyi kullanın.

## Uzantının listesinden seçim yapma

1. Chrome'da [Telegram Web K](https://web.telegram.org/k/) üzerinden kanalı açın. Kanal adına tıklayıp **Medya** sekmesine girin.
2. **Toplu video** düğmesindeki sayaç, galeride algılanan video kutucuklarını gösterir. Oynatıcıyı açmadan galeri içinde aşağı kaydırın. Telegram yeni satırlar yükledikçe sayaç güncellenir. Seçim paneli kapalıyken de tarama sürer. Araç çubuğundaki simgeye her bastığınızda o an bulunan ve seçime hazır olan video sayılarını görürsünüz.
3. **Toplu video** düğmesine basın. Listede kaynağı hazır videolar birer kez görünür. Başlangıçta tümü seçilidir. Seçimi değiştirmek için kutuları veya **Tümünü seç** seçeneğini kullanın. Sıra numarasına, video adına veya açıklamaya tıklamak seçimi etkilemez. Tek tek seçim yaparsanız sonraki videolar işaretlenmeden eklenir.
4. **İndir** düğmesine basıp bu grup için bir klasör seçin. Bir sonraki toplu işlemde klasör yeniden sorulur. Chrome izin isterse seçtiğiniz klasöre yazma izni verin. Klasör seçimini iptal ettiğinizde indirme başlamaz.
5. İndirmeler bitene kadar sekmeyi açık tutun. **Tümünü durdur** yalnızca bu gruptaki bekleyen ve süren indirmeleri durdurur. Tamamlanmış dosyalar korunur.

**Temizle** bulunan videoları listeden kaldırır. Aynı medya görünümünde otomatik tarama bu kayıtları geri eklemez. Kaydırdıkça yeni videolar listeye girer. Liste boşken **Yeniden tara** ile Telegram’ın o anda yüklediği videoları tekrar bulabilirsiniz.

![Toplu video seçim paneli](./docs/tg331-choose.png)

## İndirmeleri izleme

**Toplu video** paneli, **İndirmeler** bölümünün hemen üstünde grubun ilerlemesini gösterir. **Gizle** ile dosya listesini daralttığınızda da grup sayacı görünür kalır. Listede süren işler en üstte, kaydedilenler en alttadır. Buradaki **Temizle** yalnızca kaydedilmiş satırları geçmişten kaldırır. İki paneldeki temizleme işlemleri de diskteki dosyaları korur.

**Tekrar dene** özgün dosya adını ve ilk grubun klasörünü kullanır. Başarılı deneme, hata sayısını bir azaltır ve kaydedilen sayısını bir artırır. Toplam değişmez. Örneğin 140 dosyadan 139’u kaydedildiyse son dosyanın başarılı denemesiyle sonuç 140 kaydedildi, 0 hata olur.

![İndirmeler bölümünün üstünde grup ilerlemesi](./docs/tg331-downloads.png)

## Kanala doğrudan gönderme

Algılanan veya seçilen videoları bilgisayara indirmek yerine doğrudan kendi Telegram kanalınıza gönderebilirsiniz:

- **Toplu panelden:** **Toplu video** panelindeki **Hedef kanal** alanından yazma yetkiniz olan bir kanalı (veya **Kayıtlı Mesajlar**’ı) seçin, **Video açıklamasını koru** tercihini belirleyin ve **Kanala gönder** düğmesine basın.
- **Telegram’ın yerel seçiminden:** Sohbette veya **Medya** sekmesinde videoları işaretlediğinizde **Seçilenleri indir** düğmesinin yanında çıkan **Kanala gönder** düğmesini kullanın.
- **Tekli oynatıcıdan:** Video oynatıcısındaki mavi indirme simgesinin yanında yer alan yeşil **Kanala gönder** düğmesine basın.
- **Sıfır-disk 4×4 paralel aktarım:** Korumasız kanallarda sunucu içi anında kopyalama (`drop_author`) yapılır. Paylaşım/indirme kapalı (`noforwards`) kanallarda ise cihaz diskine geçici dosya yazılmadan **4 paralel indirme + 4 paralel 512 KiB yükleme** boru hattıyla (sınırlı ~3 MiB RAM tamponu) doğrudan hedef kanala aktarılır. **Video başına parça** ayarı (1–4) bu paralelliği doğrudan kontrol eder.
- **Bot API (isteğe bağlı):** Araç çubuğundaki uzantı simgesinden **Kanala gönderme ayarları** bölümünü açarak Bot Token + Kanal ID (veya yerel Bot API sunucusu) tanımlayabilirsiniz.

## Medya sekmesinin kapsamı

Galeri açıkken liste bu sekmedeki videolara ayrılır. Web K her video için kutucuktaki kanal ve mesaj numarasını Telegram'ın yerel medya bilgileriyle eşleştirir. Uzantı tarama sırasında oynatıcıyı açmaz ve video indirmez. Fotoğraflar ve GIF'ler seçime girmez. Kanal veya sekme değiştiğinde önceki galerinin listesi temizlenir.

Telegram henüz yüklemediği gönderileri göstermediği için daha eski videoları eklemek üzere **Medya** bölümünü kaydırın. Kaynağı hazır olmayan kutucuklar bulunan sayısına dahil olabilir. Telegram'ın arayüzü veya önbellek yapısı değişirse otomatik eşleştirme etkilenebilir.

Uzantının listesine sohbetten video eklemek için kanal bilgisini kapatın ve **Toplu video** paneli açıkken sohbeti kaydırın. [Web A](https://web.telegram.org/a/) galerisinde doğrudan video kaynağı bulunmayan bazı önizlemeleri açmanız gerekebilir.

## Paralel indirme

Ayarlar panelinde yalnızca iki indirme sınırı bulunur. Panel tarayıcının dilini otomatik kullanır.

![İndirme ayarları](./docs/tg321-settings.png)

**Toplu video** panelindeki iki ayar, tekli indirmelerde de geçerlidir. İndirme sırasında alt paneldeki dişli simgesinden değiştirebilirsiniz. Chrome site verilerini saklayabiliyorsa tercihlerinizi hatırlar.

| Ayar | Varsayılan | Ne işe yarar? |
| --- | --- | --- |
| Eşzamanlı dosya | 4 | Aynı anda 1–6 dosya işlenir. Bu sayıyı düşürdüğünüzde süren işler tamamlanır, yeni dosyalar boş yer bekler. |
| Video başına parça | 4 | Bir videonun farklı bölümleri için aynı anda en fazla 1–4 istek yapılır. Sınır değiştiğinde devam eden istekler korunur. |

Önce varsayılanları deneyin. Çok sayıda küçük videoda **6 dosya ve 2 parça** seçeneğini deneyebilirsiniz. Tek büyük videoda parça sayısını **4** olarak bırakın. Bağlantı sık kesiliyorsa veya aynı anda görüntülü görüşme yapıyorsanız iki değeri de **2** seviyesine indirin.

Sekme başına en fazla 8 medya isteği aynı anda çalışır. İlk yanıtın başlığı toplam boyutu ve parça aralığını doğruladığında kalan bölümler paralel alınır. Sunucu dosyayı tek yanıtta gönderirse o yanıt kullanılır. Parçalar sırayla yazılır, kısa yanıtların eksik bölümleri ayrıca istenir. Büyük listelerde yalnızca sıradaki birkaç video için işlem kartı oluşturulur.

Geçici 429, 502, 503 ve 504 yanıtlarında en fazla iki ek deneme yapılır. 429 ve 503 için sunucunun bildirdiği bekleme süresi sekmedeki yeni isteklere de uygulanır. İlk parçadan sonraki bir bölümde bağlantı kesilirse yalnızca ilgili aralık yeniden istenir. Boyut, aralık, tür veya güçlü ETag değeri uyuşmuyorsa işlem hata verir.

## Yerel performans ölçümü

16 Aralık 2026'da aynı bilgisayarda Chrome ile her senaryoyu üç kez çalıştırdık. Tabloda ortanca süreler verildi. Testte istek başına 60 ms gecikme ve en fazla 1 MiB yanıt boyutu kullanıldı. Süreye tarayıcının geçici dosya sistemine yazma ve dosyaları kapatma dahildir. Her çalışmada kaydedilen tüm baytlar kontrol edildi.

| Dosya sayısı × boyut | 2.1.0 | 2.2.0 | Hız oranı | En yüksek eşzamanlı istek sayısı |
| --- | ---: | ---: | ---: | ---: |
| 1 × 16 MiB | 1053 ms | 328 ms | 3,21× | 1 → 4 |
| 8 × 1 MiB | 283 ms | 163 ms | 1,74× | 2 → 4 |
| 6 × 5 MiB | 1010 ms | 380 ms | 2,66× | 2 → 8 |

Ölçüm Telegram'a bağlanmadan kontrollü verilerle yapıldı. Gerçek sonuç bağlantı hızına, sunucunun yanıtlarına, önbelleğe ve diske göre değişebilir. `npm run bench` bu senaryoları geçerli kaynak koduyla tekrar çalıştırır.

17 Aralık 2026'da 3.0.0 sürümünün indirme koduyla aynı senaryoları Playwright Chromium'da üçer kez çalıştırdık. Dosya içerikleri her çalışmada doğrulandı. Bu ölçüm ağ hızını veya Chrome menüsünün açılış süresini kapsamaz.

| Dosya sayısı × boyut | 3.0.0 ortanca süre | En yüksek eşzamanlı istek sayısı |
| --- | ---: | ---: |
| 1 × 16 MiB | 341 ms | 4 |
| 8 × 1 MiB | 153 ms | 4 |
| 6 × 5 MiB | 382 ms | 8 |

## Kaydetme ve sınırlar

- Paneli kapatmak yalnızca uzantının listesindeki seçimleri sıfırlar. Telegram’daki işaretler korunur. **Medya** sekmesi açık kaldıkça taranan galeri videoları bellekte saklanır.
- Aynı video adresi veya tanınabilen belge kimliği bir kez listelenir. Bağlantı geçerliliğini kaybederse videoyu yeniden açın. Yalnızca indirme hakkınız olan içerikleri kaydedin.
- Toplu işlemde videolar parça parça yazılır. Liste sıra numarası dosya adına eklenmez. Gönderi açıklaması dosya adının altında gösterilir.
- Telegram özgün adı sunmuyorsa uzantı indirme yanıtındaki adı veya medya adresini kullanır. Bunlarda da dosya adı yoksa belge kimliğinden ya da bağlantıdan bir ad oluşturur.
- Windows’un kabul etmediği karakterler ve aşırı uzun adlar kayıt için uyarlanır. Aynı ad varsa mevcut dosya korunur ve yeni dosyaya `(2)` gibi bir ek gelir.
- Tekli indirmelerde mavi tgvdownloader düğmesi, dosyayı Chrome’un varsayılan indirme klasörüne gönderir. Kayıt penceresi açılmaz. Bu işlem için 3.2.0 sürümündeki `downloads` izni gerekir.
- Tek bir dosyanın hatası diğer indirmeleri durdurmaz. Önceden başlatılan tekli indirmeler gruba dahil edilmez.

## Sorun giderme

- **Bağlantı bekleniyor** görünüyorsa Telegram Web sekmesini etkinleştirin. Kurulumdan önce açılmış sekmeyi yenileyin. Eski indirme betiklerini kapalı tutun.
- **Bir kanal seçin** görünüyorsa bir sohbet açın. **Medya** sekmesinde hazır sayısı düşükse Telegram’ın önizlemeleri yüklemesini bekleyin.
- Uzantı devre dışı görünüyorsa Chrome’un Uzantılar sayfasında Geliştirici modu açık olmalı ve yüklenen klasör aynı konumda kalmalıdır.
