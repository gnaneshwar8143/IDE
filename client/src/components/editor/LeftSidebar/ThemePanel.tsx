import React from 'react';
import { Palette, Type, Square, Eye, RotateCcw } from 'lucide-react';
import { useEditorStore } from '../../../store/editorStore';
import { DEFAULT_THEME } from '../../../types';
import type { ThemeConfig } from '../../../types';

const GOOGLE_FONTS = [
  'Inter', 'Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat',
  'Raleway', 'Nunito', 'Playfair Display', 'Merriweather', 'DM Sans',
  'Space Grotesk', 'Sora', 'Outfit', 'Plus Jakarta Sans',
];

const BORDER_RADIUS_OPTIONS: { value: ThemeConfig['borderRadius']; label: string }[] = [
  { value: 'none', label: 'None — 0px' },
  { value: 'sm',   label: 'Small — 4px' },
  { value: 'md',   label: 'Medium — 8px' },
  { value: 'lg',   label: 'Large — 12px' },
  { value: 'xl',   label: 'XL — 16px' },
  { value: 'full', label: 'Full — pill' },
];

interface ColorRowProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
}
function ColorRow({ label, value, onChange }: ColorRowProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[12px] text-slate-600 font-medium shrink-0 w-24">{label}</span>
      <div className="flex items-center gap-1.5 flex-1">
        <input
          type="color"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-7 h-7 rounded-md border border-slate-200 bg-white p-0.5 cursor-pointer shrink-0"
        />
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          className="input-base text-[11px] font-mono py-1 flex-1 min-w-0"
          maxLength={7}
          placeholder="#000000"
        />
      </div>
    </div>
  );
}

export function ThemePanel() {
  const { project, updateTheme } = useEditorStore();
  const theme = project?.theme ?? DEFAULT_THEME;

  const set = (key: keyof ThemeConfig) => (value: string) =>
    updateTheme({ [key]: value } as Partial<ThemeConfig>);

  if (!project) return (
    <p className="text-[12px] text-slate-400 p-4 text-center">No project loaded</p>
  );

  return (
    <div className="p-3 flex flex-col gap-5">
      {/* Colors */}
      <section>
        <p className="panel-label mb-3 flex items-center gap-1.5">
          <Palette size={12} className="text-indigo-600" /> Brand Colors
        </p>
        <div className="flex flex-col gap-2.5">
          <ColorRow label="Primary"    value={theme.primaryColor}    onChange={set('primaryColor')} />
          <ColorRow label="Secondary"  value={theme.secondaryColor}  onChange={set('secondaryColor')} />
          <ColorRow label="Accent"     value={theme.accentColor}     onChange={set('accentColor')} />
          <ColorRow label="Text"       value={theme.textColor}       onChange={set('textColor')} />
          <ColorRow label="Background" value={theme.backgroundColor} onChange={set('backgroundColor')} />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* Typography */}
      <section>
        <p className="panel-label mb-3 flex items-center gap-1.5">
          <Type size={12} className="text-indigo-600" /> Typography
        </p>
        <div className="flex flex-col gap-2.5">
          <div>
            <label className="text-[11px] font-medium text-slate-500 block mb-1">Heading Font</label>
            <select
              value={theme.headingFont}
              onChange={e => updateTheme({ headingFont: e.target.value })}
              className="input-base text-[12px] py-1.5 w-full"
            >
              {GOOGLE_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-slate-500 block mb-1">Body Font</label>
            <select
              value={theme.bodyFont}
              onChange={e => updateTheme({ bodyFont: e.target.value })}
              className="input-base text-[12px] py-1.5 w-full"
            >
              {GOOGLE_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* Border radius */}
      <section>
        <p className="panel-label mb-3 flex items-center gap-1.5">
          <Square size={12} className="text-indigo-600" /> Border Radius
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {BORDER_RADIUS_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => updateTheme({ borderRadius: opt.value })}
              className={[
                'px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-all text-left cursor-pointer',
                theme.borderRadius === opt.value
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-700 font-semibold'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* Live preview chip */}
      <section>
        <p className="panel-label mb-2.5 flex items-center gap-1.5">
          <Eye size={12} className="text-indigo-600" /> Token Preview
        </p>
        <div
          className="rounded-xl p-4 flex flex-col gap-2.5 border border-slate-200 shadow-xs"
          style={{ backgroundColor: theme.backgroundColor }}
        >
          <h3 style={{ fontFamily: `'${theme.headingFont}', sans-serif`, color: theme.textColor, margin: 0, fontSize: '16px', fontWeight: 700 }}>
            Heading Preview
          </h3>
          <p style={{ fontFamily: `'${theme.bodyFont}', sans-serif`, color: theme.textColor, opacity: 0.75, margin: 0, fontSize: '12px', lineHeight: 1.5 }}>
            Body text preview with your selected font.
          </p>
          <div className="flex gap-2">
            <span style={{ backgroundColor: theme.primaryColor, color: '#fff', padding: '5px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
              Primary
            </span>
            <span style={{ backgroundColor: theme.accentColor, color: '#fff', padding: '5px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
              Accent
            </span>
          </div>
        </div>
      </section>

      {/* Reset */}
      <button
        onClick={() => updateTheme(DEFAULT_THEME)}
        className="btn-secondary w-full justify-center text-[12px] py-2"
      >
        <RotateCcw size={12} /> Reset to defaults
      </button>
    </div>
  );
}
