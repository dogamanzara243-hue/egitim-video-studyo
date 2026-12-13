# DAL Eğitim Video Stüdyosu — Mimari (Aşama 1)

## Hedef
Tek GitHub Pages uygulaması içinde eğitim metni, görsel, ses, video, altyazı, PDF, sunum, sınav ve proje arşivini ortak proje kimliğiyle çalıştırmak.

## Çalışma modeli
- Statik istemci uygulaması; sunucu/backend gerektirmez.
- `index.html` ana kabuk ve modül gezinmesini yönetir.
- Mevcut görsel, ses ve video deneyimleri aynı DOM içinde kalır; iframe kullanılmaz.
- `js/project-store.js` ortak IndexedDB deposunu sağlar.
- Medya ve proje verileri kullanıcı tarayıcısında saklanır.
- GitHub Pages dağıtımı mevcut statik yayın akışını kullanır.

## IndexedDB
Veritabanı: `dal-education-studio`, sürüm 1.
- `projects`: eğitim projeleri, modül verileri ve zaman damgaları.
- `assets`: Blob biçimindeki medya varlıkları; `projectId` ve `kind` indeksleri.

## Aşama 2 — Eğitim içerik üreticisi\n- `js/education-studio.js` eğitim taslağı oluşturma arayüzünü yönetir.\n- Eğitim başlığı, hedef kitle, düzey, süre, yöntem, ön koşul, konu başlıkları ve amaç bilgileri alınır.\n- Tarayıcı içinde çalışan şablon tabanlı üretici; amaç/kazanım, konu akışı ve eğitmen anlatım taslağı hazırlar. Harici yapay zekâ servisi çağırmaz.\n- Anlatım metni mevcut Ses ve Altyazı modüllerine aktarılabilir.\n- Oluşturulan metin düzenlenebilir; kaydetme ortak IndexedDB projesine yapılır.\n- Güvenlik-kritik eğitimlerde teknik içerik, yetkili kaynaklar ve eğitmenlerce doğrulanmalıdır.\n\n## Modül anahtarları
- `education`: eğitim başlığı, amaç/kazanımlar ve ders metni.
- `video`: mevcut görsel/video editörü taslağı.
- `videoStudio`: sahne, altyazı metni, anlatıcı ve ses URL ayarları.
- Sonraki aşamalarda `pdf`, `presentation`, `exam`, `subtitles` veri alanları eklenecek.

## Servis API'si
`window.DALProjectStore`:
- `saveProject(project)`, `getProject(id)`, `listProjects()`, `deleteProject(id)`
- `saveAsset(asset)`, `listAssets(projectId)`, `deleteAsset(id)`
- `exportProject(id)`, `importProject(file)`, `storageEstimate()`

## Veri güvenliği ve sınırlar
- Veriler varsayılan olarak cihazın/tarayıcının IndexedDB alanında kalır; otomatik bulut eşitlemesi yoktur.
- Tarayıcı verisi temizlenirse yedek alınmamış projeler kaybolabilir.
- Proje yedeği JSON dosyasıdır; medya verileri base64 olarak paketlenir ve dosya boyutu büyüyebilir.
- API anahtarları istemci koduna gömülmemelidir. Güvenli yapay zekâ API erişimi için ileride backend/proxy gerekir.
- Aşama 1'de PDF, PPTX ve otomatik konuşma tanıma motorları yalnızca entegrasyon noktasıdır; üretim motorları sonraki aşamalardadır.

## Geliştirme ilkeleri
1. Yalnızca bu repository üzerinde çalış.
2. Mevcut görsel/ses/video davranışlarını koru.
3. Modüller arası veri geçişini ortak proje kimliği ve servis üzerinden yap.
4. Yeni modülleri ayrı JS/CSS dosyalarına ayır; ana HTML'i büyütmekten kaçın.
5. Her değişiklikte ID çakışması, JS sözdizimi, mobil görünüm ve proje geri yükleme testlerini çalıştır.

## Aşama 3 — Eğitim çıktıları
- `js/learning-outputs.js` PDF ders notu, PowerPoint sunumu ve soru bankası akışlarını yönetir.
- PDF çıktısı, A4 biçimli yazdırma penceresi üzerinden tarayıcının PDF kaydetme özelliğini kullanır.
- PowerPoint dışa aktarma, PptxGenJS kütüphanesini CDN üzerinden dinamik yükler; internet bağlantısı gerekir.
- Sınav soruları, seçenekleri, doğru cevapları ve zorluk düzeyleri `data.exam.questions` altında saklanır.
- Üretilen çıktıların içerikleri kullanıcı tarafından kontrol edilip düzenlenmelidir.


## Aşama 4 — Ses ve video üretim akışı
- `js/media-workflow.js` eğitim metnini düzenlenebilir video sahnelerine böler; sahne yoğunluğu, hedef süre ve mevcut sahneleri değiştirme/sonuna ekleme seçilebilir.
- Ses stüdyosunda ses listesi filtreleri (Türkçe, kadın, erkek), anlatım karakteri, konuşma hızı, ton/perde ve ses seviyesi ayarları sunulur.
- Güncellenen Colab Edge-TTS örnek kodu hız, perde ve ses seviyesi değerlerini `/ses_uret` uç noktasına alır. Kod değiştiği için mevcut Colab oturumu eskiyse yeni kodla yeniden başlatılmalıdır.
- Üretilen MP3, CORS/erişim izinleri elverdiğinde ortak IndexedDB varlık deposuna kaydedilir; dosya erişimi engellenirse indirme bağlantısı kullanılabilir.
- Ses ayarları ve MP3 varlık bilgisi `data.voiceStudio` altında, video sahneleri ise mevcut `data.videoStudio` alanında tutulur.
- Ses/video aktarımı mevcut `pending_video_audio`, `DAL_IMPORT_AUDIO` ve video sahne oluşturma akışlarıyla uyumludur.
- Metinden sahne üretimi yerel ve kural tabanlıdır; otomatik görsel üretimi veya bulut AI hizmeti değildir. Her sahneye görsel bağlantısı eklenmeli ve çıktıdan önce gözden geçirilmelidir.
