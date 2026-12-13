/* DAL Education Studio — Phase 3: learning materials, slides and assessment. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const store = () => window.DALProjectStore;
  const activeId = () => localStorage.getItem("dal_active_project_id") || "active";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);

  async function readProject() {
    return store() ? await store().getProject(activeId()) : null;
  }
  async function patchData(key, value) {
    if (!store()) throw new Error("Proje arşivi yüklenemedi.");
    const id = activeId();
    const p = await store().getProject(id);
    await store().saveProject({
      id, name: p?.name || $("edu-title")?.value || "Yeni Eğitim Projesi",
      data: { ...(p?.data || {}), [key]: value }
    });
  }
  function education() {
    return {
      title: $("edu-title")?.value.trim() || "Eğitim Notları",
      objectives: $("edu-objectives")?.value || "",
      content: $("edu-content")?.value || ""
    };
  }
  function printable(title, body, landscape = false, targetWindow = null) {
    const w = targetWindow || window.open("", "_blank");
    if (!w) throw new Error("Yeni pencere açılamadı. Tarayıcıda açılır pencere izni verin.");
    w.document.open();
    w.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page{size:A4 ${landscape ? "landscape" : "portrait"};margin:18mm}
      body{font:12pt/1.55 Arial,sans-serif;color:#172033;max-width:900px;margin:0 auto}
      h1{font-size:24pt;margin:0 0 8px}h2{font-size:16pt;margin:22px 0 8px;color:#243b63}
      pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
      .meta{color:#526078;font-size:10pt;margin-bottom:20px}
      .toolbar{position:sticky;top:0;background:#fff;padding:12px 0;border-bottom:1px solid #ddd}
      button{padding:10px 16px;font-weight:bold}@media print{.toolbar{display:none}}
    </style></head><body><div class="toolbar"><button onclick="window.print()">Yazdır / PDF olarak kaydet</button></div>${body}</body></html>`);
    w.document.close();
    return w;
  }
  $("pdf-build")?.addEventListener("click", async () => {
    try {
      const e = education();
      if (!e.content.trim() && !e.objectives.trim()) throw new Error("Önce Eğitim modülünde içerik oluşturun.");
      const popup = window.open("", "_blank");
      if (!popup) throw new Error("Yeni pencere açılamadı. Tarayıcıda açılır pencere izni verin.");
      await patchData("pdf", { title:e.title, generatedAt:new Date().toISOString(), format:"A4-print" });
      const body = `<h1>${esc(e.title)}</h1><div class="meta">DAL Eğitim Video Stüdyosu • Ders notu</div><h2>Eğitimin amacı ve kazanımlar</h2><pre>${esc(e.objectives || "Belirtilmedi.")}</pre><h2>Ders içeriği</h2><pre>${esc(e.content || "Belirtilmedi.")}</pre>`;
      printable(e.title + " - Ders Notu", body, false, popup);
      $("pdf-status").textContent = "Ders notu yazdırma penceresinde açıldı. Yazdır menüsünden PDF olarak kaydedebilirsiniz.";
    } catch(e) { $("pdf-status").textContent = e.message; }
  });
  $("pdf-preview-current")?.addEventListener("click", async () => {
    const e=education();const pre=$("pdf-source-preview");
    pre.textContent=[e.title,e.objectives,e.content].filter(Boolean).join("\n\n");
    pre.classList.toggle("hidden");
  });

  function makeSlides() {
    const e=education();
    const source=[e.objectives,e.content].filter(Boolean).join("\n\n");
    if(!source.trim()) throw new Error("Önce Eğitim modülünde ders içeriği oluşturun.");
    const title=$("presentation-title")?.value.trim() || e.title;
    const chunks=source.split(/\n(?=\d+[.)]\s|[A-ZÇĞİÖŞÜ][A-ZÇĞİÖŞÜ \-/]{5,}$)/).map(x=>x.trim()).filter(Boolean);
    const sections=chunks.length>1?chunks:lines(source).reduce((acc,line)=>{if(!acc.length||acc[acc.length-1].length>700)acc.push([]);acc[acc.length-1].push(line);return acc;},[]).map(a=>a.join("\n"));
    return {title,slides:[{title,body:"Eğitim sunumu\n\n"+title},...sections.map((body,i)=>({title:"Bölüm "+(i+1),body:body.slice(0,1800)}))]};
  }
  $("presentation-preview")?.addEventListener("click", () => {
    try {
      const data=makeSlides();
      $("presentation-preview-list").replaceChildren();
      data.slides.forEach((s,i)=>{
        const card=document.createElement("div");card.className="rounded-xl border border-slate-700 bg-slate-950 p-3";
        const h=document.createElement("div");h.className="font-bold text-sm text-amber-200";h.textContent=(i+1)+". "+s.title;
        const p=document.createElement("pre");p.className="whitespace-pre-wrap text-xs text-slate-300 mt-2";p.textContent=s.body;
        card.append(h,p);$("presentation-preview-list").append(card);
      });
      $("presentation-preview-list").classList.remove("hidden");
      $("presentation-status").textContent=data.slides.length+" slayt taslağı hazır.";
    } catch(e) {$("presentation-status").textContent=e.message;}
  });
  $("presentation-export")?.addEventListener("click", async () => {
    try {
      const data=makeSlides();
      $("presentation-status").textContent="PowerPoint dosyası hazırlanıyor…";
      const mod=await import("https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.es.js");
      const PptxGenJS=mod.default || mod;
      const pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";pptx.author="DAL Eğitim Video Stüdyosu";pptx.subject="Eğitim sunumu";pptx.title=data.title;
      data.slides.forEach((s,i)=>{
        const slide=pptx.addSlide();slide.background={color:"0B1220"};
        slide.addText(s.title,{x:0.65,y:0.45,w:12,h:0.7,fontFace:"Aptos Display",fontSize:i===0?30:24,bold:true,color:"FBBF24",margin:0.05});
        slide.addText(s.body,{x:0.8,y:1.45,w:11.6,h:5.2,fontFace:"Aptos",fontSize:16,color:"E2E8F0",breakLine:false,fit:"shrink",valign:"top",margin:0.08});
        slide.addText((i+1)+" / "+data.slides.length,{x:11.8,y:7.05,w:0.8,h:0.25,fontSize:9,color:"94A3B8",align:"right"});
      });
      await pptx.writeFile({fileName:data.title.replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ_-]+/gi,"-")+".pptx"});
      await patchData("presentation",{title:data.title,slideCount:data.slides.length,generatedAt:new Date().toISOString()});
      $("presentation-status").textContent=data.slides.length+" slaytlı PPTX indirildi.";
    } catch(e) {$("presentation-status").textContent="Sunum oluşturulamadı: "+e.message;}
  });

  let questions=[];
  function renderQuestions() {
    const root=$("exam-bank-list");root.replaceChildren();
    if(!questions.length){root.innerHTML='<p class="text-xs text-slate-500">Henüz soru eklenmedi.</p>';return;}
    questions.forEach((q,i)=>{
      const card=document.createElement("div");card.className="rounded-xl border border-slate-700 bg-slate-950 p-3 space-y-2";
      const head=document.createElement("div");head.className="flex justify-between gap-2";
      const title=document.createElement("strong");title.className="text-sm";title.textContent=(i+1)+". "+q.text;
      const del=document.createElement("button");del.type="button";del.className="text-rose-300 text-xs";del.textContent="Sil";del.addEventListener("click",()=>{questions.splice(i,1);renderQuestions();});
      head.append(title,del);card.append(head);
      q.options.forEach((o,j)=>{const p=document.createElement("p");p.className="text-xs "+(j===q.correct?"text-emerald-300 font-bold":"text-slate-400");p.textContent=String.fromCharCode(65+j)+") "+o+(j===q.correct?" ✓":"");card.append(p);});
      const meta=document.createElement("p");meta.className="text-[10px] text-slate-500";meta.textContent="Düzey: "+q.level;card.append(meta);root.append(card);
    });
  }
  async function persistExam() {
    await patchData("exam",{questions,updatedAt:new Date().toISOString()});
    $("exam-status").textContent=questions.length+" soru proje arşivine kaydedildi.";
  }
  $("exam-add")?.addEventListener("click", async () => {
    const text=$("exam-question")?.value.trim();
    const options=["a","b","c","d"].map(k=>$("exam-option-"+k)?.value.trim()||"");
    const correct=$("exam-correct")?.value||"0";
    if(!text||options.some(x=>!x)){ $("exam-status").textContent="Soru ve dört seçeneğin tamamını doldurun.";return; }
    questions.push({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),text,options,correct:Number(correct),level:$("exam-level")?.value||"Orta"});
    ["exam-question","exam-option-a","exam-option-b","exam-option-c","exam-option-d"].forEach(id=>$(id).value="");
    renderQuestions();
    try{await persistExam();}catch(e){$("exam-status").textContent="Soru eklendi ancak kaydedilemedi: "+e.message;}
  });
  $("exam-save")?.addEventListener("click",()=>persistExam().catch(e=>$("exam-status").textContent=e.message));
  $("exam-print")?.addEventListener("click",()=>{
    if(!questions.length){$("exam-status").textContent="Önce soru bankasına soru ekleyin.";return;}
    const title=$("edu-title")?.value.trim()||"Eğitim Sınavı";
    const qs=questions.map((q,i)=>`<h2>${i+1}. ${esc(q.text)}</h2>${q.options.map((o,j)=>`<p>${String.fromCharCode(65+j)}) ${esc(o)}</p>`).join("")}`).join("");
    const key=questions.map((q,i)=>(i+1)+". "+String.fromCharCode(65+q.correct)).join("<br>");
    printable(title+" - Sınav",`<h1>${esc(title)} — Değerlendirme Sınavı</h1><p>Ad Soyad: ____________________ &nbsp; Tarih: __________</p>${qs}<hr><h2>Cevap Anahtarı (Eğitmen nüshası)</h2><p>${key}</p>`);
  });
  async function loadExam() {
    const p=await readProject();questions=Array.isArray(p?.data?.exam?.questions)?p.data.exam.questions:[];
    renderQuestions();
  }
  window.addEventListener("dal:project-updated",()=>loadExam().catch(()=>{}));
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>loadExam().catch(()=>{}),{once:true});else loadExam().catch(()=>{});
})();
