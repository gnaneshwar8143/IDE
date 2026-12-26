import React, { useState } from 'react';
import { Sparkles, Loader2, AlertCircle, ChevronRight, Check } from 'lucide-react';
import { v4 as uuid } from 'uuid';
import { useEditorStore } from '../../../store/editorStore';
import { useAuthStore } from '../../../store/authStore';
import { aiApi } from '../../../api';
import { isDemoSession } from '../../../utils/demoStorage';
import type { Section } from '../../../types';

const PROMPT_EXAMPLES = [
  'Modern dark-mode hero section for a SaaS startup with a bold headline and CTA',
  'Pricing table with 3 tiers (Free, Pro, Enterprise) on a dark background',
  'Testimonials section with 3 customer reviews, star ratings, and author info',
  'Contact form with name, email, and message fields on a clean white background',
  'Feature grid showing 3 benefits of a fitness app with icons and descriptions',
  'Restaurant menu section with a dark background and warm accent colors',
];

function generateDemoSection(prompt: string): Section {
  const p = prompt.toLowerCase();
  const isDark = p.includes('dark') || p.includes('night') || (!p.includes('light') && !p.includes('white'));
  const bg = isDark ? '#0f172a' : '#ffffff';
  const textColor = isDark ? '#f8fafc' : '#0f172a';
  const accent = p.includes('green') ? '#10b981' : p.includes('red') ? '#ef4444' : '#4f46e5';

  if (p.includes('pricing') || p.includes('plan') || p.includes('tier')) {
    const tiers = p.includes('2') ? 2 : p.includes('4') ? 4 : 3;
    const names = ['Starter', 'Pro', 'Enterprise', 'Scale'].slice(0, tiers);
    const prices = ['$0', '$29', '$79', '$149'].slice(0, tiers);
    return {
      id: uuid(),
      name: 'Pricing Section',
      locked: false,
      hidden: false,
      styles: { padding: '80px 40px', backgroundColor: bg, color: textColor, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '40px' },
      elements: [
        { id: uuid(), type: 'heading', name: 'Pricing Heading', locked: false, hidden: false, responsiveStyles: {}, content: 'Simple, Transparent Pricing', level: 2, styles: { fontSize: '38px', fontWeight: '800', color: textColor, textAlign: 'center', margin: '0' } },
        { id: uuid(), type: 'paragraph', name: 'Pricing Subtext', locked: false, hidden: false, responsiveStyles: {}, content: prompt, styles: { fontSize: '16px', color: textColor, opacity: '0.7', textAlign: 'center', maxWidth: '560px', margin: '0' } },
        {
          id: uuid(), type: 'pricing', name: 'Pricing Table', locked: false, hidden: false, responsiveStyles: { mobile: { gridTemplateColumns: '1fr' } },
          styles: { display: 'grid', gridTemplateColumns: `repeat(${tiers}, 1fr)`, gap: '24px', width: '100%', maxWidth: '960px' },
          plans: names.map((name, i) => ({
            name,
            price: prices[i],
            period: '/mo',
            highlighted: i === 1,
            features: ['Unlimited projects', 'Custom domain', 'Analytics dashboard', 'Priority support'].slice(0, 3 + (i % 2)),
            buttonText: i === 0 ? 'Start Free' : `Choose ${name}`,
          })),
        },
      ],
    };
  }

  if (p.includes('testimonial') || p.includes('review')) {
    return {
      id: uuid(),
      name: 'Testimonials Section',
      locked: false,
      hidden: false,
      styles: { padding: '80px 40px', backgroundColor: bg, color: textColor, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '40px' },
      elements: [
        { id: uuid(), type: 'heading', name: 'Testimonials Heading', locked: false, hidden: false, responsiveStyles: {}, content: 'Loved by Modern Teams', level: 2, styles: { fontSize: '36px', fontWeight: '800', color: textColor, textAlign: 'center', margin: '0' } },
        {
          id: uuid(), type: 'container', name: 'Testimonials Grid', locked: false, hidden: false, responsiveStyles: { mobile: { gridTemplateColumns: '1fr' } },
          styles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', width: '100%', maxWidth: '1040px' },
          children: [
            { quote: 'Transformed how our team designs and ships landing pages every week.', author: 'Sarah Johnson', role: 'VP Product, Acme', rating: 5 },
            { quote: 'Clean exports, responsive controls, and instant live publishing.', author: 'Marcus Lee', role: 'Design Lead', rating: 5 },
            { quote: 'Built and shipped our launch site in under 20 minutes.', author: 'Priya Patel', role: 'Founder, FlowHQ', rating: 5 },
          ].map(t => ({
            id: uuid(), type: 'testimonial' as const, name: `Review — ${t.author}`, locked: false, hidden: false, responsiveStyles: {},
            ...t,
            styles: { padding: '28px', backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc', borderRadius: '16px', border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, color: textColor },
          })),
        },
      ],
    };
  }

  if (p.includes('contact') || p.includes('form')) {
    return {
      id: uuid(),
      name: 'Contact Section',
      locked: false,
      hidden: false,
      styles: { padding: '80px 40px', backgroundColor: bg, color: textColor, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '28px' },
      elements: [
        { id: uuid(), type: 'heading', name: 'Contact Heading', locked: false, hidden: false, responsiveStyles: {}, content: 'Get In Touch', level: 2, styles: { fontSize: '36px', fontWeight: '800', color: textColor, textAlign: 'center', margin: '0' } },
        {
          id: uuid(), type: 'form', name: 'Contact Form', locked: false, hidden: false, responsiveStyles: {},
          styles: { width: '100%', maxWidth: '520px', backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc', padding: '32px', borderRadius: '16px', border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, color: textColor },
          fields: [
            { type: 'text', label: 'Full Name', placeholder: 'Alex Chen', required: true },
            { type: 'email', label: 'Email', placeholder: 'alex@company.com', required: true },
            { type: 'textarea', label: 'Message', placeholder: 'How can we help?', required: true },
          ],
          submitText: 'Send Message',
        },
      ],
    };
  }

  return {
    id: uuid(),
    name: p.includes('hero') ? 'Hero Section' : 'Generated Section',
    locked: false,
    hidden: false,
    styles: { padding: '96px 40px', backgroundColor: bg, color: textColor, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', textAlign: 'center' },
    elements: [
      { id: uuid(), type: 'heading', name: 'Section Heading', locked: false, hidden: false, responsiveStyles: {}, content: prompt.length < 56 ? prompt : 'Build Something Remarkable', level: 1, styles: { fontSize: '48px', fontWeight: '800', color: textColor, lineHeight: '1.15', maxWidth: '720px', margin: '0' } },
      { id: uuid(), type: 'paragraph', name: 'Section Subtext', locked: false, hidden: false, responsiveStyles: {}, content: 'Crafted dynamically from your prompt. Click any text, card, or button to customize typography, layout, and colors.', styles: { fontSize: '17px', color: textColor, opacity: '0.75', maxWidth: '560px', lineHeight: '1.6', margin: '0' } },
      { id: uuid(), type: 'button', name: 'CTA Button', locked: false, hidden: false, responsiveStyles: {}, text: 'Get Started Free', href: '#', target: '_self', variant: 'filled', styles: { padding: '14px 32px', backgroundColor: accent, color: '#ffffff', borderRadius: '10px', fontWeight: '600', fontSize: '15px', display: 'inline-block', textDecoration: 'none' } },
    ],
  };
}

export function AiPanel() {
  const { addSection, pushHistory } = useEditorStore();
  const token = useAuthStore(s => s.token);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastGenerated, setLastGenerated] = useState<string | null>(null);

  const generate = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      let section: Section;
      if (isDemoSession(token)) {
        section = generateDemoSection(prompt.trim());
      } else {
        const res = await aiApi.generateSection(prompt.trim());
        if (!res.data.success || !res.data.data?.section) {
          throw new Error(res.data.error ?? 'Failed to generate section');
        }
        section = res.data.data.section;
      }

      pushHistory('AI: generate section');
      addSection(section);
      setLastGenerated(section.name);
      setPrompt('');
    } catch (err: any) {
      setError(err.response?.data?.error ?? err.message ?? 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-3 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shrink-0 shadow-xs">
          <Sparkles size={13} className="text-white" />
        </div>
        <div>
          <p className="text-[12.5px] font-bold text-slate-900 leading-tight">AI Section Builder</p>
          <p className="text-[10.5px] text-slate-500 leading-tight">Describe any section to insert</p>
        </div>
      </div>

      {/* Prompt input */}
      <div className="flex flex-col gap-1.5">
        <label className="panel-label mb-0">Prompt</label>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) generate(); }}
          placeholder="Describe the section you want to create…"
          rows={4}
          className="input-base text-[12px] py-2 resize-none leading-relaxed"
        />
        <p className="text-[10px] text-slate-400">Tip: Press Ctrl+Enter to generate</p>
      </div>

      {/* Generate button */}
      <button
        onClick={generate}
        disabled={!prompt.trim() || loading}
        className="btn-primary w-full justify-center py-2.5 rounded-xl"
      >
        {loading ? (
          <><Loader2 size={14} className="animate-spin" /> Generating…</>
        ) : (
          <><Sparkles size={14} /> Generate Section</>
        )}
      </button>

      {/* Success message */}
      {lastGenerated && !loading && !error && (
        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl">
          <Check size={14} className="text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-emerald-800">Section added</p>
            <p className="text-[10.5px] text-emerald-600 truncate">"{lastGenerated}"</p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-[11.5px] text-red-700">{error}</p>
        </div>
      )}

      <div className="border-t border-slate-100" />

      {/* Example prompts */}
      <div>
        <p className="panel-label mb-2">Example Prompts</p>
        <div className="flex flex-col gap-1">
          {PROMPT_EXAMPLES.map((ex, i) => (
            <button
              key={i}
              onClick={() => setPrompt(ex)}
              className="group flex items-start gap-1.5 px-2.5 py-2 rounded-lg text-left hover:bg-indigo-50/50 transition-colors border border-transparent hover:border-indigo-100 cursor-pointer"
            >
              <ChevronRight size={11} className="text-indigo-500 shrink-0 mt-0.5" />
              <span className="text-[11px] text-slate-600 group-hover:text-slate-900 leading-relaxed">{ex}</span>
            </button>
          ))}
        </div>
      </div>

      {/* API key notice */}
      <div className="px-3 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl">
        <p className="text-[10.5px] text-slate-500 leading-relaxed">
          <span className="text-slate-700 font-semibold">Info:</span> Uses{' '}
          <code className="text-indigo-600 bg-indigo-50 px-1 rounded text-[10px]">OPENAI_API_KEY</code> or{' '}
          <code className="text-indigo-600 bg-indigo-50 px-1 rounded text-[10px]">GOOGLE_API_KEY</code>{' '}
          when configured, with smart rule-based generation in Demo/offline mode.
        </p>
      </div>
    </div>
  );
}
