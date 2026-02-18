
import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Upload, ScanEye, Search, CheckCircle2, AlertTriangle, Layers, Zap, RefreshCw } from 'lucide-react';

const motionAny = motion as any;

const ScannerScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [gameMode, setGameMode] = useState<'simple' | 'multiple'>('simple');
  const [shake, setShake] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setImage(reader.result as string); setResult(null); };
      reader.readAsDataURL(file);
    }
  };

  const handleScan = async () => {
    if (!image) { setShake(true); setTimeout(() => setShake(false), 500); return; }
    setLoading(true);
    setResult(null);

    try {
      const fetchResponse = await fetch(image);
      const blob = await fetchResponse.blob();
      const formData = new FormData();
      formData.append('image', blob, 'scan.jpg');
      formData.append('prompt', "SCANNER V4: Pattern detection and risk assessment. Return JSON.");

      const response = await fetch('/api/analyse', { method: 'POST', body: formData });
      const data = await response.json();
      
      if (data.status === "ok" || data.status === "partial") {
          const res = data.analyser.resultats;
          if (Array.isArray(res)) {
            setResult(res.map(r => typeof r === 'object' ? (r.text || r.prediction || JSON.stringify(r)) : r).join('\n\n'));
          } else {
            setResult(data.analyser?.message || "Signal extrait.");
          }
      } else {
          setResult("Signal non détecté.");
      }
    } catch (error: any) {
      setResult("Délai expiré. Veuillez ré-uploader l'image.");
    } finally {
      // FORCE STOP LOADER
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full h-screen bg-transparent overflow-hidden flex flex-col font-rajdhani">
      <header className="relative z-10 flex items-center justify-between px-6 pt-8 pb-4">
        <div className="flex items-center space-x-4">
          <motionAny.button whileTap={{ scale: 0.9 }} onClick={onBack} className="p-3 glass rounded-2xl text-white shadow-lg border border-white/20">
            <ArrowLeft size={20} />
          </motionAny.button>
          <div className="flex flex-col">
            <h2 className="text-xl font-orbitron font-black text-white tracking-widest text-glow uppercase">Visual Scanner</h2>
            <span className="text-[10px] font-bold text-purple-400 tracking-[0.3em] uppercase">Gemini Neural Cloud</span>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-6 space-y-6 pb-24">
         <div className="glass p-6 rounded-[32px] bg-black/60 border border-white/10 space-y-6">
            <motionAny.div onClick={() => fileInputRef.current?.click()} whileTap={{ scale: 0.98 }} className={`w-full aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative ${image ? 'border-purple-500/50 bg-black/40' : 'border-white/10 bg-white/5'}`}>
                {image ? <img src={image} alt="Upload" className="w-full h-full object-contain" /> : <><Upload className="text-purple-400 mb-2" size={32} /><span className="text-[10px] font-black tracking-[0.3em] uppercase text-white/40">Upload Capture</span></>}
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
            </motionAny.div>
            <motionAny.button disabled={loading} whileTap={{ scale: 0.98 }} onClick={handleScan} className={`w-full py-5 rounded-2xl font-orbitron font-bold tracking-[0.3em] flex items-center justify-center space-x-3 transition-all ${loading ? 'bg-white/5 text-white/20' : 'bg-purple-600 text-white shadow-[0_0_20px_#9333EA] border border-purple-400'}`}>
                {loading ? <RefreshCw className="animate-spin" /> : <Search />}
                <span>{loading ? 'CALCUL...' : 'LANCER ANALYSE'}</span>
            </motionAny.button>
         </div>
         <AnimatePresence>
            {result && (
                <motionAny.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass p-6 rounded-[32px] border-l-4 border-l-purple-500 bg-black/80 shadow-[0_0_30px_rgba(147,51,234,0.2)]">
                    <div className="flex items-center space-x-2 mb-4"><CheckCircle2 size={16} className="text-purple-500" /><h3 className="text-xs font-orbitron font-black text-white tracking-[0.3em] uppercase">Rapport de Signal</h3></div>
                    <p className="text-sm text-white/90 leading-relaxed whitespace-pre-wrap font-orbitron">{result}</p>
                </motionAny.div>
            )}
         </AnimatePresence>
      </div>
    </div>
  );
};

export default ScannerScreen;
