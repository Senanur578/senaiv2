"use client";

import React, { useState } from "react";
import { Upload, Sparkles, SlidersHorizontal, Image as ImageIcon } from "lucide-react";
import Image from "next/image";

export default function GeneratorPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState("");
  const [results, setResults] = useState<string[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleGenerate = async () => {
    if (!selectedFile) {
      alert("Lütfen önce bir ürün görseli yükleyin.");
      return;
    }
    
    setIsGenerating(true);
    setResults([]); // Önceki sonuçları temizle

    try {
      const formData = new FormData();
      formData.append("image", selectedFile);
      formData.append("prompt", prompt);

      // Nano Banana API Simülasyon proxy'sine istek
      const response = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      const resData = await response.json();
      if (response.ok && resData.success) {
        setResults(resData.data.results);
      } else {
        alert(resData.error || "Görseller üretilirken hata oluştu.");
      }
    } catch (error) {
      console.error(error);
      alert("Sunucuya bağlanılamadı.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left Panel: Controls */}
      <div className="w-96 flex-shrink-0 border-r border-border bg-card overflow-y-auto flex flex-col">
        <div className="p-6 border-b border-border flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-muted-foreground" />
          <h2 className="font-semibold tracking-tight">Üretim Ayarları</h2>
        </div>

        <div className="p-6 space-y-8 flex-1">
          {/* Upload Section */}
          <div className="space-y-3">
            <label className="text-sm font-medium block">Ürün Fotoğrafı</label>
            <label className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:bg-secondary/20 transition-colors cursor-pointer group block relative">
              <input type="file" className="hidden" accept="image/png, image/jpeg" onChange={handleFileChange} />
              <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground group-hover:text-foreground transition-colors" />
              <p className="text-sm font-medium truncate px-4">
                {selectedFile ? selectedFile.name : "Tıkla veya sürükle bırak"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : "PNG, JPG (Maksimum 5 MB)"}
              </p>
            </label>
          </div>

          {/* Model Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Manken Seçimi</label>
            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
              <option>Avrupalı (Kadın) - Emma</option>
              <option>Asyalı (Erkek) - Ken</option>
              <option>Afrikalı-Amerikalı (Kadın) - Zoe</option>
              <option>Kafkas (Erkek) - Liam</option>
            </select>
          </div>

          {/* Style & Quality */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Stil ve Ambiyans</label>
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-foreground bg-secondary/50 rounded-md p-3 text-center cursor-pointer text-sm font-medium">
                Minimalist
              </div>
              <div className="border border-border hover:border-foreground/50 rounded-md p-3 text-center cursor-pointer text-sm font-medium transition-colors">
                Sokak Modası
              </div>
              <div className="border border-border hover:border-foreground/50 rounded-md p-3 text-center cursor-pointer text-sm font-medium transition-colors">
                Lüks Stüdyo
              </div>
              <div className="border border-border hover:border-foreground/50 rounded-md p-3 text-center cursor-pointer text-sm font-medium transition-colors">
                Doğal Işık
              </div>
            </div>
          </div>

          {/* Optional Prompt */}
          <div className="space-y-3">
            <label className="text-sm font-medium">İsteğe Bağlı Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Örn: Gün batımında sahil kenarında ahşap bir bank üzerinde..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none placeholder:text-muted-foreground/60"
            />
          </div>
        </div>

        {/* Generate Action */}
        <div className="p-6 border-t border-border bg-background">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full flex items-center justify-center gap-2 bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 font-medium py-3 rounded-lg transition-colors"
          >
            {isGenerating ? (
              <span className="animate-pulse">Üretiliyor... (Mock)</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                6'lı Set Üret (0.5 Kredi)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Panel: Output Grid */}
      <div className="flex-1 bg-zinc-50 dark:bg-zinc-950 p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Sonuçlar</h1>
              <p className="text-sm text-muted-foreground mt-1">Stüdyonuzda üretilen 6 farklı poz otomatik olarak listelenir.</p>
            </div>
          </div>

          {/* 2x3 Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {(results.length > 0 ? results : [null, null, null, null, null, null]).map((resultUrl, index) => (
              <div key={index} className="aspect-[3/4] bg-card border border-border rounded-xl overflow-hidden relative group">
                
                {/* Sonuç varsa resmi göster */}
                {resultUrl && !isGenerating ? (
                  <Image 
                    src={resultUrl} 
                    alt={`Üretilen Poz ${index + 1}`} 
                    fill 
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground bg-secondary/10">
                    {isGenerating ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="relative w-12 h-12">
                          <div className="absolute inset-0 border-4 border-foreground/20 rounded-full"></div>
                          <div className="absolute inset-0 border-4 border-foreground rounded-full border-t-transparent animate-spin"></div>
                        </div>
                        <span className="text-sm font-medium animate-pulse text-foreground">Ağ örülüyor...</span>
                      </div>
                    ) : (
                      <>
                        <ImageIcon className="w-8 h-8 opacity-20" />
                        <span className="text-xs font-medium opacity-50">Poz {index + 1}</span>
                      </>
                    )}
                  </div>
                )}
                
                {/* Hover overlay */}
                {resultUrl && !isGenerating && (
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button className="bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-neutral-200 transition-colors">
                      İndir
                    </button>
                    <button className="bg-white/20 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-white/30 transition-colors backdrop-blur-sm">
                      Düzelt
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
