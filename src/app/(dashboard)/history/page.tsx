import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Download, Heart, Trash2, Archive, Loader2 } from "lucide-react";

export default function HistoryPage() {
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/history")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setHistoryItems(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Geçmiş yüklenemedi", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="p-8 h-full overflow-y-auto w-full">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Geçmiş Görseller</h1>
            <p className="text-muted-foreground mt-2">Daha önce ürettiğiniz tüm muhteşem varyasyonlara buradan ulaşın.</p>
          </div>
          {historyItems.length > 0 && (
            <button className="flex items-center gap-2 bg-secondary text-foreground hover:bg-secondary/80 px-4 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer shadow-sm">
               <Archive className="w-4 h-4" />
               Tümünü ZIP İndir
            </button>
          )}
        </div>
        
        {loading ? (
          <div className="mt-16 flex flex-col items-center justify-center text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p>Geçmiş yükleniyor...</p>
          </div>
        ) : historyItems.length === 0 ? (
          <div className="mt-8 border border-border rounded-xl bg-card p-12 text-center">
            <p className="text-muted-foreground">Henüz geçmiş üretiminiz bulunmuyor.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {historyItems.map((item) => {
              // Generation item could have outputUrls array
              const url = (item.outputUrls && item.outputUrls.length > 0) ? item.outputUrls[0] : null;
              
              if (!url) return null;

              return (
                <div key={item.id} className="group relative bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                  <div className="aspect-[4/5] relative bg-secondary flex items-center justify-center">
                    <Image 
                      src={url} 
                      alt={item.prompt || "Üretilen Görsel"} 
                      fill 
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
                      <div className="flex justify-end gap-2">
                        <button className="p-2 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-md transition-colors">
                          <Heart className="w-4 h-4" />
                        </button>
                        <button className="p-2 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-md transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <button className="w-full py-2 bg-white text-black font-medium text-sm rounded-lg hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2">
                        <Download className="w-4 h-4" />
                        İndir
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-medium line-clamp-1">{item.productName || item.prompt}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(item.createdAt).toLocaleDateString("tr-TR")} 
                      <span className="ml-2 px-2 py-0.5 bg-secondary rounded-full text-[10px] uppercase font-bold">{item.type}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
