"use client";

import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Loader2, Download, RefreshCw, Archive, UserSquare } from "lucide-react";
import Image from "next/image";

// Mock mannequins
const MANNEQUINS = [
  { id: 1, name: "Zeynep", face: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop" },
  { id: 2, name: "Ahmet", face: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop" },
  { id: 3, name: "Mia", face: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop" }
];

export default function MannequinPage() {
  const [step, setStep] = useState(1);
  const [selectedMannequin, setSelectedMannequin] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [productName, setProductName] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "completed">("idle");
  const [results, setResults] = useState<string[]>([]);
  const krediMaliyeti = 12.0;

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] }, maxFiles: 1 });

  const handleGenerate = () => {
    setStatus("loading");
    setTimeout(() => {
      setResults(Array(6).fill("https://images.unsplash.com/photo-1550614000-4b95d4ebf071?auto=format&fit=crop&q=80&w=800"));
      setStatus("completed");
    }, 5000);
  };

  return (
    <div className="flex h-full w-full">
      <div className="w-96 border-r border-border bg-card p-6 flex flex-col overflow-y-auto">
        <h2 className="text-xl font-semibold mb-6">Mankenli Kurgu</h2>
        
        {/* Step 1 */}
        <div className={`space-y-4 mb-6 ${step !== 1 && 'opacity-50 pointer-events-none'}`}>
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">Adım 1: Manken Seç</label>
            {step === 1 && selectedMannequin && <button onClick={() => setStep(2)} className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">İleri</button>}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {MANNEQUINS.map(m => (
              <div 
                key={m.id} 
                onClick={() => setSelectedMannequin(m.id)}
                className={`cursor-pointer border-2 rounded-lg p-1 text-center transition-colors ${selectedMannequin === m.id ? 'border-primary' : 'border-transparent hover:border-border'}`}
              >
                <div className="aspect-square relative rounded-md overflow-hidden mb-1">
                  <Image src={m.face} alt={m.name} fill className="object-cover" />
                </div>
                <span className="text-xs font-medium">{m.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Step 2 */}
        <div className={`space-y-4 mb-6 ${step !== 2 && 'opacity-50 pointer-events-none'}`}>
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">Adım 2: Kıyafet Yükle</label>
            {step === 2 && file && <button onClick={() => setStep(3)} className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">İleri</button>}
          </div>
          <div {...getRootProps()} className="border-2 border-dashed border-border rounded-xl p-4 text-center cursor-pointer hover:bg-secondary/50">
            <input {...getInputProps()} />
            {file ? <p className="text-xs text-primary">{file.name}</p> : <p className="text-xs">Görsel yükle</p>}
          </div>
        </div>

        {/* Step 3 */}
        <div className={`space-y-4 ${step !== 3 && 'opacity-50 pointer-events-none'}`}>
          <label className="text-sm font-medium">Adım 3: Detaylar</label>
          <input 
            type="text" 
            placeholder="Kıyafetin türü..." 
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
          />
        </div>

        <div className="mt-auto pt-6 border-t border-border">
           <button 
             onClick={handleGenerate}
             disabled={step !== 3 || !productName || status === "loading"}
             className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 rounded-md font-medium"
           >
             {status === "loading" ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Mankenli Seti Üret"}
           </button>
        </div>
      </div>

      <div className="flex-1 bg-background p-8 overflow-y-auto">
        {status === "idle" && (
           <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
             <UserSquare className="w-16 h-16 mb-4 opacity-20" />
             <p>Seçtiğiniz elbiseyi mankenlerimiz giyecek.</p>
           </div>
        )}
        {status === "loading" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="aspect-[3/4] bg-secondary rounded-xl animate-pulse"></div>)}
          </div>
        )}
        {status === "completed" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((url, i) => (
               <div key={i} className="aspect-[3/4] relative rounded-xl border border-border overflow-hidden">
                 <Image src={url} alt={`Sonuç`} fill className="object-cover" />
               </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
