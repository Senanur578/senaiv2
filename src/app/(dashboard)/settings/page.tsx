export default function SettingsPage() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Ayarlar</h1>
      <p className="text-muted-foreground mt-2">
        Hesap ve faturalandırma ayarlarınızı yönetin.
      </p>
      
      <div className="mt-8 space-y-6 max-w-2xl">
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="text-xl font-medium mb-4">Profil Bilgileri</h2>
          <div className="space-y-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Bize Ulaşın Email</label>
              <input type="email" value="info@yourstore.com" disabled className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm text-muted-foreground cursor-not-allowed" />
            </div>
          </div>
        </div>

        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="text-xl font-medium mb-4">Abonelik & Kredi</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Pro Plan</p>
              <p className="text-sm text-muted-foreground mt-1">Aylık 1000 görsel üretim hakkı</p>
            </div>
            <button className="bg-secondary text-secondary-foreground hover:bg-secondary/80 px-4 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer">
              Plana Yükselt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
