/* DAL Education Studio — Phase 2 lesson planner.
   Generates an editable instructional draft locally; it does not call an AI service. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const store = () => window.DALProjectStore;
  const activeId = () => localStorage.getItem("dal_active_project_id") || "active";

  const clean = value => String(value || "").trim();
  const splitTopics = value => clean(value).split(/[\n;•]+/).map(x => x.trim()).filter(Boolean);

  function makePlan(input) {
    const title = input.title || "Yeni Eğitim";
    const audience = input.audience || "Eğitime katılan personel";
    const level = input.level || "Temel";
    const duration = Math.max(1, Number(input.duration) || 60);
    const mode = input.mode || "Yüz yüze";
    const prerequisites = input.prerequisites || "Ön koşul belirtilmedi.";
    const topicList = splitTopics(input.topics);
    const topics = topicList.length ? topicList : [
      "Konuya giriş ve temel kavramlar",
      "Görev, rol ve sorumluluklar",
      "Uygulama esasları ve kontrol noktaları",
      "Değerlendirme ve genel tekrar"
    ];
    const minutes = topics.map((_, i) => Math.max(5, Math.floor(duration / topics.length) + (i < duration % topics.length ? 1 : 0)));
    const purpose = input.purpose || title + " konusunda katılımcıların temel bilgi ve uygulama farkındalığını geliştirmek.";
    const outcomes = [
      title + " konusunun temel kavramlarını açıklar.",
      "Konu kapsamındaki temel görev, rol ve sorumlulukları sıralar.",
      "Öğrenilen bilgileri verilen örnek olay veya senaryo üzerinde uygular.",
      "Uygulama öncesi kontrol ve değerlendirme gerekliliklerini belirtir."
    ];
    const objectiveText = [
      "EĞİTİMİN AMACI",
      purpose,
      "",
      "HEDEF KİTLE VE DÜZEY",
      audience + " • " + level + " düzey • " + duration + " dakika • " + mode,
      "",
      "ÖĞRENME KAZANIMLARI",
      ...outcomes.map((x, i) => (i + 1) + ". " + x),
      "",
      "ÖN KOŞULLAR",
      prerequisites
    ].join("\n");

    const outline = topics.map((topic, i) => {
      const n = i + 1;
      return n + ". " + topic + " (" + minutes[i] + " dk)";
    }).join("\n");

    const script = [
      "EĞİTİM DERS PLANI VE EĞİTMEN ANLATIM TASLAĞI",
      title.toLocaleUpperCase("tr-TR"),
      "",
      "Eğitim süresi: " + duration + " dakika",
      "Hedef kitle: " + audience,
      "Düzey: " + level,
      "Yöntem: " + mode,
      "",
      "1. AÇILIŞ VE HAZIRLIK (yaklaşık 5 dakika)",
      "Eğitmen katılımcıları karşılar, eğitimin başlığını ve kapsamını açıklar. Katılımcılara bu eğitimin hangi ihtiyaca cevap verdiği anlatılır. Ön bilgileri görmek için kısa bir başlangıç sorusu yöneltilir: “" + title + " konusunda şu anda en çok hangi noktada desteğe ihtiyaç duyuyorsunuz?”",
      "",
      "2. EĞİTİMİN AMACI VE KAZANIMLAR",
      purpose,
      "Eğitimin sonunda katılımcıların aşağıdaki kazanımları göstermesi beklenir:",
      ...outcomes.map((x, i) => "• " + x),
      "",
      "3. KONU AKIŞI",
      outline,
      "",
      ...topics.flatMap((topic, i) => [
        (i + 1) + ". KONU: " + topic.toLocaleUpperCase("tr-TR"),
        "Önerilen süre: " + minutes[i] + " dakika",
        "Eğitmen anlatımı: “Şimdi " + topic + " başlığını ele alacağız. Öncelikle bu başlığın eğitim hedefi içindeki yerini açıklayalım. Katılımcıların bu bölümde bilmesi gereken temel noktalar; kavramları doğru tanımlamak, görev ve sorumlulukları ayırt etmek, uygulama öncesinde gerekli kontrolleri yapmak ve karşılaşılan durumu uygun usulle değerlendirmektir. Anlatım sırasında kurumun güncel talimatları, onaylı eğitim dokümanları ve ilgili mevzuat esas alınmalıdır.”",
        "Eğitmen etkinliği: Konuyla ilgili bir örnek olay verin; katılımcılardan izlenecek yaklaşımı gerekçeleriyle açıklamalarını isteyin.",
        "Kontrol sorusu: “" + topic + " başlığında dikkat edilmesi gereken en önemli üç nokta nedir?”",
        ""
      ]),
      "4. UYGULAMA / PEKİŞTİRME",
      "Katılımcılara eğitim hedefiyle uyumlu kısa bir örnek olay veya masa başı senaryo sunulur. Katılımcılardan izlenecek adımları sıralamaları ve kararlarının gerekçesini açıklamaları istenir. Eğitmen, yanıtları öğrenme kazanımlarıyla karşılaştırarak geri bildirim verir.",
      "",
      "5. ÖLÇME VE DEĞERLENDİRME",
      "• Başlangıç sorusuyla ön bilgi düzeyi gözlemlenir.",
      "• Her konu sonunda kontrol soruları yöneltilir.",
      "• Kapanışta kısa bir bilgi kontrolü veya uygulama değerlendirmesi yapılır.",
      "• Eksik kalan öğrenme noktaları tekrar edilir.",
      "",
      "6. KAPANIŞ",
      "Eğitmen ana mesajları özetler, katılımcı sorularını yanıtlar ve eğitimin kazanımlarını tekrar eder. Kullanılan kaynak ve talimatların güncelliği hatırlatılır.",
      "",
      "EĞİTMEN İÇİN KAYNAK / DOĞRULAMA NOTU",
      "Bu metin, girilen bilgilere göre yerel olarak oluşturulmuş düzenlenebilir bir eğitim taslağıdır; uzman/kurum onaylı doküman veya yapay zekâ tarafından doğrulanmış teknik içerik değildir. Özellikle arama-kurtarma, iş güvenliği, sağlık, askerî görev ve diğer yüksek riskli konularda tüm teknik adımlar, eşikler, ekipman kullanımı ve müdahale usulleri yürürlükteki resmî talimatlar ve yetkili eğitmenlerce doğrulanmalıdır."
    ].join("\n");
    return { objectiveText, script, topics, minutes, purpose, outcomes };
  }

  async function saveMeta(meta) {
    if (!store()) return;
    const id = activeId();
    const current = await store().getProject(id);
    await store().saveProject({
      id,
      name: clean($("edu-title")?.value) || current?.name || "Yeni Eğitim Projesi",
      data: { ...(current?.data || {}), educationMeta: meta }
    });
  }

  async function loadMeta() {
    if (!store()) return;
    const p = await store().getProject(activeId());
    const m = p?.data?.educationMeta || {};
    if ($("edu-audience")) $("edu-audience").value = m.audience || "";
    if ($("edu-level")) $("edu-level").value = m.level || "Temel";
    if ($("edu-duration")) $("edu-duration").value = m.duration || 60;
    if ($("edu-mode")) $("edu-mode").value = m.mode || "Yüz yüze";
    if ($("edu-prerequisites")) $("edu-prerequisites").value = m.prerequisites || "";
    if ($("edu-topics")) $("edu-topics").value = m.topics || "";
    if ($("edu-purpose")) $("edu-purpose").value = m.purpose || "";
  }

  function collect() {
    return {
      title: clean($("edu-title")?.value),
      audience: clean($("edu-audience")?.value),
      level: $("edu-level")?.value || "Temel",
      duration: Number($("edu-duration")?.value) || 60,
      mode: $("edu-mode")?.value || "Yüz yüze",
      prerequisites: clean($("edu-prerequisites")?.value),
      topics: clean($("edu-topics")?.value),
      purpose: clean($("edu-purpose")?.value)
    };
  }

  $("edu-generate")?.addEventListener("click", async () => {
    const input = collect();
    if (!input.title) {
      $("edu-title")?.focus();
      $("edu-status").textContent = "Önce eğitim başlığını girin.";
      return;
    }
    const plan = makePlan(input);
    $("edu-objectives").value = plan.objectiveText;
    $("edu-content").value = plan.script;
    $("edu-objectives").dispatchEvent(new Event("input", { bubbles: true }));
    $("edu-content").dispatchEvent(new Event("input", { bubbles: true }));
    try {
      await saveMeta(input);
      $("edu-save")?.click();
      $("edu-status").textContent = "Ders planı oluşturuldu. Taslak üzerinde düzenleme yapabilirsiniz.";
    } catch (error) {
      $("edu-status").textContent = "Taslak oluşturuldu; kayıt sırasında hata: " + error.message;
    }
  });

  $("edu-send-voice")?.addEventListener("click", () => {
    const text = [clean($("edu-title")?.value), clean($("edu-content")?.value)].filter(Boolean).join("\n\n");
    if (!text) {
      $("edu-status").textContent = "Önce eğitim içeriği oluşturun veya yazın.";
      return;
    }
    const target = $("voice-scriptText");
    if (target) target.value = text;
    document.querySelector('[data-tab="voice"]')?.click();
    if ($("edu-status")) $("edu-status").textContent = "Eğitmen anlatım metni Ses modülüne aktarıldı.";
  });

  $("edu-send-subtitles")?.addEventListener("click", () => {
    const text = clean($("edu-content")?.value);
    if (!text) {
      $("edu-status").textContent = "Önce eğitim içeriği oluşturun veya yazın.";
      return;
    }
    const target = $("subtitle-text");
    if (target) target.value = text.split(/(?<=[.!?])\s+/).filter(Boolean).join("\n");
    document.querySelector('[data-tab="subtitles"]')?.click();
    $("edu-status").textContent = "Metin Altyazı modülüne aktarıldı. Zaman kodları SRT çıktısında taslak olarak oluşturulur.";
  });

  $("edu-purpose")?.addEventListener("input", () => {
    if ($("edu-status")) $("edu-status").textContent = "Eğitim bilgileri değişti; yeniden taslak oluşturabilirsiniz.";
  });
  window.addEventListener("dal:project-updated", () => loadMeta().catch(() => {}));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => loadMeta().catch(() => {}), { once: true });
  else loadMeta().catch(() => {});
})();
