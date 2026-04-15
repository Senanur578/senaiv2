import React from "react";
import Link from "next/link";
import { Camera, ImagePlus, History, Settings, Zap, UserSquare, ScissorsSquare, CreditCard } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hoş Geldiniz</h1>
          <p className="text-muted-foreground mt-1">Stüdyonuz hazır. Bugün ne üretiyoruz?</p>
        </div>
        <Link href="/pricing" className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors flex items-center gap-2">
          <CreditCard className="w-4 h-4" />
          Kredi Al
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="col-span-1 bg-card border border-border p-6 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 bg-amber-500/20 text-amber-500 flex items-center justify-center rounded-full">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground font-medium">Mevcut Krediniz</p>
            <p className="text-3xl font-bold">120.5 <span className="text-sm font-normal text-muted-foreground">kredi</span></p>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-4">Hızlı Erişim</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <Link href="/studio/quick-set" className="group bg-card border border-border p-6 rounded-xl hover:border-primary transition-all shadow-sm">
          <div className="w-10 h-10 bg-primary/10 text-primary flex items-center justify-center rounded-lg mb-4 group-hover:scale-110 transition-transform">
            <ImagePlus className="w-5 h-5" />
          </div>
          <h3 className="font-semibold mb-1">Hızlı Stüdyo Seti</h3>
          <p className="text-sm text-muted-foreground">Ürününüzün fotoğrafını yükleyin, 6 farklı profesyonel stüdyo açısı saniyeler içinde hazır.</p>
        </Link>
        <Link href="/studio/mannequin" className="group bg-card border border-border p-6 rounded-xl hover:border-primary transition-all shadow-sm">
          <div className="w-10 h-10 bg-blue-500/10 text-blue-500 flex items-center justify-center rounded-lg mb-4 group-hover:scale-110 transition-transform">
            <UserSquare className="w-5 h-5" />
          </div>
          <h3 className="font-semibold mb-1">Mankenli Kurgu</h3>
          <p className="text-sm text-muted-foreground">Kıyafetlerinizi seçtiğiniz AI mankenlere giydirip sokak modası konseptinde sunun.</p>
        </Link>
        <Link href="/studio/remove-bg" className="group bg-card border border-border p-6 rounded-xl hover:border-primary transition-all shadow-sm">
          <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 flex items-center justify-center rounded-lg mb-4 group-hover:scale-110 transition-transform">
            <ScissorsSquare className="w-5 h-5" />
          </div>
          <h3 className="font-semibold mb-1">Arkaplanı Sil</h3>
          <p className="text-sm text-muted-foreground">Görsellerinizdeki arkaplanları tek tıkla kusursuz bir şekilde temizleyin.</p>
        </Link>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Son Üretimler</h2>
        <Link href="/history" className="text-sm text-primary hover:underline">Tümünü gör</Link>
      </div>
      <div className="border border-border rounded-xl bg-card p-12 text-center shadow-sm">
         <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary mb-4">
           <History className="w-6 h-6 text-muted-foreground" />
         </div>
         <p className="text-muted-foreground">Henüz üretim yapmadınız. İlk görselinizi şimdi oluşturun!</p>
      </div>
    </div>
  );
}
