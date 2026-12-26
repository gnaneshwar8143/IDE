import React, { useState } from 'react';
import {
  ChevronDown, ChevronRight, AlignLeft, AlignCenter, AlignRight,
  AlignJustify, Plus, Trash2, Copy, MousePointerClick, Eye, EyeOff,
} from 'lucide-react';
import { useEditorStore } from '../../../store/editorStore';
import type { ElementStyles, WebElement } from '../../../types';

// ─── Reusable mini components ─────────────────────────────────────────────────
function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-[11px] text-slate-500 w-20 shrink-0">{children}</label>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <Label>{label}</Label>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function Input({ value, onChange, type = 'text', placeholder = '' }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="input-base text-[12px] py-1"
    />
  );
}

function NumberInput({ value, onChange, min, max, unit = 'px' }: { value: string; onChange: (v: string) => void; min?: number; max?: number; unit?: string }) {
  const num = parseFloat(value) || 0;
  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        value={num}
        min={min}
        max={max}
        onChange={e => onChange(`${e.target.value}${unit}`)}
        className="input-base text-[12px] py-1 w-20"
      />
      <span className="text-[10px] text-slate-400">{unit}</span>
    </div>
  );
}

function ColorInput({ value, onChange, label: _label }: { value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <input
          type="color"
          value={value || '#000000'}
          onChange={e => onChange(e.target.value)}
          className="w-7 h-7 rounded cursor-pointer border border-slate-200 bg-slate-100 p-0.5"
        />
      </div>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="#000000 or rgba()"
        className="input-base text-[11px] py-1 flex-1 font-mono"
      />
    </div>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="input-base text-[12px] py-1 appearance-none cursor-pointer"
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function Collapsible({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-100">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900 hover:bg-slate-50/60 transition-colors cursor-pointer"
      >
        {title}
        {open ? <ChevronDown size={13} className="text-slate-400" /> : <ChevronRight size={13} className="text-slate-400" />}
      </button>
      {open && <div className="px-4 pb-4 pt-1">{children}</div>}
    </div>
  );
}

// ─── Style helpers ────────────────────────────────────────────────────────────
function parsePx(v: string | undefined, fallback = 0): number {
  if (!v) return fallback;
  return parseFloat(v) || fallback;
}

// ─── Style panels ─────────────────────────────────────────────────────────────
function TypographyPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  const FONT_FAMILIES = [
    { value: 'Inter, sans-serif', label: 'Inter' },
    { value: 'Georgia, serif', label: 'Georgia' },
    { value: 'Playfair Display, serif', label: 'Playfair Display' },
    { value: 'Roboto, sans-serif', label: 'Roboto' },
    { value: 'Montserrat, sans-serif', label: 'Montserrat' },
    { value: 'Poppins, sans-serif', label: 'Poppins' },
    { value: 'Oswald, sans-serif', label: 'Oswald' },
    { value: 'JetBrains Mono, monospace', label: 'JetBrains Mono' },
  ];

  const WEIGHTS = [
    { value: '300', label: 'Light (300)' }, { value: '400', label: 'Regular (400)' },
    { value: '500', label: 'Medium (500)' }, { value: '600', label: 'SemiBold (600)' },
    { value: '700', label: 'Bold (700)' }, { value: '800', label: 'ExtraBold (800)' }, { value: '900', label: 'Black (900)' },
  ];

  return (
    <>
      <Row label="Font">
        <Select value={styles.fontFamily ?? ''} onChange={v => onStyle('fontFamily', v)} options={FONT_FAMILIES} />
      </Row>
      <Row label="Size">
        <NumberInput value={styles.fontSize ?? '16px'} onChange={v => onStyle('fontSize', v)} />
      </Row>
      <Row label="Weight">
        <Select value={styles.fontWeight ?? '400'} onChange={v => onStyle('fontWeight', v)} options={WEIGHTS} />
      </Row>
      <Row label="Color">
        <ColorInput value={styles.color ?? '#000000'} onChange={v => onStyle('color', v)} />
      </Row>
      <Row label="Align">
        <div className="flex gap-1">
          {(['left', 'center', 'right', 'justify'] as const).map(align => {
            const Icon = { left: AlignLeft, center: AlignCenter, right: AlignRight, justify: AlignJustify }[align];
            return (
              <button
                key={align}
                onClick={() => onStyle('textAlign', align)}
                className={`p-1.5 rounded transition-all ${styles.textAlign === align ? 'bg-indigo-600 text-white' : 'btn-ghost'}`}
              >
                <Icon size={12} />
              </button>
            );
          })}
        </div>
      </Row>
      <Row label="Line H.">
        <Input value={styles.lineHeight ?? '1.5'} onChange={v => onStyle('lineHeight', v)} placeholder="1.5" />
      </Row>
      <Row label="Spacing">
        <Input value={styles.letterSpacing ?? '0'} onChange={v => onStyle('letterSpacing', v)} placeholder="0px" />
      </Row>
    </>
  );
}

function SpacingInput({
  label,
  prop,
  styles,
  onStyle,
}: {
  label: string;
  prop: keyof ElementStyles;
  styles: ElementStyles;
  onStyle: (k: keyof ElementStyles, v: string) => void;
}) {
  const raw = styles[prop] as string | undefined;
  const displayVal = raw !== undefined && raw !== '' ? parsePx(raw) : '';
  return (
    <div className="flex flex-col items-center gap-1">
      <input
        type="number"
        value={displayVal}
        placeholder="0"
        onChange={e => onStyle(prop, e.target.value === '' ? '' : `${e.target.value}px`)}
        className="input-base text-[11px] py-0.5 text-center w-14"
      />
      <span className="text-[9px] text-slate-400">{label}</span>
    </div>
  );
}

function SpacingPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  return (
    <>
      <p className="panel-label mb-2">Padding</p>
      <div className="grid grid-cols-3 gap-1 mb-1">
        <div />
        <SpacingInput label="Top" prop="paddingTop" styles={styles} onStyle={onStyle} />
        <div />
        <SpacingInput label="Left" prop="paddingLeft" styles={styles} onStyle={onStyle} />
        <div className="flex items-center justify-center">
          <div className="w-8 h-8 border border-slate-300 rounded" />
        </div>
        <SpacingInput label="Right" prop="paddingRight" styles={styles} onStyle={onStyle} />
        <div />
        <SpacingInput label="Bottom" prop="paddingBottom" styles={styles} onStyle={onStyle} />
        <div />
      </div>
      <p className="panel-label mb-2 mt-3">Margin</p>
      <div className="grid grid-cols-3 gap-1">
        <div />
        <SpacingInput label="Top" prop="marginTop" styles={styles} onStyle={onStyle} />
        <div />
        <SpacingInput label="Left" prop="marginLeft" styles={styles} onStyle={onStyle} />
        <div className="flex items-center justify-center">
          <div className="w-8 h-8 border border-dashed border-slate-300 rounded" />
        </div>
        <SpacingInput label="Right" prop="marginRight" styles={styles} onStyle={onStyle} />
        <div />
        <SpacingInput label="Bottom" prop="marginBottom" styles={styles} onStyle={onStyle} />
        <div />
      </div>
    </>
  );
}

function SizePanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  return (
    <>
      <Row label="Width">
        <Input value={styles.width ?? ''} onChange={v => onStyle('width', v)} placeholder="auto, 100%, 200px" />
      </Row>
      <Row label="Max W">
        <Input value={styles.maxWidth ?? ''} onChange={v => onStyle('maxWidth', v)} placeholder="none" />
      </Row>
      <Row label="Height">
        <Input value={styles.height ?? ''} onChange={v => onStyle('height', v)} placeholder="auto" />
      </Row>
      <Row label="Min H">
        <Input value={styles.minHeight ?? ''} onChange={v => onStyle('minHeight', v)} placeholder="0px" />
      </Row>
    </>
  );
}

function BackgroundPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  return (
    <>
      <Row label="Color">
        <ColorInput value={styles.backgroundColor ?? ''} onChange={v => onStyle('backgroundColor', v)} />
      </Row>
      <Row label="Image">
        <Input value={styles.backgroundImage ?? ''} onChange={v => onStyle('backgroundImage', v)} placeholder="url(...)" />
      </Row>
      <Row label="Size">
        <Select value={styles.backgroundSize ?? 'cover'} onChange={v => onStyle('backgroundSize', v)} options={[
          { value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' }, { value: 'auto', label: 'Auto' }, { value: '100% 100%', label: 'Stretch' },
        ]} />
      </Row>
      <Row label="Position">
        <Select value={styles.backgroundPosition ?? 'center'} onChange={v => onStyle('backgroundPosition', v)} options={[
          { value: 'center', label: 'Center' }, { value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' },
        ]} />
      </Row>
    </>
  );
}

function BorderPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  return (
    <>
      <Row label="Border">
        <Input value={styles.border ?? ''} onChange={v => onStyle('border', v)} placeholder="1px solid #e2e8f0" />
      </Row>
      <Row label="Radius">
        <NumberInput value={styles.borderRadius ?? '0px'} onChange={v => onStyle('borderRadius', v)} />
      </Row>
      <Row label="Shadow">
        <Input value={styles.boxShadow ?? ''} onChange={v => onStyle('boxShadow', v)} placeholder="0 4px 24px rgba(0,0,0,0.1)" />
      </Row>
      <Row label="Opacity">
        <div className="flex items-center gap-2">
          <input
            type="range" min={0} max={1} step={0.01}
            value={parseFloat(styles.opacity ?? '1')}
            onChange={e => onStyle('opacity', e.target.value)}
            className="flex-1 accent-indigo-600"
          />
          <span className="text-[11px] text-slate-500 w-8 text-right">{Math.round(parseFloat(styles.opacity ?? '1') * 100)}%</span>
        </div>
      </Row>
    </>
  );
}

function LayoutPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  return (
    <>
      <div className="mb-3">
        <span className="text-[10px] text-slate-500 font-semibold block mb-1.5 uppercase tracking-wider">Quick Layout Grid</span>
        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => {
              onStyle('display', 'flex');
              onStyle('flexDirection', 'column');
              onStyle('gap', '16px');
            }}
            className="btn-secondary text-[10px] py-1 px-1 justify-center hover:border-indigo-400 hover:text-indigo-700"
            title="1 Column (Vertical Stack)"
          >
            1 Col
          </button>
          <button
            type="button"
            onClick={() => {
              onStyle('display', 'grid');
              onStyle('gridTemplateColumns', 'repeat(2, 1fr)');
              onStyle('gap', '32px');
              onStyle('alignItems', 'center');
            }}
            className="btn-secondary text-[10px] py-1 px-1 justify-center hover:border-indigo-400 hover:text-indigo-700"
            title="2 Columns (50/50 Split)"
          >
            2 Cols
          </button>
          <button
            type="button"
            onClick={() => {
              onStyle('display', 'grid');
              onStyle('gridTemplateColumns', '3fr 2fr');
              onStyle('gap', '32px');
              onStyle('alignItems', 'center');
            }}
            className="btn-secondary text-[10px] py-1 px-1 justify-center hover:border-indigo-400 hover:text-indigo-700"
            title="2 Columns (60/40 Split)"
          >
            60/40
          </button>
          <button
            type="button"
            onClick={() => {
              onStyle('display', 'grid');
              onStyle('gridTemplateColumns', 'repeat(3, 1fr)');
              onStyle('gap', '24px');
              onStyle('alignItems', 'stretch');
            }}
            className="btn-secondary text-[10px] py-1 px-1 justify-center hover:border-indigo-400 hover:text-indigo-700"
            title="3 Columns (33/33/33)"
          >
            3 Cols
          </button>
        </div>
      </div>

      <Row label="Display">
        <Select value={styles.display ?? 'block'} onChange={v => onStyle('display', v)} options={[
          { value: 'block', label: 'Block' }, { value: 'flex', label: 'Flex' }, { value: 'grid', label: 'Grid' }, { value: 'inline', label: 'Inline' }, { value: 'inline-block', label: 'Inline Block' },
        ]} />
      </Row>
      {styles.display === 'flex' && (
        <>
          <Row label="Direction">
            <Select value={styles.flexDirection ?? 'row'} onChange={v => onStyle('flexDirection', v)} options={[
              { value: 'row', label: 'Row' }, { value: 'row-reverse', label: 'Row Reverse' }, { value: 'column', label: 'Column' }, { value: 'column-reverse', label: 'Column Reverse' },
            ]} />
          </Row>
          <Row label="Justify">
            <Select value={styles.justifyContent ?? 'flex-start'} onChange={v => onStyle('justifyContent', v)} options={[
              { value: 'flex-start', label: 'Start' }, { value: 'center', label: 'Center' }, { value: 'flex-end', label: 'End' }, { value: 'space-between', label: 'Space Between' }, { value: 'space-around', label: 'Space Around' },
            ]} />
          </Row>
          <Row label="Align">
            <Select value={styles.alignItems ?? 'stretch'} onChange={v => onStyle('alignItems', v)} options={[
              { value: 'stretch', label: 'Stretch' }, { value: 'flex-start', label: 'Start' }, { value: 'center', label: 'Center' }, { value: 'flex-end', label: 'End' },
            ]} />
          </Row>
          <Row label="Wrap">
            <Select value={styles.flexWrap ?? 'nowrap'} onChange={v => onStyle('flexWrap', v)} options={[
              { value: 'nowrap', label: 'No Wrap' }, { value: 'wrap', label: 'Wrap' },
            ]} />
          </Row>
        </>
      )}
      {styles.display === 'grid' && (
        <Row label="Columns">
          <Input value={styles.gridTemplateColumns ?? ''} onChange={v => onStyle('gridTemplateColumns', v)} placeholder="repeat(3, 1fr)" />
        </Row>
      )}
      <Row label="Gap">
        <Input value={styles.gap ?? ''} onChange={v => onStyle('gap', v)} placeholder="16px" />
      </Row>
    </>
  );
}

// ─── Element-specific panels ──────────────────────────────────────────────────
function HeadingPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Content">
      <Row label="Level">
        <Select value={String(element.level)} onChange={v => onUpdate({ level: parseInt(v) })} options={[
          { value: '1', label: 'H1 — Title' }, { value: '2', label: 'H2 — Section' },
          { value: '3', label: 'H3 — Subsection' }, { value: '4', label: 'H4' },
        ]} />
      </Row>
      <div className="mb-2">
        <Label>Text</Label>
        <textarea
          value={element.content}
          onChange={e => onUpdate({ content: e.target.value })}
          rows={3}
          className="input-base text-[12px] mt-1 resize-none"
        />
      </div>
    </Collapsible>
  );
}

function ParagraphPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Content">
      <textarea
        value={element.content}
        onChange={e => onUpdate({ content: e.target.value })}
        rows={5}
        className="input-base text-[12px] resize-none"
        placeholder="Enter text content…"
      />
    </Collapsible>
  );
}

function ButtonPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Button Settings">
      <Row label="Text">
        <Input value={element.text} onChange={v => onUpdate({ text: v })} placeholder="Button text" />
      </Row>
      <Row label="URL">
        <Input value={element.href} onChange={v => onUpdate({ href: v })} placeholder="https://…" />
      </Row>
      <Row label="Target">
        <Select value={element.target} onChange={v => onUpdate({ target: v })} options={[
          { value: '_self', label: 'Same Tab' }, { value: '_blank', label: 'New Tab' },
        ]} />
      </Row>
    </Collapsible>
  );
}

function ImagePanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Image Settings">
      <Row label="URL">
        <Input value={element.src} onChange={v => onUpdate({ src: v })} placeholder="https://…" />
      </Row>
      <Row label="Alt Text">
        <Input value={element.alt} onChange={v => onUpdate({ alt: v })} placeholder="Describe the image" />
      </Row>
      <Row label="Fit">
        <Select value={element.styles?.objectFit ?? 'cover'} onChange={v => onUpdate({ styles: { ...element.styles, objectFit: v } })} options={[
          { value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' }, { value: 'fill', label: 'Fill' }, { value: 'none', label: 'None' },
        ]} />
      </Row>
    </Collapsible>
  );
}

function CardPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Card Settings">
      <Row label="Title">
        <Input value={element.title} onChange={v => onUpdate({ title: v })} placeholder="Card title" />
      </Row>
      <div className="mb-2.5">
        <Label>Description</Label>
        <textarea
          value={element.description}
          onChange={e => onUpdate({ description: e.target.value })}
          rows={3}
          className="input-base text-[12px] mt-1 resize-none w-full"
          placeholder="Card description"
        />
      </div>
      <Row label="Image URL">
        <Input value={element.image ?? ''} onChange={v => onUpdate({ image: v })} placeholder="https://…" />
      </Row>
      <Row label="Button Text">
        <Input value={element.buttonText ?? ''} onChange={v => onUpdate({ buttonText: v })} placeholder="Learn More" />
      </Row>
      <Row label="Button Link">
        <Input value={element.buttonHref ?? ''} onChange={v => onUpdate({ buttonHref: v })} placeholder="#" />
      </Row>
    </Collapsible>
  );
}

function NavbarPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  const links = element.links ?? [];

  const updateLink = (idx: number, key: string, val: string) => {
    const updated = links.map((l: any, i: number) => i === idx ? { ...l, [key]: val } : l);
    onUpdate({ links: updated });
  };

  const addLink = () => {
    onUpdate({ links: [...links, { label: 'New Link', href: '#' }] });
  };

  const removeLink = (idx: number) => {
    onUpdate({ links: links.filter((_: any, i: number) => i !== idx) });
  };

  return (
    <Collapsible title="Navbar Settings">
      <Row label="Logo Text">
        <Input value={element.logo} onChange={v => onUpdate({ logo: v })} placeholder="Brand" />
      </Row>
      <div className="mt-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-500">Navigation Links</span>
          <button onClick={addLink} className="btn-ghost text-[10px] py-0.5 px-1.5 flex items-center gap-1 text-indigo-600">
            <Plus size={10} /> Add Link
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {links.map((link: any, i: number) => (
            <div key={i} className="flex items-center gap-1.5 bg-slate-50/90 p-2 rounded border border-slate-200/90">
              <input
                value={link.label}
                onChange={e => updateLink(i, 'label', e.target.value)}
                placeholder="Label"
                className="input-base text-[11px] py-1 flex-1"
              />
              <input
                value={link.href}
                onChange={e => updateLink(i, 'href', e.target.value)}
                placeholder="URL"
                className="input-base text-[11px] py-1 flex-1"
              />
              <button onClick={() => removeLink(i)} className="btn-ghost text-red-500 p-1">
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </Collapsible>
  );
}

function TestimonialPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Testimonial Settings">
      <div className="mb-2.5">
        <Label>Quote</Label>
        <textarea
          value={element.quote}
          onChange={e => onUpdate({ quote: e.target.value })}
          rows={3}
          className="input-base text-[12px] mt-1 resize-none w-full"
          placeholder="Quote text..."
        />
      </div>
      <Row label="Author">
        <Input value={element.author} onChange={v => onUpdate({ author: v })} placeholder="Jane Doe" />
      </Row>
      <Row label="Role">
        <Input value={element.role} onChange={v => onUpdate({ role: v })} placeholder="CEO at Acme" />
      </Row>
      <Row label="Avatar URL">
        <Input value={element.avatar ?? ''} onChange={v => onUpdate({ avatar: v })} placeholder="https://…" />
      </Row>
      <Row label="Rating">
        <Select
          value={String(element.rating ?? 5)}
          onChange={v => onUpdate({ rating: parseInt(v) })}
          options={[
            { value: '5', label: '★★★★★ (5 Stars)' },
            { value: '4', label: '★★★★☆ (4 Stars)' },
            { value: '3', label: '★★★☆☆ (3 Stars)' },
            { value: '2', label: '★★☆☆☆ (2 Stars)' },
            { value: '1', label: '★☆☆☆☆ (1 Star)' },
          ]}
        />
      </Row>
    </Collapsible>
  );
}

function PricingPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  const plans = element.plans ?? [];

  const updatePlan = (idx: number, updates: any) => {
    const updated = plans.map((p: any, i: number) => i === idx ? { ...p, ...updates } : p);
    onUpdate({ plans: updated });
  };

  const addPlan = () => {
    onUpdate({
      plans: [
        ...plans,
        {
          name: 'New Tier',
          price: '$49',
          period: '/mo',
          features: ['Feature 1', 'Feature 2'],
          buttonText: 'Get Started',
          highlighted: false,
        },
      ],
    });
  };

  const removePlan = (idx: number) => {
    onUpdate({ plans: plans.filter((_: any, i: number) => i !== idx) });
  };

  return (
    <Collapsible title="Pricing Tiers">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-semibold text-slate-500">Plans ({plans.length})</span>
        <button onClick={addPlan} className="btn-ghost text-[10px] py-0.5 px-1.5 flex items-center gap-1 text-indigo-600">
          <Plus size={10} /> Add Tier
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {plans.map((plan: any, i: number) => (
          <div key={i} className="bg-slate-50/90 p-3 rounded-lg border border-slate-200/90 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800">Plan #{i + 1}</span>
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-slate-500 flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={plan.highlighted}
                    onChange={e => updatePlan(i, { highlighted: e.target.checked })}
                    className="accent-indigo-600 rounded"
                  />
                  Featured
                </label>
                {plans.length > 1 && (
                  <button onClick={() => removePlan(i)} className="btn-ghost text-red-500 p-0.5">
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input value={plan.name} onChange={v => updatePlan(i, { name: v })} placeholder="Name" />
              <Input value={plan.price} onChange={v => updatePlan(i, { price: v })} placeholder="Price" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input value={plan.period} onChange={v => updatePlan(i, { period: v })} placeholder="Period" />
              <Input value={plan.buttonText} onChange={v => updatePlan(i, { buttonText: v })} placeholder="Button" />
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block mb-1">Features (comma-separated):</span>
              <textarea
                value={plan.features?.join(', ') ?? ''}
                onChange={e => updatePlan(i, { features: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                rows={2}
                className="input-base text-[11px] py-1 resize-none w-full"
                placeholder="Feature 1, Feature 2, Feature 3"
              />
            </div>
          </div>
        ))}
      </div>
    </Collapsible>
  );
}

function FormPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  const fields = element.fields ?? [];

  const updateField = (idx: number, updates: any) => {
    const updated = fields.map((f: any, i: number) => i === idx ? { ...f, ...updates } : f);
    onUpdate({ fields: updated });
  };

  const addField = () => {
    onUpdate({
      fields: [...fields, { type: 'text', label: 'New Field', placeholder: 'Enter value', required: false }],
    });
  };

  const removeField = (idx: number) => {
    onUpdate({ fields: fields.filter((_: any, i: number) => i !== idx) });
  };

  return (
    <Collapsible title="Form Settings">
      <Row label="Button Text">
        <Input value={element.submitText} onChange={v => onUpdate({ submitText: v })} placeholder="Send Message" />
      </Row>
      <div className="mt-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-500">Form Fields</span>
          <button onClick={addField} className="btn-ghost text-[10px] py-0.5 px-1.5 flex items-center gap-1 text-indigo-600">
            <Plus size={10} /> Add Field
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {fields.map((field: any, i: number) => (
            <div key={i} className="bg-slate-50/90 p-2.5 rounded border border-slate-200/90 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Input value={field.label} onChange={v => updateField(i, { label: v })} placeholder="Label" />
                <button onClick={() => removeField(i)} className="btn-ghost text-red-500 p-1 ml-1">
                  <Trash2 size={11} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Select
                  value={field.type}
                  onChange={v => updateField(i, { type: v })}
                  options={[
                    { value: 'text', label: 'Text' },
                    { value: 'email', label: 'Email' },
                    { value: 'tel', label: 'Phone' },
                    { value: 'textarea', label: 'Textarea' },
                  ]}
                />
                <Input value={field.placeholder} onChange={v => updateField(i, { placeholder: v })} placeholder="Placeholder" />
              </div>
              <label className="text-[10px] text-slate-500 flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={e => updateField(i, { required: e.target.checked })}
                  className="accent-indigo-600 rounded"
                />
                Required field
              </label>
            </div>
          ))}
        </div>
      </div>
    </Collapsible>
  );
}

function FooterPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  const links = element.links ?? [];

  const updateLink = (idx: number, key: string, val: string) => {
    const updated = links.map((l: any, i: number) => i === idx ? { ...l, [key]: val } : l);
    onUpdate({ links: updated });
  };

  const addLink = () => {
    onUpdate({ links: [...links, { label: 'New Link', href: '#' }] });
  };

  const removeLink = (idx: number) => {
    onUpdate({ links: links.filter((_: any, i: number) => i !== idx) });
  };

  return (
    <Collapsible title="Footer Settings">
      <Row label="Logo Text">
        <Input value={element.logo} onChange={v => onUpdate({ logo: v })} placeholder="Brand" />
      </Row>
      <Row label="Tagline">
        <Input value={element.tagline ?? ''} onChange={v => onUpdate({ tagline: v })} placeholder="Building great things." />
      </Row>
      <Row label="Copyright">
        <Input value={element.copyright ?? ''} onChange={v => onUpdate({ copyright: v })} placeholder="© 2026 Company." />
      </Row>
      <div className="mt-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-500">Footer Links</span>
          <button onClick={addLink} className="btn-ghost text-[10px] py-0.5 px-1.5 flex items-center gap-1 text-indigo-600">
            <Plus size={10} /> Add Link
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {links.map((link: any, i: number) => (
            <div key={i} className="flex items-center gap-1.5 bg-slate-50/90 p-2 rounded border border-slate-200/90">
              <input
                value={link.label}
                onChange={e => updateLink(i, 'label', e.target.value)}
                placeholder="Label"
                className="input-base text-[11px] py-1 flex-1"
              />
              <input
                value={link.href}
                onChange={e => updateLink(i, 'href', e.target.value)}
                placeholder="URL"
                className="input-base text-[11px] py-1 flex-1"
              />
              <button onClick={() => removeLink(i)} className="btn-ghost text-red-500 p-1">
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </Collapsible>
  );
}

function VideoPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="Video Settings">
      <Row label="Video URL">
        <Input value={element.src} onChange={v => onUpdate({ src: v })} placeholder="https://… or .mp4 URL" />
      </Row>
      <Row label="Poster URL">
        <Input value={element.poster ?? ''} onChange={v => onUpdate({ poster: v })} placeholder="Thumbnail URL" />
      </Row>
      <div className="grid grid-cols-2 gap-2 mt-2">
        <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={element.autoplay}
            onChange={e => onUpdate({ autoplay: e.target.checked })}
            className="accent-indigo-600 rounded"
          />
          Autoplay
        </label>
        <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={element.loop}
            onChange={e => onUpdate({ loop: e.target.checked })}
            className="accent-indigo-600 rounded"
          />
          Loop
        </label>
        <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={element.muted}
            onChange={e => onUpdate({ muted: e.target.checked })}
            className="accent-indigo-600 rounded"
          />
          Muted
        </label>
        <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={element.controls}
            onChange={e => onUpdate({ controls: e.target.checked })}
            className="accent-indigo-600 rounded"
          />
          Controls
        </label>
      </div>
    </Collapsible>
  );
}

function GalleryPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  const images = element.images ?? [];

  const updateImage = (idx: number, key: string, val: string) => {
    const updated = images.map((img: any, i: number) => i === idx ? { ...img, [key]: val } : img);
    onUpdate({ images: updated });
  };

  const addImage = () => {
    onUpdate({
      images: [
        ...images,
        { src: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=80', alt: 'Gallery Image' },
      ],
    });
  };

  const removeImage = (idx: number) => {
    onUpdate({ images: images.filter((_: any, i: number) => i !== idx) });
  };

  return (
    <Collapsible title="Gallery Settings">
      <Row label="Columns">
        <Select
          value={String(element.columns ?? 3)}
          onChange={v => onUpdate({ columns: parseInt(v) })}
          options={[
            { value: '1', label: '1 Column' },
            { value: '2', label: '2 Columns' },
            { value: '3', label: '3 Columns' },
            { value: '4', label: '4 Columns' },
          ]}
        />
      </Row>
      <div className="mt-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-500">Images ({images.length})</span>
          <button onClick={addImage} className="btn-ghost text-[10px] py-0.5 px-1.5 flex items-center gap-1 text-indigo-600">
            <Plus size={10} /> Add Image
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {images.map((img: any, i: number) => (
            <div key={i} className="flex items-center gap-2 bg-slate-50/90 p-2 rounded border border-slate-200/90">
              <img src={img.src} alt={img.alt} className="w-9 h-9 object-cover rounded shrink-0 bg-slate-100" />
              <div className="flex-1 flex flex-col gap-1 min-w-0">
                <input
                  value={img.src}
                  onChange={e => updateImage(i, 'src', e.target.value)}
                  placeholder="URL"
                  className="input-base text-[10px] py-0.5"
                />
                <input
                  value={img.alt}
                  onChange={e => updateImage(i, 'alt', e.target.value)}
                  placeholder="Alt text"
                  className="input-base text-[10px] py-0.5"
                />
              </div>
              <button onClick={() => removeImage(i)} className="btn-ghost text-red-500 p-1">
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </Collapsible>
  );
}

function HtmlPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="HTML Code">
      <textarea
        value={element.html}
        onChange={e => onUpdate({ html: e.target.value })}
        rows={6}
        className="input-base text-[11px] font-mono resize-none w-full"
        placeholder="<div>Custom HTML here</div>"
      />
    </Collapsible>
  );
}

const MODEL_PRESETS = [
  { label: 'Astronaut', url: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb' },
  { label: 'Damaged Helmet', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb' },
  { label: 'Robot Expressive', url: 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb' },
  { label: 'Materials Shoe', url: 'https://modelviewer.dev/shared-assets/models/glTF-Sample-Models/2.0/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb' },
];

function Model3DPanel({ element, onUpdate }: { element: any; onUpdate: (u: any) => void }) {
  return (
    <Collapsible title="3D Model Settings">
      <Row label="Provider">
        <Select
          value={element.provider || 'model-viewer'}
          onChange={v => onUpdate({ provider: v })}
          options={[
            { value: 'model-viewer', label: 'Google 3D (.glb / .gltf)' },
            { value: 'spline', label: 'Spline 3D Embed' },
            { value: 'interactive-crystal', label: 'Holographic Crystal (WebGL)' },
          ]}
        />
      </Row>

      {element.provider !== 'interactive-crystal' && (
        <>
          <Row label="Model URL">
            <Input
              value={element.src || ''}
              onChange={v => onUpdate({ src: v })}
              placeholder={element.provider === 'spline' ? 'https://my.spline.design/...' : 'https://.../model.glb'}
            />
          </Row>

          {element.provider === 'model-viewer' && (
            <div className="mb-3">
              <span className="text-[10px] text-slate-500 font-semibold block mb-1 uppercase tracking-wider">Quick Presets</span>
              <div className="grid grid-cols-2 gap-1">
                {MODEL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onUpdate({ src: preset.url })}
                    className="btn-secondary text-[10px] py-1 px-1.5 truncate text-left hover:border-indigo-400 hover:text-indigo-700"
                    title={preset.label}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {element.provider === 'model-viewer' && (
        <>
          <div className="flex items-center justify-between py-1 mb-2">
            <span className="text-[11px] text-slate-500">Auto Rotate</span>
            <input
              type="checkbox"
              checked={element.autoRotate ?? true}
              onChange={e => onUpdate({ autoRotate: e.target.checked })}
              className="accent-indigo-600 rounded"
            />
          </div>

          <div className="flex items-center justify-between py-1 mb-2">
            <span className="text-[11px] text-slate-500">Camera Orbit Controls</span>
            <input
              type="checkbox"
              checked={element.cameraControls ?? true}
              onChange={e => onUpdate({ cameraControls: e.target.checked })}
              className="accent-indigo-600 rounded"
            />
          </div>

          <Row label="Shadow">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={element.shadowIntensity ?? 1}
                onChange={e => onUpdate({ shadowIntensity: parseFloat(e.target.value) })}
                className="flex-1 accent-indigo-600"
              />
              <span className="text-[11px] text-slate-500 w-8 text-right">{element.shadowIntensity ?? 1}</span>
            </div>
          </Row>
        </>
      )}

      <Row label="Alt Text">
        <Input
          value={element.alt || ''}
          onChange={v => onUpdate({ alt: v })}
          placeholder="Interactive 3D model"
        />
      </Row>
    </Collapsible>
  );
}

function Transforms3DPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  const rotX = parseFloat(styles.rotateX ?? '0') || 0;
  const rotY = parseFloat(styles.rotateY ?? '0') || 0;
  const transZ = parseFloat(styles.translateZ ?? '0') || 0;
  const persp = parseFloat(styles.perspective ?? '1000') || 1000;

  return (
    <>
      <Row label="Perspective">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={300}
            max={2000}
            step={50}
            value={persp}
            onChange={e => onStyle('perspective', `${e.target.value}px`)}
            className="flex-1 accent-indigo-600"
          />
          <span className="text-[11px] text-slate-500 w-12 text-right">{persp}px</span>
        </div>
      </Row>
      <Row label="Tilt X (Pitch)">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={-45}
            max={45}
            step={1}
            value={rotX}
            onChange={e => onStyle('rotateX', `${e.target.value}deg`)}
            className="flex-1 accent-indigo-600"
          />
          <span className="text-[11px] text-slate-500 w-12 text-right">{rotX}°</span>
        </div>
      </Row>
      <Row label="Tilt Y (Yaw)">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={-45}
            max={45}
            step={1}
            value={rotY}
            onChange={e => onStyle('rotateY', `${e.target.value}deg`)}
            className="flex-1 accent-indigo-600"
          />
          <span className="text-[11px] text-slate-500 w-12 text-right">{rotY}°</span>
        </div>
      </Row>
      <Row label="Depth Z">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={-100}
            max={200}
            step={5}
            value={transZ}
            onChange={e => onStyle('translateZ', `${e.target.value}px`)}
            className="flex-1 accent-indigo-600"
          />
          <span className="text-[11px] text-slate-500 w-12 text-right">{transZ}px</span>
        </div>
      </Row>
      {(rotX !== 0 || rotY !== 0 || transZ !== 0) && (
        <button
          type="button"
          onClick={() => {
            onStyle('rotateX', '0deg');
            onStyle('rotateY', '0deg');
            onStyle('translateZ', '0px');
          }}
          className="btn-secondary w-full text-[11px] py-1 mt-1 text-slate-500 hover:text-slate-900"
        >
          Reset 3D Transforms
        </button>
      )}
    </>
  );
}

function AnimationsPanel({ styles, onStyle }: { styles: ElementStyles; onStyle: (k: keyof ElementStyles, v: string) => void }) {
  const duration = parseFloat(styles.animationDuration ?? '0.7') || 0.7;
  const delay = parseFloat(styles.animationDelay ?? '0') || 0;

  return (
    <>
      <Row label="Entrance">
        <Select
          value={styles.animationType ?? 'none'}
          onChange={v => onStyle('animationType', v)}
          options={[
            { value: 'none', label: 'None' },
            { value: 'fadeIn', label: 'Fade In' },
            { value: 'slideUp', label: 'Slide Up' },
            { value: 'slideDown', label: 'Slide Down' },
            { value: 'zoomIn', label: 'Zoom In' },
            { value: 'bounce', label: 'Bounce' },
            { value: 'float3d', label: '3D Floating Hover' },
          ]}
        />
      </Row>

      {styles.animationType && styles.animationType !== 'none' && (
        <>
          <Row label="Duration">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.1}
                value={duration}
                onChange={e => onStyle('animationDuration', `${e.target.value}s`)}
                className="flex-1 accent-indigo-600"
              />
              <span className="text-[11px] text-slate-500 w-10 text-right">{duration}s</span>
            </div>
          </Row>

          <Row label="Delay">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={delay}
                onChange={e => onStyle('animationDelay', `${e.target.value}s`)}
                className="flex-1 accent-indigo-600"
              />
              <span className="text-[11px] text-slate-500 w-10 text-right">{delay}s</span>
            </div>
          </Row>

          <div className="flex items-center justify-between py-1 mb-2">
            <span className="text-[11px] text-slate-500">Infinite Repeat</span>
            <input
              type="checkbox"
              checked={styles.animationIteration === 'infinite'}
              onChange={e => onStyle('animationIteration', e.target.checked ? 'infinite' : 'once')}
              className="accent-indigo-600 rounded"
            />
          </div>
        </>
      )}

      <div className="pt-2 border-t border-slate-200/70 mt-1">
        <Row label="Hover Effect">
          <Select
            value={styles.hoverEffect ?? 'none'}
            onChange={v => onStyle('hoverEffect', v)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'lift', label: 'Lift Up (-6px)' },
              { value: 'scale', label: 'Scale Up (1.05x)' },
              { value: 'glow', label: 'Neon Glow' },
              { value: 'tilt3d', label: '3D Spatial Tilt' },
            ]}
          />
        </Row>
      </div>
    </>
  );
}

function findElementInTree(elements: WebElement[], id: string): WebElement | null {
  for (const el of elements) {
    if (el.id === id) return el;
    if (el.children && el.children.length > 0) {
      const found = findElementInTree(el.children, id);
      if (found) return found;
    }
  }
  return null;
}

function NoSelection() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6">
      <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center mb-3.5 border border-indigo-100 text-indigo-600">
        <MousePointerClick size={20} />
      </div>
      <p className="text-[13.5px] font-bold text-slate-900 mb-1">Inspector Ready</p>
      <p className="text-[12px] text-slate-500 leading-relaxed max-w-[210px]">
        Select any element or section on the canvas to edit layout, typography, colors, 3D tilt, and responsive styles.
      </p>
    </div>
  );
}

// ─── Main Right Panel ─────────────────────────────────────────────────────────
export function RightPanel() {
  const {
    project, activePageId, selectedSectionId, selectedElementId,
    updateElement, updateSection, duplicateSection, deleteSection, pushHistory, previewMode,
  } = useEditorStore();

  const page = project?.pages.find(p => p.id === activePageId);
  const section = page?.sections.find(s => s.id === selectedSectionId);
  const element = section ? findElementInTree(section.elements, selectedElementId ?? '') : null;

  // Active styles merged with current breakpoint overrides (Feature 2)
  const activeStyles: ElementStyles = element ? {
    ...element.styles,
    ...(previewMode !== 'desktop' && element.responsiveStyles?.[previewMode] ? element.responsiveStyles[previewMode] : {}),
  } : {};

  const handleStyleChange = (key: keyof ElementStyles, value: string) => {
    if (!section || !element) return;
    if (previewMode === 'desktop') {
      updateElement(section.id, element.id, {
        styles: { ...element.styles, [key]: value },
      });
    } else {
      const currentOverrides = element.responsiveStyles?.[previewMode] ?? {};
      updateElement(section.id, element.id, {
        responsiveStyles: {
          ...element.responsiveStyles,
          [previewMode]: { ...currentOverrides, [key]: value },
        },
      });
    }
  };

  const handleClearBreakpointOverrides = () => {
    if (!section || !element || previewMode === 'desktop') return;
    const nextResponsive = { ...element.responsiveStyles };
    delete nextResponsive[previewMode];
    updateElement(section.id, element.id, { responsiveStyles: nextResponsive });
  };

  const handleUpdate = (updates: Partial<WebElement>) => {
    if (!section || !element) return;
    updateElement(section.id, element.id, updates);
  };

  const activeSectionStyles: ElementStyles = section ? {
    ...section.styles,
    ...(previewMode !== 'desktop' && section.responsiveStyles?.[previewMode]
      ? section.responsiveStyles[previewMode]
      : {}),
  } : {};

  const handleSectionStyle = (key: keyof ElementStyles, value: string) => {
    if (!section) return;
    if (previewMode === 'desktop') {
      updateSection(section.id, { styles: { ...section.styles, [key]: value } });
    } else {
      const currentOverrides = section.responsiveStyles?.[previewMode] ?? {};
      updateSection(section.id, {
        responsiveStyles: {
          ...section.responsiveStyles,
          [previewMode]: { ...currentOverrides, [key]: value },
        },
      });
    }
  };

  const handleClearSectionBreakpointOverrides = () => {
    if (!section || previewMode === 'desktop') return;
    const nextResponsive = { ...section.responsiveStyles };
    delete nextResponsive[previewMode];
    updateSection(section.id, { responsiveStyles: nextResponsive });
  };

  return (
    <aside className="w-[var(--panel-w)] flex flex-col bg-white border-l border-slate-200/90 shrink-0 overflow-hidden h-full">
      {!element && !section ? (
        <NoSelection />
      ) : element ? (
        <>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/90 shrink-0 bg-white">
            <div className="flex items-center gap-2 min-w-0">
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-slate-900 capitalize truncate">{element.name}</p>
                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded mt-0.5">
                  {element.type}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={() => { pushHistory('Duplicate'); useEditorStore.getState().duplicateElement(section!.id, element.id); }}
                className="btn-ghost p-1.5 text-slate-500 hover:text-indigo-600"
                title="Duplicate element"
              >
                <Copy size={13} />
              </button>
              <button
                onClick={() => { pushHistory('Delete'); useEditorStore.getState().deleteElement(section!.id, element.id); }}
                className="btn-ghost text-red-500 hover:text-red-600 hover:bg-red-50 p-1.5"
                title="Delete element"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Breakpoint Overrides Indicator Banner (Feature 2) */}
          <div className={`px-4 py-2 flex items-center justify-between text-[11px] border-b ${
            previewMode === 'desktop'
              ? 'bg-slate-50 border-slate-200/80 text-slate-500'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className={`w-1.5 h-1.5 rounded-full ${previewMode === 'desktop' ? 'bg-slate-400' : 'bg-indigo-600 animate-pulse'}`} />
              {previewMode === 'desktop' ? 'Desktop · Base Styles' : `${previewMode.toUpperCase()} · Responsive Overrides`}
            </span>
            {previewMode !== 'desktop' && element.responsiveStyles?.[previewMode] && (
              <button
                type="button"
                onClick={handleClearBreakpointOverrides}
                className="text-[10.5px] font-semibold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                title="Revert to Desktop base styles"
              >
                Reset
              </button>
            )}
          </div>

          {/* Panels */}
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {/* Element-specific content panels */}
            {element.type === 'heading'     && <HeadingPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'paragraph'   && <ParagraphPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'button'      && <ButtonPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'image'       && <ImagePanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'card'        && <CardPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'navbar'      && <NavbarPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'pricing'     && <PricingPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'testimonial' && <TestimonialPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'form'        && <FormPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'footer'      && <FooterPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'video'       && <VideoPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'gallery'     && <GalleryPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'html'        && <HtmlPanel element={element} onUpdate={handleUpdate} />}
            {element.type === 'model3d'     && <Model3DPanel element={element} onUpdate={handleUpdate} />}

            {/* Style panels — dynamic responsive tokens */}
            <Collapsible title="Typography">
              <TypographyPanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            <Collapsible title="3D Transforms & Tilt" defaultOpen={false}>
              <Transforms3DPanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            <Collapsible title="Animations & Effects" defaultOpen={false}>
              <AnimationsPanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            <Collapsible title="Size" defaultOpen={false}>
              <SizePanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            <Collapsible title="Spacing" defaultOpen={false}>
              <SpacingPanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            <Collapsible title="Background" defaultOpen={false}>
              <BackgroundPanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            <Collapsible title="Border & Shadow" defaultOpen={false}>
              <BorderPanel styles={activeStyles} onStyle={handleStyleChange} />
            </Collapsible>
            {(element.type === 'container' || element.type === 'navbar') && (
              <Collapsible title="Layout" defaultOpen={false}>
                <LayoutPanel styles={activeStyles} onStyle={handleStyleChange} />
              </Collapsible>
            )}
          </div>
        </>
      ) : section ? (
        <>
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200/90 shrink-0 bg-white">
            <div className="min-w-0 flex-1">
              <input
                value={section.name}
                onChange={e => updateSection(section.id, { name: e.target.value })}
                aria-label="Section name"
                className="input-base text-[12.5px] font-bold text-slate-900 py-0.5 px-1.5 -ml-1.5 w-full bg-transparent border-transparent hover:border-slate-200 focus:bg-white focus:border-indigo-500"
              />
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded mt-0.5">
                Section
              </span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  pushHistory(section.hidden ? 'Show section' : 'Hide section');
                  updateSection(section.id, { hidden: !section.hidden });
                }}
                className="btn-ghost p-1.5 text-slate-500 hover:text-indigo-600"
                title={section.hidden ? 'Show section' : 'Hide section'}
              >
                {section.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
              <button
                type="button"
                onClick={() => {
                  pushHistory('Duplicate section');
                  duplicateSection(section.id);
                }}
                className="btn-ghost p-1.5 text-slate-500 hover:text-indigo-600"
                title="Duplicate section"
              >
                <Copy size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  pushHistory('Delete section');
                  deleteSection(section.id);
                }}
                className="btn-ghost text-red-500 hover:text-red-600 hover:bg-red-50 p-1.5"
                title="Delete section"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Breakpoint Indicator for Sections (BUG-m7) */}
          <div className={`px-4 py-2 flex items-center justify-between text-[11px] border-b ${
            previewMode === 'desktop'
              ? 'bg-slate-50 border-slate-200/80 text-slate-500'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className={`w-1.5 h-1.5 rounded-full ${previewMode === 'desktop' ? 'bg-slate-400' : 'bg-indigo-600 animate-pulse'}`} />
              {previewMode === 'desktop' ? 'Desktop · Base Styles' : `${previewMode.toUpperCase()} · Responsive Overrides`}
            </span>
            {previewMode !== 'desktop' && section.responsiveStyles?.[previewMode] && (
              <button
                type="button"
                onClick={handleClearSectionBreakpointOverrides}
                className="text-[10.5px] font-semibold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                title="Revert to Desktop base styles"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <Collapsible title="Size">
              <SizePanel styles={activeSectionStyles} onStyle={handleSectionStyle} />
            </Collapsible>
            <Collapsible title="Spacing" defaultOpen={false}>
              <SpacingPanel styles={activeSectionStyles} onStyle={handleSectionStyle} />
            </Collapsible>
            <Collapsible title="Background" defaultOpen={false}>
              <BackgroundPanel styles={activeSectionStyles} onStyle={handleSectionStyle} />
            </Collapsible>
            <Collapsible title="Border & Shadow" defaultOpen={false}>
              <BorderPanel styles={activeSectionStyles} onStyle={handleSectionStyle} />
            </Collapsible>
            <Collapsible title="Layout" defaultOpen={false}>
              <LayoutPanel styles={activeSectionStyles} onStyle={handleSectionStyle} />
            </Collapsible>
          </div>
        </>
      ) : null}
    </aside>
  );
}
