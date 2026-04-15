"use client";

import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Loader2, Download, RefreshCw, Archive } from "lucide-react";
import Image from "next/image";

export default function QuickSetPage() {
  const [file, setFile] = useState<File | null>(null);
  const [productName, setProductName] = useState("");
  const [quality, setQuality] = useState("1k");
  const [status, setStatus] = useState<"idle" | "loading" | "completed">("idle");
  const [results, setResults] = useState<string[]>([]);
  const krediMaliyeti = 3 + (quality === "2k" ? 1.8 : quality === "4k" ? 4.2 : 0);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: { 'image/*': [] },
    maxFiles: 1
  });

  const handleGenerate = async () => {
    if (!file || !productName) return;
    setStatus("loading");
    
    // Yükleme simülasyonu
    setTimeout(() => {
      setResults([
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800",
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800",
      ]);
      setStatus("completed");
    }, 4500);
  };

  return (
    <div className="flex h-full w-full">
      {/* Sol Panel: Kontroller */}
      <div className="w-96 border-r border-border bg-card p-6 flex flex-col overflow-y-auto">
        <h2 className="text-xl font-semibold mb-6">Hızlı Stüdyo Seti</h2>
        
        <div className="space-y-6">
          <div className="space-y-2">
             <label className="text-sm font-medium">1. Ürün Görseli</label>
             <div 
               {...getRootProps()} 
               className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${isDragActive ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/50"}`}
             >
               <input {...getInputProps()} />
               {file ? (
                 <p className="text-sm font-medium text-primary">{file.name}</p>
               ) : (
                 <>
                   <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                   <p className="text-sm font-medium">Bırakın veya seçin</p>
                   <p className="text-xs text-muted-foreground mt-1">PNG, JPG (Max 5MB)</p>
                 </>
               )}
             </div>
          </div>

          <div className="space-y-2">
             <label className="text-sm font-medium">2. Ürün Adı / Türü</label>
             <input 
               type="text" 
               placeholder="Örn: Siyah spor ayakkabı, kahve fincanı..." 
               value={productName}
               onChange={(e) => setProductName(e.target.value)}
               className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
             />
          </div>

          <div className="space-y-2">
             <label className="text-sm font-medium">3. Çıktı Kalitesi</label>
             <div className="grid grid-cols-3 gap-2">
               {["1k", "2k", "4k"].map(q => (
                 <button 
                   key={q} 
                   onClick={() => setQuality(q)}
                   className={`h-10 text-sm font-medium rounded-md border transition-colors ${quality === q ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50"}`}
                 >
                   {q.toUpperCase()}
                 </button>
               ))}
             </div>
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-border">
           <div className="flex justify-between items-center mb-4">
             <span className="text-sm text-muted-foreground">Kredi Maliyeti</span>
             <span className="font-semibold">{krediMaliyeti.toFixed(1)} ⚡</span>
           </div>
           <button 
             onClick={handleGenerate}
             disabled={!file || !productName || status === "loading"}
             className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 rounded-md font-medium flex items-center justify-center gap-2 disabled:opacity-50"
           >
             {status === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : "6'lı Set Üret"}
           </button>
        </div>
      </div>

      {/* Sağ Panel: Önizleme */}
      <div className="flex-1 bg-background p-8 overflow-y-auto">
        {status === "idle" && (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <ImagePlus className="w-16 h-16 mb-4 opacity-20" />
            <p>Sonuçlar burada görüntülenecektir.</p>
          </div>
        )}

        {status === "loading" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="aspect-square bg-secondary rounded-xl animate-pulse"></div>
            ))}
          </div>
        )}

        {status === "completed" && (
          <div>
            <div className="flex justify-end mb-6">
              <button className="flex items-center gap-2 bg-foreground text-background px-4 py-2 rounded-md text-sm font-medium hover:bg-foreground/90">
                <Archive className="w-4 h-4" />
                Tamamını ZIP İndir
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((url, i) => (
                <div key={i} className="group relative aspect-square rounded-xl overflow-hidden border border-border">
                  <Image src={url} alt={`Sonuç ${i}`} fill className="object-cover" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                     <button className="bg-white text-black p-2 rounded-full hover:bg-zinc-200"><Download className="w-5 h-5"/></button>
                     <button className="bg-white text-black p-2 rounded-full hover:bg-zinc-200"><RefreshCw className="w-5 h-5"/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
