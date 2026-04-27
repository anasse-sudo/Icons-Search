import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  Download, 
  Copy, 
  RotateCcw, 
  Check, 
  AlertCircle, 
  Loader2, 
  Sparkles,
  LayoutGrid,
  Type as TypeIcon,
  Palette,
  ArrowRight
} from 'lucide-react';

// Style Type Definitions
type IconStyle = 'bold' | 'thin' | 'regular';
type IconType = 'outline' | 'filled';
type DesignStyle = 'modern' | 'minimal' | 'rounded';

interface IconResult {
  svg: string;
  keyword: string;
  collection: string;
}

// Collection Mapping based on user preferences
const COLLECTIONS_MAP: Record<string, string[]> = {
  bold: ['mdi', 'ic', 'material-symbols'],
  thin: ['tabler', 'ph', 'system-uicons'],
  regular: ['lucide', 'ri', 'carbon'],
  outline: ['heroicons-outline', 'lucide', 'solar', 'line-md'],
  filled: ['heroicons-solid', 'mdi', 'ic', 'jam'],
  modern: ['lucide', 'ri', 'ph'],
  minimal: ['carbon', 'fluent', 'ic'],
  rounded: ['fluent', 'material-symbols', 'ic']
};

export default function App() {
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  
  // Style States
  const [style, setStyle] = useState<IconStyle>('regular');
  const [type, setType] = useState<IconType>('outline');
  const [design, setDesign] = useState<DesignStyle>('modern');

  const [mainResult, setMainResult] = useState<IconResult | null>(null);
  const [alternatives, setAlternatives] = useState<IconResult[]>([]);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<Array<{ input: string, icon: IconResult }>>([]);

  const aiRef = useRef<GoogleGenAI | null>(null);

  useEffect(() => {
    if (process.env.GEMINI_API_KEY) {
      aiRef.current = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
  }, []);

  // Effect to re-run search when styles change (if there's an input)
  useEffect(() => {
    if (mainResult && input) {
      findIcon(undefined, true);
    }
  }, [style, type, design]);

  const findIcon = async (e?: React.FormEvent, isStyleUpdate = false) => {
    if (e) e.preventDefault();
    if (!input.trim() || (status === 'loading' && !isStyleUpdate)) return;

    if (!isStyleUpdate) {
      setStatus('loading');
      setMainResult(null);
      setAlternatives([]);
    }
    
    setError(null);

    try {
      if (!aiRef.current) throw new Error("AI not configured.");

      // Step 1: AI Keyword Extraction (Structured JSON)
      const prompt = `Convert this text into 5 distinct English icon keywords. 
      Input: "${input}"
      Return ONLY a JSON object: {"keywords": ["word1", "word2", "word3", "word4", "word5"]}`;
      
      const aiResponse = await aiRef.current.models.generateContent({
        model: "gemini-3-flash-preview", 
        contents: prompt,
      });

      if (!aiResponse || !aiResponse.text) {
        throw new Error("AI failed to generate a response. Please try a different description.");
      }

      const responseText = aiResponse.text;
      const cleanedJson = responseText.replace(/```json|```/g, '').trim();
      const { keywords } = JSON.parse(cleanedJson) as { keywords: string[] };
      
      const normalizedKeywords = keywords.map(k => k.toLowerCase().replace(/\s+/g, '-'));

      // Step 2: Determine Priority Collections based on selected styles
      const priorityCollections = Array.from(new Set([
        ...COLLECTIONS_MAP[style],
        ...COLLECTIONS_MAP[type],
        ...COLLECTIONS_MAP[design]
      ]));

      // Step 3: Search Logic
      let foundIcons: IconResult[] = [];
      const seen = new Set();

      for (const keyword of normalizedKeywords) {
        if (foundIcons.length >= 4) break;

        for (const collection of priorityCollections) {
          if (foundIcons.length >= 4) break;
          const iconId = `${collection}:${keyword}`;
          if (seen.has(iconId)) continue;
          seen.add(iconId);

          try {
            const res = await fetch(`https://api.iconify.design/${collection}:${keyword}.svg`);
            if (res.ok) {
              const svg = await res.text();
              if (svg.includes('<svg')) {
                foundIcons.push({ svg, keyword, collection });
              }
            }
          } catch (err) {
            // Ignore individual fetch errors
          }
        }
      }

      if (foundIcons.length > 0) {
        setMainResult(foundIcons[0]);
        setAlternatives(foundIcons.slice(1));
        setStatus('success');
        
        if (!isStyleUpdate) {
          setHistory(prev => {
            const entry = { input, icon: foundIcons[0] };
            return [entry, ...prev.filter(h => h.input !== input)].slice(0, 8);
          });
        }
      } else {
        // Fallback
        const fallbackRes = await fetch(`https://api.iconify.design/lucide:help-circle.svg`);
        const fallbackSvg = await fallbackRes.text();
        setMainResult({ svg: fallbackSvg, keyword: 'help-circle', collection: 'lucide' });
        setStatus('success');
        setError("Could not find a perfect match for these specific styles. Try common keywords.");
      }

    } catch (err: any) {
      console.error(err);
      setError("Failed to generate. Please check your keywords or connectivity.");
      setStatus('error');
    }
  };

  const copyToClipboard = (svg: string) => {
    navigator.clipboard.writeText(svg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans selection:bg-indigo-500/30">
      {/* Background Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[60%] h-[60%] bg-indigo-600/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 blur-[150px] rounded-full" />
      </div>

      <main className="relative max-w-5xl mx-auto px-6 py-20 flex flex-col items-center">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/5 bg-white/5 text-[10px] uppercase tracking-[0.2em] font-bold text-indigo-400 mb-6">
            <Sparkles className="w-3 h-3" />
            <span>AI Style Engine V2</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter mb-4 leading-[0.9]">
            ICON <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">CRAFTER</span>
          </h1>
          <p className="text-white/40 text-lg max-w-lg mx-auto">
            Advanced SVG generation with multi-style preferences. Find the perfect icon for your design system.
          </p>
        </motion.div>

        {/* Control Center */}
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Sidebar: Preferences */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-4 flex flex-col gap-6"
          >
            <StyleSelector 
              label="Icon Weight" 
              icon={<TypeIcon className="w-4 h-4" />}
              options={['bold', 'regular', 'thin']} 
              value={style} 
              onChange={(v) => setStyle(v as IconStyle)} 
            />
            <StyleSelector 
              label="Icon Type" 
              icon={<LayoutGrid className="w-4 h-4" />}
              options={['outline', 'filled']} 
              value={type} 
              onChange={(v) => setType(v as IconType)} 
            />
            <StyleSelector 
              label="Design Language" 
              icon={<Palette className="w-4 h-4" />}
              options={['modern', 'minimal', 'rounded']} 
              value={design} 
              onChange={(v) => setDesign(v as DesignStyle)} 
            />
          </motion.div>

          {/* Main Workspace */}
          <div className="lg:col-span-8 flex flex-col gap-8">
            {/* Search Input */}
            <form onSubmit={findIcon} className="relative group">
              <div className="absolute inset-0 bg-indigo-500/10 blur-3xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
              <div className="relative flex items-center gap-2 p-2 rounded-2xl bg-white/5 border border-white/10 focus-within:border-indigo-500/50 transition-all backdrop-blur-xl">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Describe your icon (e.g. secure cloud storage)..."
                  className="flex-1 bg-transparent border-none outline-none py-4 px-4 text-xl placeholder:text-white/20"
                />
                <button 
                  type="submit"
                  disabled={status === 'loading'}
                  className="px-8 py-4 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white font-bold rounded-xl transition-all flex items-center gap-2"
                >
                  {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </form>

            {/* Results Display */}
            <AnimatePresence mode="wait">
              {status === 'success' && mainResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white/5 border border-white/10 p-8 rounded-[2rem] backdrop-blur-md"
                >
                  {/* Main Preview */}
                  <div className="flex flex-col items-center">
                    <div className="w-48 h-48 md:w-56 md:h-56 p-10 bg-white/5 border border-white/5 rounded-3xl flex items-center justify-center relative overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div 
                        className="relative w-full h-full text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.2)] transition-transform duration-500 group-hover:scale-110"
                        dangerouslySetInnerHTML={{ __html: mainResult.svg.replace('<svg', '<svg class="w-full h-full"') }}
                      />
                    </div>
                    <div className="mt-6 text-center">
                       <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">{mainResult.collection}</span>
                       <h3 className="text-2xl font-bold capitalize">{mainResult.keyword.replace(/-/g, ' ')}</h3>
                    </div>
                  </div>

                  {/* Actions & Alternatives */}
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={() => copyToClipboard(mainResult.svg)}
                        className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-white text-black font-bold hover:bg-indigo-50 transition-all active:scale-95"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? "SVG Copied!" : "Copy SVG Code"}
                      </button>
                      <button 
                        onClick={() => {
                          const blob = new Blob([mainResult.svg], { type: 'image/svg+xml' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${mainResult.keyword}.svg`;
                          a.click();
                        }}
                        className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl border border-white/10 bg-white/5 text-white/80 font-bold hover:bg-white/10 transition-all"
                      >
                        <Download className="w-4 h-4" /> Download SVG
                      </button>
                    </div>

                    {alternatives.length > 0 && (
                      <div>
                        <span className="text-[10px] uppercase tracking-widest text-white/30 font-bold block mb-4">Alternative Matches</span>
                        <div className="grid grid-cols-3 gap-3">
                          {alternatives.map((alt, i) => (
                            <button 
                              key={i}
                              onClick={() => {
                                setAlternatives([mainResult, ...alternatives.filter((_, idx) => idx !== i)]);
                                setMainResult(alt);
                              }}
                              className="aspect-square p-4 bg-white/5 border border-white/5 rounded-xl flex items-center justify-center hover:bg-white/10 transition-all group"
                            >
                              <div 
                                className="w-full h-full text-white/40 group-hover:text-white transition-colors"
                                dangerouslySetInnerHTML={{ __html: alt.svg.replace('<svg', '<svg class="w-full h-full"') }}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" /> {error}
              </div>
            )}
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-32 w-full max-w-4xl"
          >
            <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-4">
              <h3 className="text-xs uppercase tracking-[0.3em] font-black text-white/30">History</h3>
              <button onClick={() => setHistory([])} className="text-white/20 hover:text-white transition-colors">
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
              {history.map((item, i) => (
                <button 
                  key={i}
                  onClick={() => { setInput(item.input); setMainResult(item.icon); setStatus('success'); }}
                  className="aspect-square rounded-2xl bg-white/5 border border-white/5 p-4 flex flex-col items-center justify-center gap-2 group hover:bg-indigo-500/10 hover:border-indigo-500/30 transition-all"
                >
                  <div 
                    className="w-8 h-8 text-white/20 group-hover:text-indigo-400 transition-colors"
                    dangerouslySetInnerHTML={{ __html: item.icon.svg }}
                  />
                  <span className="text-[8px] uppercase tracking-tighter text-white/20 truncate w-full text-center">{item.input}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto py-12 px-6 text-center text-white/10 text-[10px] uppercase tracking-[0.3em]">
        &copy; 2026 AI Icon Finder &bull; Enterprise Style Engine
      </footer>
    </div>
  );
}

function StyleSelector({ label, options, value, onChange, icon }: { 
  label: string; 
  options: string[]; 
  value: string; 
  onChange: (v: string) => void;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-white/30 px-1">
        {icon}
        <span className="text-[10px] uppercase font-bold tracking-widest">{label}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => (
          <button 
            key={opt}
            onClick={() => onChange(opt)}
            className={`px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all border ${
              value === opt 
                ? 'bg-indigo-500 text-white border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                : 'bg-white/5 text-white/40 border-white/5 hover:text-white hover:bg-white/10'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
