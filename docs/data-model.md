# DAL Eğitim Projesi — Veri Modeli (v1)

```ts
type DALProject = {
  id: string;
  name: string;
  description?: string;
  createdAt: string;  // ISO-8601
  updatedAt: string;  // ISO-8601
  status: "draft" | "ready" | "archived";
  schemaVersion: 1;
  data: {
    education?: {
      title: string;
      objectives: string;
      content: string;
    };
    educationMeta?: {
      audience?: string;
      level?: string;
      duration?: number;
      mode?: string;
      prerequisites?: string;
      topics?: string;
      purpose?: string;
    };
    video?: Record<string, unknown>;
    videoStudio?: {
      scenes: Array<{
        img: string;
        cap: string;
        dur: number;
        timingWeight?: number | "";
        subtitle?: string;
      }>;
      voice?: string;
      style?: string;
      transition?: string;
      musicUrl?: string;
      narrationUrl?: string;
    };
    subtitles?: Record<string, unknown>;
    pdf?: Record<string, unknown>;
    presentation?: Record<string, unknown>;
    exam?: {
      questions?: Array<{
        id: string;
        text: string;
        options: string[];
        correct: number;
        level: string;
      }>;
      updatedAt?: string;
    };
  };
};

type DALAsset = {
  id: string;
  projectId: string;
  kind: "image" | "audio" | "video" | "document" | "other";
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
  blob: Blob;
  metadata?: Record<string, unknown>;
};
```

## Saklama kuralları
- Proje kaydı `projects` object store içinde `id` anahtarıyla tutulur.
- Dosyalar `assets` object store içinde tutulur; `projectId` indeksiyle projeye bağlanır.
- Modüller yalnızca kendi veri alanını günceller; diğer modül verileri korunur.
- Büyük medya dosyaları mümkün olduğunca `Blob` olarak `assets` içinde tutulur.
- Dışa aktarma, proje kaydı ile bağlı medya varlıklarını tek bir `.dalproject.json` yedeğine paketler.
