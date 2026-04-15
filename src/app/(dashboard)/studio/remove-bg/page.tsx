"use client";

import React, { useState } from "react";
import { ScissorsSquare, Upload, Loader2, Download } from "lucide-react";

export default function RemoveBgPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleGenerate = () => {
    setLoading(true);
    setTimeout(() => {
      // Simulate transparent bg output
      setResult("https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800"); 
      setLoading(false);
    }, 2000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto w-full">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 mb-4">
          <ScissorsSquare className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Arkaplanı Sil</h1>
        <p className="text-muted-foreground mt-2">Karmaşık arkaplanlardan kurtulun, şeffaf PNG'nizi alın.</p>
      </div>

      <div className="bg-card border border-border p-8 rounded-xl shadow-sm text-center">
        {!file && !result && (
          <div className="border-2 border-dashed border-border rounded-xl p-12 hover:bg-secondary/50 transition-colors cursor-pointer relative">
            <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
            <p className="font-medium">Tıklayın veya Sürükleyin</p>
          </div>
        )}

        {file && !result && (
          <div className="flex flex-col items-center">
            <p className="mb-4 text-primary font-medium">{file.name}</p>
            <button 
              onClick={handleGenerate}
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-md font-medium"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Arkaplanı Kaldır (0.2 ⚡)"}
            </button>
          </div>
        )}

        {result && (
          <div className="flex flex-col items-center">
             <div className="w-64 h-64 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSIjZWVlIi8+PHJlY3QgeD0iMTAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMCIgZmlsbD0iI2ZmZiIvPjxyZWN0IHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9IiNmZmYiLz48cmVjdCB4PSIxMCIgeT0iMTAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMCIgZmlsbD0iI2VlZSIvPjwvc3ZnPg==')] rounded-lg border overflow-hidden mb-6 relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
               <img src={result} alt="Transparent" className="w-full h-full object-contain" />
             </div>
             <div className="flex gap-4">
               <button onClick={() => { setFile(null); setResult(null); }} className="px-4 py-2 border rounded-md hover:bg-secondary">Yeni Görsel</button>
               <button className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"><Download className="w-4 h-4"/> İndir</button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
