import React from "react";
import Link from "next/link";
import { ImagePlus, UserSquare, ScissorsSquare, ShoppingBag } from "lucide-react";

export default function StudioPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <h1 className="text-3xl font-bold tracking-tight mb-2">Stüdyo</h1>
      <p className="text-muted-foreground mb-10">İhtiyacınıza uygun üretim modülünü seçerek başlayın.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link href="/studio/quick-set" className="group bg-card border border-border p-6 rounded-xl hover:border-primary transition-all shadow-sm flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-primary/10 text-primary flex items-center justify-center rounded-2xl mb-6 group-hover:scale-110 transition-transform">
            <ImagePlus className="w-8 h-8" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Hızlı Stüdyo Seti</h3>
          <p className="text-sm text-muted-foreground mb-4">Ürününüzün fotoğrafını yükleyin, 6 farklı profesyonel açı saniyeler içinde hazır.</p>
          <span className="mt-auto inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
            3 Kredi
          </span>
        </Link>
        
        <Link href="/studio/mannequin" className="group bg-card border border-border p-6 rounded-xl hover:border-primary transition-all shadow-sm flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-blue-500/10 text-blue-500 flex items-center justify-center rounded-2xl mb-6 group-hover:scale-110 transition-transform">
            <UserSquare className="w-8 h-8" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Mankenli Kurgu</h3>
          <p className="text-sm text-muted-foreground mb-4">Kıyafetlerinizi seçtiğiniz AI mankenlere giydirin.</p>
          <span className="mt-auto inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
            12 Kredi
          </span>
        </Link>

        <Link href="/studio/remove-bg" className="group bg-card border border-border p-6 rounded-xl hover:border-primary transition-all shadow-sm flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 flex items-center justify-center rounded-2xl mb-6 group-hover:scale-110 transition-transform">
            <ScissorsSquare className="w-8 h-8" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Arkaplanı Sil</h3>
          <p className="text-sm text-muted-foreground mb-4">Görsellerinizdeki arkaplanları tek tıkla kusursuz temizleyin.</p>
          <span className="mt-auto inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
            0.2 Kredi
          </span>
        </Link>

        <Link href="#" className="opacity-50 cursor-not-allowed group bg-card border border-border p-6 rounded-xl transition-all shadow-sm flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-zinc-500/10 text-zinc-500 flex items-center justify-center rounded-2xl mb-6">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h3 className="font-semibold text-lg mb-2">E-Ticaret Banner</h3>
          <p className="text-sm text-muted-foreground mb-4">Instagram, Trendyol ve Hepsiburada için hazır bannerlar.</p>
          <span className="mt-auto inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
            Yakında
          </span>
        </Link>
      </div>
    </div>
  );
}
