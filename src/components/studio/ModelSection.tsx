'use client'

import { RoleUpload } from '@/components/studio/RoleUpload'
import { cn } from '@/lib/cn'
import {
  AGE_OPTIONS, BUILD_OPTIONS, GENDER_OPTIONS, HAIR_COLOR_OPTIONS, HAIR_LENGTH_OPTIONS,
  SKIN_TONE_OPTIONS, type ModelSpec,
} from '@/lib/modelSpec'

// MODEL BÖLÜMÜ (Bölüm B.2) — referans görsel VEYA tarif alanları.
// Kural: referans görsel > tarif alanları > gelişmiş prompttaki serbest metin.
// Referans yüklendiğinde tarif alanları pasifleşir ("referans öncelikli").

function Row<T extends string>({ label, options, value, onChange, disabled, cols }: {
  label: string
  options: { value: T; label: string }[]
  value: T | undefined
  onChange: (v: T | undefined) => void
  disabled?: boolean
  cols: number
}) {
  return (
    <div>
      <label className="block text-[10.5px] font-medium text-ink-muted mb-1">{label}</label>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <button key={o.value} type="button" disabled={disabled}
            onClick={() => onChange(value === o.value ? undefined : o.value)}
            className={cn(
              'py-1.5 rounded-lg text-[10.5px] font-medium transition-colors border disabled:opacity-40 disabled:cursor-not-allowed',
              value === o.value ? 'bg-brand border-brand text-white' : 'bg-elevated border-line text-ink-muted hover:border-line-strong',
            )}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ModelSection({ file, onFile, onClear, spec, onSpec }: {
  file: File | null
  onFile: (f: File) => void
  onClear: () => void
  spec: ModelSpec
  onSpec: (s: ModelSpec) => void
}) {
  const locked = Boolean(file)
  const set = <K extends keyof ModelSpec>(key: K) => (v: ModelSpec[K]) => onSpec({ ...spec, [key]: v })

  return (
    <div className="rounded-xl border border-line bg-elevated/40 p-3 space-y-3">
      <RoleUpload file={file} onFile={onFile} onClear={onClear}
        title="Model referans görseli"
        hint="Yüklerseniz tüm model karelerinde bu kişi kullanılır."
        badge="opsiyonel" />

      <div className="border-t border-line-soft pt-2.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Model tarifi</span>
          {locked && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/5 text-ink-faint">referans öncelikli</span>}
        </div>
        {locked && (
          <p className="text-[10.5px] text-ink-faint leading-snug">
            Model referansı yüklü — tarif alanları kullanılmaz. Tarifle üretmek için referansı kaldırın.
          </p>
        )}
        <Row label="Cinsiyet" cols={2} options={GENDER_OPTIONS} value={spec.gender} onChange={set('gender')} disabled={locked} />
        <Row label="Yaş aralığı" cols={4} options={AGE_OPTIONS} value={spec.age} onChange={set('age')} disabled={locked} />
        <Row label="Saç rengi" cols={5} options={HAIR_COLOR_OPTIONS} value={spec.hairColor} onChange={set('hairColor')} disabled={locked} />
        <Row label="Saç uzunluğu" cols={3} options={HAIR_LENGTH_OPTIONS} value={spec.hairLength} onChange={set('hairLength')} disabled={locked} />
        <Row label="Ten" cols={4} options={SKIN_TONE_OPTIONS} value={spec.skinTone} onChange={set('skinTone')} disabled={locked} />
        <Row label="Beden" cols={4} options={BUILD_OPTIONS} value={spec.build} onChange={set('build')} disabled={locked} />
        <div>
          <label className="block text-[10.5px] font-medium text-ink-muted mb-1">Serbest ek tarif</label>
          <input value={spec.note ?? ''} onChange={(e) => onSpec({ ...spec, note: e.target.value })} disabled={locked}
            placeholder="örn. gülümseyen, doğal makyaj"
            className="w-full h-8 bg-canvas border border-line focus:border-brand/70 focus:ring-2 focus:ring-brand/25 rounded-lg px-2.5 text-ink text-xs placeholder:text-ink-faint focus:outline-none transition disabled:opacity-40" />
        </div>
      </div>
    </div>
  )
}
