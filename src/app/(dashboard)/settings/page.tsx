import React from "react";
import { KeyRound, CreditCard, Sparkles, User, Palette } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="p-8 h-full overflow-y-auto w-full">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-semibold tracking-tight">Ayarlar</h1>
        <p className="text-muted-foreground mt-2 mb-8">
          Stüdyo tercihlerinizi, API entegrasyonlarını ve abonelik planınızı yönetin.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Sol Kolon - Menü ve Genel Bilgiler */}
          <div className="md:col-span-1 space-y-6">
            <div className="border border-border rounded-xl bg-card p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-muted-foreground" />
                </div>
                <div>
                  <h2 className="font-medium">{user?.name || "Kayıtlı Kullanıcı"}</h2>
                  <p className="text-xs text-muted-foreground">Pro Plan Üyesi</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">E-posta</label>
                  <p className="text-sm">{user?.email || "Yükleniyor..."}</p>
                </div>
              </div>
            </div>

            <div className="border border-border rounded-xl bg-card overflow-hidden">
              <div className="p-4 bg-secondary/30 flex items-center gap-2 border-b border-border">
                <Palette className="w-4 h-4" />
                <h3 className="font-medium text-sm">Görünüm</h3>
              </div>
              <div className="p-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm font-medium">Karanlık Mod (Dark Mode)</span>
                  <div className="relative inline-flex items-center h-5 rounded-full w-9">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-9 h-5 bg-foreground/20 rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Sağ Kolon - Kredi ve API */}
          <div className="md:col-span-2 space-y-6">
            <div className="border border-border rounded-xl bg-card overflow-hidden shadow-sm">
              <div className="p-6 border-b border-border bg-gradient-to-r from-amber-500/10 to-transparent">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <h2 className="text-xl font-medium">Abonelik & Kredi Bakiyesi</h2>
                </div>
                <p className="text-sm text-muted-foreground">Kredileriniz her fatura döneminde yenilenir.</p>
              </div>
              
              <div className="p-6">
                <div className="flex justify-between items-end mb-2">
                  <div>
                    <p className="text-3xl font-semibold tracking-tight">850 <span className="text-lg text-muted-foreground font-normal">/ 1000</span></p>
                    <p className="text-sm font-medium text-amber-500 mt-1">150 Kredi Kullanıldı</p>
                  </div>
                  <button className="flex items-center gap-2 bg-foreground text-background hover:bg-foreground/90 px-4 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer shadow-md">
                    <CreditCard className="w-4 h-4" />
                    Kredi Yükle
                  </button>
                </div>
                
                <div className="w-full bg-secondary rounded-full h-3 mt-6 overflow-hidden">
                  <div className="bg-gradient-to-r from-amber-400 to-amber-600 h-3 rounded-full" style={{ width: '15%' }}></div>
                </div>
              </div>
            </div>

            <div className="border border-border rounded-xl bg-card p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <KeyRound className="w-5 h-5 text-muted-foreground" />
                <h2 className="text-xl font-medium">API Konfigürasyonu</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Görsel üretimi için Nano Banana (Gemini) servis anahtarınızı güvende tutun. Eğer kendi üretim sunucunuzu (veya Banana.dev modelini) kullanacaksanız buraya ekleyin.
              </p>
              
              <div className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Nano Banana Secret Key</label>
                  <div className="flex gap-2">
                    <input 
                      type="password" 
                      defaultValue="sk-nanobanana-****************" 
                      className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring" 
                    />
                    <button className="px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md text-sm font-medium transition-colors">
                      Güncelle
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <p className="text-xs text-muted-foreground">API ucu durumları ve güncellemeler anahtar ile ilişkilidir.</p>
                </div>
              </div>
            </div>
            
          </div>
        </div>
        
      </div>
    </div>
  );
}
