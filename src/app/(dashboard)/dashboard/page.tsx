import React from "react";
import Link from "next/link";
import { ImagePlus, TrendingUp, ImageIcon } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Stüdyonuzun güncel durumu ve hızlı erişim araçları.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col gap-4">
          <div className="p-3 bg-primary/10 w-fit rounded-lg">
            <ImageIcon className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Üretilen Görseller</p>
            <h2 className="text-3xl font-semibold mt-1">128</h2>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col gap-4">
          <div className="p-3 bg-secondary w-fit rounded-lg">
            <TrendingUp className="w-6 h-6 text-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Kalan Kredi</p>
            <h2 className="text-3xl font-semibold mt-1">450</h2>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col gap-4 justify-between bg-zinc-900 border-zinc-800 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-500/20" />
          <div className="relative z-10">
            <h3 className="text-lg font-semibold text-white">Yeni Görsel Üret</h3>
            <p className="text-sm text-zinc-400 mt-1">Saniyeler içinde profesyonel fotoğraflar.</p>
          </div>
          <Link
            href="/generator"
            className="relative z-10 flex items-center justify-center gap-2 bg-white text-black hover:bg-neutral-200 transition-colors py-2 px-4 rounded-md font-medium text-sm w-full"
          >
            <ImagePlus className="w-4 h-4" />
            Stüdyoya Git
          </Link>
        </div>
      </div>
      
      <div>
        <h2 className="text-xl font-semibold tracking-tight mb-4">Son Üretimler</h2>
        <div className="border border-border rounded-xl bg-card overflow-hidden">
          <div className="p-12 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-3">
            <ImageIcon className="w-8 h-8 opacity-20" />
            Henüz görsel üretmediniz. İlk ürününüzü şimdi stüdyoya ekleyin.
          </div>
        </div>
      </div>
    </div>
  );
}
