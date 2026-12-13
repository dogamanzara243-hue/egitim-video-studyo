/* DAL Education Studio — Phase 4: education text to scenes, voice controls and media persistence. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const activeId = () => localStorage.getItem("dal_active_project_id") || "active";
  const store = () => window.DALProjectStore;
  const status = (id, message, error = false) => {
    const el = $(id);
    if (!el) return;
    el.textContent = message;
    el.className = "text-xs " + (error ? "text-rose-300" : "text-emerald-300");
  };
  const safeName = value => String(value || "DAL").replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ_-]+/gi,"-").replace(/^-|-$/g,"").slice(0,60);

  function addVoiceControls() {
    const root = $("voice-scriptText")?.parentElement;
    if (!root || $("dal-voice-controls")) return;
    const panel = document.createElement("section");
    panel.id = "dal-voice-controls";
    panel.className = "mt-4 rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-3";
    panel.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-sm text-indigo-200">🎚️ Ayrıntılı seslendirme ayarları</strong><span class="text-[10px] text-slate-400">Seçimler üretime ve proje kaydına aktarılır</span></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label class="text-xs text-slate-300">Ses karakteri
          <select id="dal-voice-preset" class="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2.5">
            <option value="natural">Doğal anlatım</option><option value="calm">Sakin / yavaş anlatım</option><option value="energetic">Canlı / enerjik anlatım</option><option value="formal">Resmî / eğitim anlatımı</option>
          </select>
        </label>
        <label class="text-xs text-slate-300">Ses listesi filtresi
          <select id="dal-voice-filter" class="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2.5">
            <option value="all">Tüm sesler</option><option value="tr">Türkçe sesler</option><option value="female">Kadın sesleri</option><option value="male">Erkek sesleri</option>
          </select>
        </label>
        <label class="text-xs text-slate-300">Ton / perde <span id="dal-voice-pitch-label" class="text-indigo-300">0 Hz</span>
          <input id="dal-voice-pitch" type="range" min="-20" max="20" step="2" value="0" class="w-full mt-2 accent-indigo-400"/>
        </label>
        <label class="text-xs text-slate-300">Ses seviyesi <span id="dal-voice-volume-label" class="text-indigo-300">0%</span>
          <input id="dal-voice-volume" type="range" min="-20" max="20" step="5" value="0" class="w-full mt-2 accent-indigo-400"/>
        </label>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-voice-quick="male" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs">Erkek ses</button>
        <button type="button" data-voice-quick="female" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs">Kadın ses</button>
        <button type="button" data-voice-quick="turkish" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs">Türkçe sesler</button>
        <button type="button" id="dal-voice-save" class="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-3 py-2 text-xs font-bold">🎧 MP3'ü projeye kaydet</button>
      </div>
      <p id="dal-voice-status" class="text-xs text-slate-400" role="status">Ton ve ses seviyesi ayarları, güncel Colab ses motoru ile uygulanır.</p>
    `;
    root.append(panel);

    const pitch = $("dal-voice-pitch"), volume = $("dal-voice-volume");
    pitch.addEventListener("input", () => $("dal-voice-pitch-label").textContent = (Number(pitch.value) > 0 ? "+" : "") + pitch.value + " Hz");
    volume.addEventListener("input", () => $("dal-voice-volume-label").textContent = (Number(volume.value) > 0 ? "+" : "") + volume.value + "%");
    $("dal-voice-preset").addEventListener("change", () => {
      const preset = $("dal-voice-preset").value;
      const rate = $("voice-rateInput");
      if (rate) rate.value = preset === "calm" ? -10 : preset === "energetic" ? 15 : preset === "formal" ? 0 : 5;
      rate?.dispatchEvent(new Event("input", {bubbles:true}));
      pitch.value = preset === "calm" ? -2 : preset === "energetic" ? 4 : 0;
      pitch.dispatchEvent(new Event("input", {bubbles:true}));
      status("dal-voice-status", "Ses karakteri ayarlandı. Üretmeden önce dinleyip kontrol edin.");
    });
    $("dal-voice-filter").addEventListener("change", () => {
      const filter = $("dal-voice-filter").value;
      const search = $("voice-voiceSearch");
      if (!search) return;
      search.value = filter === "tr" || filter === "turkish" ? "tr-" : filter === "female" ? "Kadın" : filter === "male" ? "Erkek" : "";
      search.dispatchEvent(new Event("input", {bubbles:true}));
    });
    panel.querySelectorAll("[data-voice-quick]").forEach(button => button.addEventListener("click", () => {
      const kind = button.dataset.voiceQuick;
      const search = $("voice-voiceSearch");
      if (search) {
        search.value = kind === "turkish" ? "tr-" : kind === "female" ? "Kadın" : "Erkek";
        search.dispatchEvent(new Event("input", {bubbles:true}));
      }
      status("dal-voice-status", "Ses listesi filtresi uygulandı. Listeden istediğiniz sesi seçin.");
    }));
    $("dal-voice-save").addEventListener("click", saveGeneratedAudio);
  }

  async function saveGeneratedAudio() {
    const audio = $("voice-resultAudio");
    const url = audio?.currentSrc || audio?.src || "";
    if (!url) return status("dal-voice-status", "Önce seslendirme üretin.", true);
    if (!store()) return status("dal-voice-status", "Proje deposu yüklenemedi.", true);
    const button = $("dal-voice-save");
    button.disabled = true;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Ses dosyasına erişilemedi (" + response.status + ").");
      const blob = await response.blob();
      if (!blob.size) throw new Error("Ses dosyası boş döndü.");
      const projectId = activeId();
      const record = await store().saveAsset({
        projectId, kind:"audio", name:safeName($("edu-title")?.value || "DAL-seslendirme") + ".mp3",
        mimeType:blob.type || "audio/mpeg", blob,
        metadata:{source:"voice-studio",voice:$("voice-voiceSelect")?.value || "",rate:$("voice-rateInput")?.value || "5",pitch:$("dal-voice-pitch")?.value || "0",volume:$("dal-voice-volume")?.value || "0",text:$("voice-scriptText")?.value || ""}
      });
      const p = await store().getProject(projectId);
      await store().saveProject({id:projectId,name:p?.name || $("edu-title")?.value || "Yeni Eğitim Projesi",data:{...(p?.data||{}),voiceStudio:{assetId:record.id,name:record.name,voice:$("voice-voiceSelect")?.value || "",rate:$("voice-rateInput")?.value || "5",pitch:$("dal-voice-pitch")?.value || "0",volume:$("dal-voice-volume")?.value || "0",savedAt:new Date().toISOString()}}});
      window.dispatchEvent(new Event("dal:project-updated"));
      status("dal-voice-status", "MP3 aktif projeye kaydedildi. Arşivden yedek alabilirsiniz.");
    } catch (error) {
      status("dal-voice-status", "Projeye kaydedilemedi: " + error.message + " İndirme bağlantısını kullanarak dosyayı cihazınıza kaydedebilirsiniz.", true);
    } finally { button.disabled = false; }
  }

  function addVideoSceneBuilder() {
    const container = $("video-scenesContainer");
    if (!container || $("dal-scene-builder")) return;
    const panel = document.createElement("section");
    panel.id = "dal-scene-builder";
    panel.className = "rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 space-y-3";
    panel.innerHTML = `
      <div><strong class="text-sm text-emerald-200">🧩 Eğitim metninden video sahneleri oluştur</strong><p class="text-xs text-slate-400 mt-1">Metni anlamlı parçalara ayırır. Her sahnenin görsel bağlantısını ve altyazısını daha sonra düzenleyebilirsiniz.</p></div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <label class="text-xs text-slate-300">Sahne başına hedef süre
          <select id="dal-scene-duration" class="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2.5"><option value="5">5 saniye</option><option value="7" selected>7 saniye</option><option value="10">10 saniye</option><option value="12">12 saniye</option></select>
        </label>
        <label class="text-xs text-slate-300">Metin yoğunluğu
          <select id="dal-scene-density" class="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2.5"><option value="short">Kısa (1-2 cümle)</option><option value="medium" selected>Dengeli (2-3 cümle)</option><option value="long">Ayrıntılı (3-5 cümle)</option></select>
        </label>
        <label class="text-xs text-slate-300">Mevcut sahneler
          <select id="dal-scene-mode" class="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2.5"><option value="replace">Değiştir</option><option value="append">Sonuna ekle</option></select>
        </label>
      </div>
      <div class="flex flex-wrap gap-2">
        <button id="dal-scenes-from-education" type="button" class="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold">📚 Eğitim metninden sahne çıkar</button>
        <button id="dal-scenes-from-voice" type="button" class="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-bold">🎙️ Ses metninden sahne çıkar</button>
      </div>
      <p id="dal-scene-status" class="text-xs text-slate-400" role="status">Sahne üretimi mevcut metin üzerinden yerel olarak yapılır; harici AI çağrısı yapmaz.</p>
    `;
    container.parentNode.insertBefore(panel, container);

    const splitText = (text, density) => {
      const sentences = String(text || "").replace(/\r/g,"\n").split(/(?<=[.!?。])\s+|\n+/).map(x=>x.trim()).filter(Boolean);
      const target = density === "short" ? 2 : density === "long" ? 5 : 3;
      const chunks = [];
      for (let i=0;i<sentences.length;i+=target) chunks.push(sentences.slice(i,i+target).join(" "));
      return chunks.filter(Boolean);
    };
    function generate(source) {
      const text = source === "voice" ? $("voice-scriptText")?.value : $("edu-content")?.value;
      const clean = String(text || "").trim();
      if (!clean) return status("dal-scene-status", source === "voice" ? "Önce ses metnini girin." : "Önce Eğitim modülünde ders metni oluşturun.", true);
      const chunks = splitText(clean, $("dal-scene-density").value);
      if (!chunks.length) return status("dal-scene-status", "Metinden sahne çıkarılamadı.", true);
      if (chunks.length > 40) return status("dal-scene-status", "Metin 40'tan fazla sahne oluşturuyor. Metni kısaltın veya daha yoğun bölümleme seçin.", true);
      if ($("dal-scene-mode").value === "replace") container.innerHTML = "";
      const duration = Number($("dal-scene-duration").value) || 7;
      chunks.forEach((chunk,index) => {
        $("video-addSceneBtn")?.click();
        const card = container.lastElementChild;
        if (!card) return;
        const cap = card.querySelector(".scene-cap");
        const sub = card.querySelector(".scene-subtitle");
        const dur = card.querySelector(".scene-dur");
        if (cap) cap.value = chunk;
        if (sub) sub.value = chunk;
        if (dur) dur.value = String(duration);
        cap?.dispatchEvent(new Event("input",{bubbles:true}));
      });
      const total = chunks.length * duration;
      status("dal-scene-status", chunks.length + " sahne oluşturuldu • Tahmini süre " + total + " saniye. Görsel bağlantılarını ekleyip sahneleri gözden geçirin.");
      $("video-scenesContainer")?.dispatchEvent(new Event("input",{bubbles:true}));
      $("video-previewBtn")?.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
    $("dal-scenes-from-education").addEventListener("click",()=>generate("education"));
    $("dal-scenes-from-voice").addEventListener("click",()=>generate("voice"));
  }

  function enhanceVideoVoiceTransfer() {
    const send = $("voice-sendScriptToVideoBtn");
    if (!send || send.dataset.dalEnhanced) return;
    send.dataset.dalEnhanced = "1";
    // Existing handler continues to transfer the MP3 URL and script. This listener
    // adds the selected voice settings to the same pending transfer record.
    send.addEventListener("click", () => {
      try {
        const raw = localStorage.getItem("pending_video_audio");
        if (!raw) return;
        const data = JSON.parse(raw);
        data.pitch = $("dal-voice-pitch")?.value || "0";
        data.volume = $("dal-voice-volume")?.value || "0";
        data.preset = $("dal-voice-preset")?.value || "natural";
        localStorage.setItem("pending_video_audio", JSON.stringify(data));
      } catch (_) {}
    });
  }

  function persistVoiceSettings() {
    const ids = ["voice-voiceSelect","voice-rateInput","dal-voice-pitch","dal-voice-volume","dal-voice-preset"];
    ids.forEach(id => {
      const el=$(id);
      if (!el || el.dataset.dalVoicePersistBound) return;
      el.dataset.dalVoicePersistBound="1";
      el.addEventListener("change", async () => {
        if (!store()) return;
        try {
          const projectId=activeId(), p=await store().getProject(projectId);
          const settings={voice:$("voice-voiceSelect")?.value||"",rate:$("voice-rateInput")?.value||"5",pitch:$("dal-voice-pitch")?.value||"0",volume:$("dal-voice-volume")?.value||"0",preset:$("dal-voice-preset")?.value||"natural",updatedAt:new Date().toISOString()};
          await store().saveProject({id:projectId,name:p?.name||$("edu-title")?.value||"Yeni Eğitim Projesi",data:{...(p?.data||{}),voiceStudio:{...(p?.data?.voiceStudio||{}),...settings}}});
        } catch (_) {}
      });
    });
  }

  function init() {
    addVoiceControls();
    addVideoSceneBuilder();
    enhanceVideoVoiceTransfer();
    persistVoiceSettings();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
  // Module script order and the legacy inline modules can differ on some browsers.
  let attempts=0;
  const retry=setInterval(()=>{init();if(($("dal-scene-builder")&&$("dal-voice-controls"))||++attempts>20)clearInterval(retry);},250);
})();
