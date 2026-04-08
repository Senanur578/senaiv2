export default function HistoryPage() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Geçmiş Görseller</h1>
      <p className="text-muted-foreground mt-2">
        Daha önce ürettiğiniz tüm varyasyonlara buradan ulaşabilirsiniz.
      </p>
      
      <div className="mt-8 border border-border rounded-xl bg-card p-12 text-center">
        <p className="text-muted-foreground">Henüz geçmiş bir üretiminiz bulunmuyor.</p>
      </div>
    </div>
  );
}
