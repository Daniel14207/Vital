
import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Trophy, Target, AlertTriangle, TrendingUp, Info, RefreshCw, CheckCircle2, Layers, Star, List, Zap } from 'lucide-react';

interface FootballAnalysisResult {
  simpleResults: { match: string; prediction: string }[];
  multiples: { id: number; selections: string[] }[];
  highOdds: { id: number; label: string; odd: string }[];
}

const motionAny = motion as any;

const FootballScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [result, setResult] = useState<FootballAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [historyImage, setHistoryImage] = useState<string | null>(null);
  const [matchesImage, setMatchesImage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeUploadType, setActiveUploadType] = useState<'history' | 'matches' | null>(null);

  const isFormValid = historyImage !== null && matchesImage !== null;

  const handleUploadClick = (type: 'history' | 'matches') => {
    setActiveUploadType(type);
    fileInputRef.current?.click();
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeUploadType) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (activeUploadType === 'history') setHistoryImage(base64);
        else setMatchesImage(base64);
        setStatusMessage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const runFootballAnalysis = async () => {
    if (!isFormValid) {
        setStatusMessage("Veuillez uploader les captures.");
        return;
    }
    setLoading(true);
    setStatusMessage(null);
    try {
      const formData = new FormData();
      const matchesBlob = await (await fetch(matchesImage!)).blob();
      formData.append('image', matchesBlob, 'matches.png');
      formData.append('prompt', "VICK VIRTUEL: Extract matches and provide winners/scores in JSON.");

      const response = await fetch('/api/analyse', { method: 'POST', body: formData });
      const data = await response.json();
      
      if (data.status === "ok" || data.status === "partial") {
          const resArray = data.analyser.resultats;
          if (Array.isArray(resArray) && resArray.length > 0) {
              const firstRes = resArray[0];
              setResult({
                  simpleResults: firstRes.simpleResults || (Array.isArray(resArray) ? resArray : []),
                  multiples: firstRes.multiples || [],
                  highOdds: firstRes.highOdds || []
              });
          } else {
              setStatusMessage(data.analyser?.message || "Données non lisibles.");
          }
      } else {
          setStatusMessage("Erreur analyse serveur.");
      }
    } catch (err: any) {
      setStatusMessage("Échec réseau ou timeout.");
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
            <h2 className="text-xl font-orbitron font-black text-white tracking-widest text-glow">VIRTUEL FOOT</h2>
            <span className="text-[10px] font-bold text-green-500 tracking-[0.3em] uppercase">V4 Prediction Mode</span>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-6 space-y-6 pb-24">
        {!result ? (
            <div className="glass p-6 rounded-[32px] border-l-4 border-l-green-600 space-y-6 bg-black/60 shadow-2xl">
              <div className="grid grid-cols-2 gap-4">
                  <motionAny.button whileTap={{ scale: 0.95 }} onClick={() => handleUploadClick('history')} className={`p-5 rounded-3xl border flex flex-col items-center space-y-3 transition-all ${historyImage ? 'bg-green-900/40 border-green-500/50' : 'bg-white/5 border-white/10'}`}>
                    <TrendingUp size={20} className={historyImage ? 'text-green-500' : 'text-white/20'} />
                    <span className="text-[9px] font-bold tracking-widest uppercase text-center text-white/30">{historyImage ? 'OK' : 'HISTO'}</span>
                  </motionAny.button>
                  <motionAny.button whileTap={{ scale: 0.95 }} onClick={() => handleUploadClick('matches')} className={`p-5 rounded-3xl border flex flex-col items-center space-y-3 transition-all ${matchesImage ? 'bg-green-900/40 border-green-500/50' : 'bg-white/5 border-white/10'}`}>
                    <Target size={20} className={matchesImage ? 'text-green-500' : 'text-white/20'} />
                    <span className="text-[9px] font-bold tracking-widest uppercase text-center text-white/30">{matchesImage ? 'OK' : 'MATCHES'}</span>
                  </motionAny.button>
              </div>
              <input type="file" ref={fileInputRef} onChange={onFileChange} className="hidden" accept="image/*" />
              <div className="space-y-4">
                {statusMessage && (
                    <div className="px-4 py-3 bg-red-900/60 border border-red-500/50 rounded-2xl text-center">
                        <span className="text-white text-[10px] font-black tracking-[0.2em] uppercase">{statusMessage}</span>
                    </div>
                )}
                <motionAny.button onClick={runFootballAnalysis} disabled={loading} className={`w-full py-6 rounded-2xl font-orbitron font-bold text-sm tracking-[0.4em] text-white shadow-2xl transition-all ${loading ? 'opacity-50' : 'btn-premium'}`}>
                  {loading ? <RefreshCw className="animate-spin mx-auto" /> : 'LANCER ANALYSE V4'}
                </motionAny.button>
              </div>
            </div>
        ) : (
          <motionAny.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pb-12">
            <div className="flex justify-between items-center px-2">
                <h3 className="text-[10px] font-black text-white/40 tracking-[0.3em] uppercase">RÉSULTATS</h3>
                <button onClick={() => setResult(null)} className="flex items-center space-x-2 text-[10px] font-bold text-green-500 uppercase"><RefreshCw size={12} /> <span>Reset</span></button>
            </div>
            <div className="grid gap-3">
                {result.simpleResults?.map((item, idx) => (
                    <div key={idx} className="glass p-4 rounded-2xl border border-white/5 flex justify-between items-center bg-black/40">
                        <span className="text-xs font-bold text-white uppercase">{item.match || "MATCH"}</span>
                        <span className="font-orbitron font-black text-green-400 text-sm tracking-widest">{item.prediction || "ANALYSÉ"}</span>
                    </div>
                ))}
            </div>
          </motionAny.div>
        )}
      </div>
    </div>
  );
};

export default FootballScreen;
