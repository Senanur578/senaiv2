"use client";

import React from "react";
import { Check, Star } from "lucide-react";

export default function PricingPage() {
  return (
    <div className="p-8 max-w-5xl mx-auto w-full">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-bold tracking-tight mb-4">Stüdyonuzu Büyütün</h1>
        <p className="text-lg text-muted-foreground">Kredi paketini seçin, hemen üretmeye başlayın. Her üretim ortalama 0.5 ile 2 kredi arası harcar.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Starter Plan */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm flex flex-col">
          <h3 className="text-xl font-semibold mb-2">Başlangıç</h3>
          <p className="text-muted-foreground text-sm mb-6">Küçük mağazalar ve butikler için ideal.</p>
          <div className="mb-6">
            <span className="text-4xl font-bold">₺99</span>
          </div>
          <div className="flex items-center gap-2 mb-6 bg-secondary/50 p-3 rounded-lg">
            <span className="font-bold text-lg text-primary">50</span>
            <span className="text-sm font-medium">Kredi Yüklenir</span>
          </div>
          <ul className="space-y-3 mb-8 flex-1">
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> ~25 Ürün Çekimi (Hızlı Set)</li>
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> Standart Çözünürlük (1K)</li>
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> Ticari Kullanım İzni</li>
          </ul>
          <button className="w-full bg-secondary text-foreground hover:bg-secondary/80 py-3 rounded-md font-medium transition-colors">Yakında</button>
        </div>

        {/* Pro Plan */}
        <div className="bg-card border-2 border-primary rounded-2xl p-8 shadow-md relative flex flex-col transform md:-translate-y-4">
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
            <Star className="w-3 h-3" /> En Popüler
          </div>
          <h3 className="text-xl font-semibold mb-2">Büyüme</h3>
          <p className="text-muted-foreground text-sm mb-6">Trendyol ve Instagram'da satış rekoru kırmak isteyenler.</p>
          <div className="mb-6">
            <span className="text-4xl font-bold">₺249</span>
          </div>
          <div className="flex items-center gap-2 mb-6 bg-primary/10 p-3 rounded-lg text-primary">
            <span className="font-bold text-lg">150</span>
            <span className="text-sm font-medium">Kredi Yüklenir</span>
          </div>
          <ul className="space-y-3 mb-8 flex-1">
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> ~75 Ürün Çekimi (Hızlı Set)</li>
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> Yüksek Çözünürlük (2K)</li>
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> AI Manken Kullanımı</li>
          </ul>
          <button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 py-3 rounded-md font-medium transition-colors">Yakında</button>
        </div>

        {/* Agency Plan */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm flex flex-col">
          <h3 className="text-xl font-semibold mb-2">Ajans / Devasa</h3>
          <p className="text-muted-foreground text-sm mb-6">Sürekli yeni ürün yükleyen dev mağazalar için.</p>
          <div className="mb-6">
            <span className="text-4xl font-bold">₺699</span>
          </div>
          <div className="flex items-center gap-2 mb-6 bg-secondary/50 p-3 rounded-lg">
            <span className="font-bold text-lg text-primary">500</span>
            <span className="text-sm font-medium">Kredi Yüklenir</span>
          </div>
          <ul className="space-y-3 mb-8 flex-1">
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> ~250 Ürün Çekimi (Hızlı Set)</li>
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> Ultra HD Çözünürlük (4K)</li>
            <li className="flex items-center gap-3 text-sm"><Check className="w-4 h-4 text-emerald-500" /> 7/24 Öncelikli Üretim Sırası</li>
          </ul>
          <button className="w-full bg-secondary text-foreground hover:bg-secondary/80 py-3 rounded-md font-medium transition-colors">Yakında</button>
        </div>
      </div>
    </div>
  );
}
