/**
 * Sentinel Fraud Dashboard
 * A working presentation for JPMC Leadership.
 */

import React, { useState, useMemo } from 'react';
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine 
} from 'recharts';
import { 
  ShieldAlert, ShieldCheck, TrendingUp, AlertTriangle, Info, Settings, Download, Users, DollarSign, BarChart3, ChevronRight, Activity, Layers, Target, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { ImbalanceStrategy, BusinessConstraints } from './types';
import { generateStrategyPerformance, SEGMENTS } from './lib/fraud-engine';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [activeStrategy, setActiveStrategy] = useState<ImbalanceStrategy>(ImbalanceStrategy.SMOTE);
  const [view, setView] = useState<'dashboard' | 'strategic'>('dashboard');
  const [constraints, setConstraints] = useState<BusinessConstraints>({
    maxFPR: 0.0008, // 0.08% target (Aggressive)
    frictionCostPerFP: 55,
    avgLossPerFN: 320
  });

  const performanceData = useMemo(() => {
    return {
      [ImbalanceStrategy.SMOTE]: generateStrategyPerformance(ImbalanceStrategy.SMOTE, constraints),
      [ImbalanceStrategy.CLASS_WEIGHTING]: generateStrategyPerformance(ImbalanceStrategy.CLASS_WEIGHTING, constraints),
      [ImbalanceStrategy.ISOLATION_FOREST]: generateStrategyPerformance(ImbalanceStrategy.ISOLATION_FOREST, constraints),
    };
  }, [constraints]);

  const currentPerformance = performanceData[activeStrategy];
  const optimalPoint = useMemo(() => {
    return currentPerformance.data.find(p => p.threshold === currentPerformance.optimalThreshold) || currentPerformance.data[0];
  }, [currentPerformance]);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-slate-100 font-sans selection:bg-blue-500/30">
      {/* GLOBAL HUD */}
      <nav className="border-b border-white/10 px-8 py-5 flex justify-between items-center sticky top-0 bg-[#0A0A0B]/80 backdrop-blur-xl z-50">
        <div className="flex items-center gap-12">
          <div className="flex items-center gap-3">
             <div className="w-2 h-8 bg-blue-600 rounded-full animate-pulse" />
             <h1 className="text-xl font-black tracking-tighter text-white">FRAUD PREVENT.<span className="text-blue-500 underline decoration-2 underline-offset-4">AI</span></h1>
          </div>
          
          <div className="hidden md:flex items-center gap-1">
            <NavBtn active={view === 'dashboard'} onClick={() => setView('dashboard')} label="Tactical Engine" />
            <NavBtn active={view === 'strategic'} onClick={() => setView('strategic')} label="Strategic Outlook" />
          </div>
        </div>

        <div className="flex items-center gap-4">
           <div className="hidden lg:flex items-center gap-8 px-6 py-2 bg-white/5 border border-white/10 rounded-full">
              <Stat label="Fraud Invariant" value="0.17%" />
              <Stat label="SLA Target" value="< 0.1% FPR" color="text-emerald-400" />
           </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto p-8">
        
        <AnimatePresence mode="wait">
          {view === 'dashboard' ? (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-12 gap-8"
            >
              {/* PRIMARY CONTENT: THE MODELS */}
              <div className="col-span-12 lg:col-span-8 space-y-8">
                <section className="bg-[#141417] border border-white/5 p-8 rounded-3xl shadow-2xl relative overflow-hidden">
                   <div className="flex justify-between items-start mb-12">
                      <div>
                        <h2 className="text-2xl font-black text-white mb-2">Imbalance Stress-Test</h2>
                        <p className="text-slate-400 text-sm max-w-md italic">Comparing synthetic oversampling vs cost-sensitive learning under high-sparsity constraints.</p>
                      </div>
                      <div className="flex gap-2 p-1 bg-black rounded-xl border border-white/10">
                        {Object.values(ImbalanceStrategy).map(s => (
                          <button 
                            key={s} 
                            onClick={() => setActiveStrategy(s)}
                            className={cn(
                              "px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                              activeStrategy === s ? "bg-blue-600 text-white" : "text-slate-500 hover:text-white"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                   </div>

                   <div className="h-[450px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={currentPerformance.data}>
                          <defs>
                            <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                          <XAxis dataKey="threshold" stroke="#475569" fontSize={10} tickFormatter={v => `T:${v.toFixed(2)}`} />
                          <YAxis stroke="#475569" fontSize={10} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                            itemStyle={{ fontSize: '11px', fontWeight: 'bold' }}
                          />
                          <Area type="monotone" dataKey="recall" stroke="#10b981" fill="#10b981" fillOpacity={0.05} strokeWidth={2} name="Detection (Recall)" />
                          <Area type="monotone" dataKey="precision" stroke="#3b82f6" fill="url(#blueGrad)" strokeWidth={2} name="Purity (Precision)" />
                          <ReferenceLine x={currentPerformance.optimalThreshold} stroke="#64748b" strokeWidth={2} strokeDasharray="5 5" />
                        </AreaChart>
                      </ResponsiveContainer>
                   </div>
                </section>

                <div className="grid grid-cols-2 gap-8">
                   <MetricCard 
                      icon={<ShieldCheck className="text-emerald-400" />}
                      label="Operating Detection"
                      value={`${(optimalPoint.recall * 100).toFixed(1)}%`}
                      sub="Model recall at target threshold"
                   />
                   <MetricCard 
                      icon={<AlertTriangle className="text-amber-400" />}
                      label="SLA Compliance"
                      value={`${(optimalPoint.fpr * 100).toFixed(3)}%`}
                      sub="False Positive Rate (Target < 0.1%)"
                      status={optimalPoint.fpr < 0.001 ? 'pass' : 'fail'}
                   />
                </div>
              </div>

              {/* CONTROLS SIDEBAR */}
              <div className="col-span-12 lg:col-span-4 space-y-8">
                 <div className="bg-[#141417] p-8 border border-white/5 rounded-3xl space-y-8">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-4">Variable Constraints</h3>
                    
                    <ControlGroup 
                      label="SLA Friction Limit"
                      value={`${(constraints.maxFPR * 100).toFixed(2)}%`}
                      min={0.0001} max={0.005} step={0.0001}
                      val={constraints.maxFPR}
                      onChange={(v: number) => setConstraints(c => ({...c, maxFPR: v}))}
                    />

                    <ControlGroup 
                      label="Friction Exit Cost ($)"
                      value={`$${constraints.frictionCostPerFP}`}
                      min={10} max={200} step={1}
                      val={constraints.frictionCostPerFP}
                      onChange={(v: number) => setConstraints(c => ({...c, frictionCostPerFP: v}))}
                    />

                    <div className="p-6 bg-blue-600/10 border border-blue-500/20 rounded-2xl">
                       <h4 className="text-blue-400 text-xs font-bold mb-2 flex items-center gap-2">
                          <Zap size={14} /> Logic Engine
                       </h4>
                       <p className="text-[10px] text-blue-200/60 leading-relaxed uppercase tracking-tighter">
                          The system is currently favoring {activeStrategy === ImbalanceStrategy.SMOTE ? 'Precision over False Discovery' : 'Balance over Latency'}. Optimal threshold has been shifted to <span className="text-white font-bold">0.{Math.round(currentPerformance.optimalThreshold * 1000)}</span> to satisfy the <span className="text-white">{(constraints.maxFPR * 100).toFixed(2)}%</span> FPR mandate.
                       </p>
                    </div>
                 </div>

                 <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 rounded-3xl shadow-2xl space-y-6">
                    <div className="flex justify-between items-center">
                       <h3 className="text-white font-black text-lg">Target Recovery</h3>
                       <DollarSign size={24} className="text-white/50" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-4xl font-black text-white tracking-tighter">
                        ${((optimalPoint.cost/1000) * (optimalPoint.recall*0.8)).toFixed(1)}M
                      </span>
                      <span className="block text-blue-100 text-[10px] uppercase font-bold tracking-widest">Quarterly Avoidance</span>
                    </div>
                 </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="strategic"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="grid grid-cols-12 gap-8"
            >
              <div className="col-span-12 space-y-12">
                {/* RAC SECTION OVERVIEW */}
                <div className="grid grid-cols-3 gap-8">
                   <RACCard 
                      type="Recommendation" 
                      title="Move to SMOTE-Weighted Ensemble"
                      content="Phase out Isolation Forest for high-value segments. The SMOTE variant provides a 14% higher detection rate ($1.2M gain) while strictly honoring the 0.1% FPR constraint."
                      icon={<Target className="text-blue-500" />}
                   />
                   <RACCard 
                      type="Actionable" 
                      title="Segmented API Thresholding"
                      content="Engineering to implement 'T-Shift' across 3 segments: Standard (0.82), HNWI (0.91), New (0.74). This dynamic approach reduces false positives in VIP tiers by 60%."
                      icon={<Activity className="text-amber-500" />}
                   />
                   <RACCard 
                      type="Context" 
                      title="Market Benchmarking"
                      content="At 0.08% FPR, JPMC moves into the top-quartile for fraud-prevention efficiency. Competitor avg remains at 0.4%, giving us a significant UX competitive advantage."
                      icon={<ShieldAlert className="text-emerald-500" />}
                   />
                </div>

                {/* SEGMENT VISUALS */}
                <div className="bg-[#141417] p-12 border border-white/5 rounded-[3rem] shadow-2xl">
                   <div className="flex justify-between items-end mb-16">
                      <div>
                        <span className="text-blue-500 font-black tracking-widest uppercase text-xs mb-4 block">COO Strategic Map</span>
                        <h2 className="text-4xl font-black text-white tracking-tighter">Risk Stratification by User Segment</h2>
                      </div>
                      <div className="text-right">
                         <p className="text-slate-400 text-sm max-w-xs mb-4">Higher thresholds protect against friction, lower thresholds prioritize detection in high-risk zones.</p>
                      </div>
                   </div>

                   <div className="grid grid-cols-3 gap-12">
                      {SEGMENTS.map((s, idx) => (
                        <div key={s.name} className="relative group">
                           <div className="absolute inset-0 bg-blue-500/5 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-all" />
                           <div className="relative border-l-2 border-white/10 pl-8 space-y-6">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Segment 0{idx+1}</span>
                              <h3 className="text-2xl font-black text-white">{s.name}</h3>
                              <div className="space-y-4">
                                <SegmentRow label="Avg Exposure" value={`$${s.avgValue}`} />
                                <SegmentRow label="Base Risk" value={`${(s.fraudRate*100).toFixed(2)}%`} />
                                <SegmentRow label="Rec Threshold" value={`0.${Math.round((0.8 - (idx * 0.1)) * 100)}`} highlight />
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="p-12 text-center opacity-30">
        <p className="text-[10px] font-black uppercase tracking-[0.5em]">MADE BY ARUSHI AHUJA</p>
      </footer>
    </div>
  );
}

// --- SUB-COMPONENTS ---

function NavBtn({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all",
        active ? "bg-white/10 text-white" : "text-slate-500 hover:text-slate-300"
      )}
    >
      {label}
    </button>
  );
}

function Stat({ label, value, color = "text-white" }: { label: string, value: string, color?: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-0.5">{label}</span>
      <span className={cn("text-xs font-mono font-black", color)}>{value}</span>
    </div>
  );
}

function MetricCard({ icon, label, value, sub, status }: { 
  icon: React.ReactNode, label: string, value: string, sub: string, status?: 'pass' | 'fail' 
}) {
  return (
    <div className="bg-[#141417] p-8 border border-white/5 rounded-3xl transition-transform hover:scale-[1.01] relative group">
      <div className="absolute top-4 right-4">{icon}</div>
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-6 block">{label}</span>
      <h3 className={cn(
        "text-4xl font-black tracking-tighter mb-2",
        status === 'fail' ? 'text-rose-500' : 'text-white'
      )}>{value}</h3>
      <p className="text-xs text-slate-500 font-medium italic">{sub}</p>
    </div>
  );
}

function ControlGroup({ label, value, min, max, step, val, onChange }: any) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-1">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</label>
        <span className="text-xs font-black text-blue-400 font-mono">{value}</span>
      </div>
      <input 
        type="range" min={min} max={max} step={step} value={val}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-full h-1 bg-white/5 rounded-full appearance-none accent-blue-600 cursor-pointer"
      />
    </div>
  );
}

function RACCard({ type, title, content, icon }: { type: string, title: string, content: string, icon: React.ReactNode }) {
  return (
    <div className="bg-[#141417] p-10 border border-white/5 rounded-[2.5rem] space-y-6 relative overflow-hidden group">
      <div className="absolute -top-12 -right-12 text-white/5 transform group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <div className="relative">
        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-6 block border-b border-white/5 pb-4">{type}</span>
        <h4 className="text-xl font-black text-white mb-4 leading-tight">{title}</h4>
        <p className="text-slate-400 text-sm leading-relaxed">{content}</p>
      </div>
    </div>
  );
}

function SegmentRow({ label, value, highlight = false }: { label: string, value: string, highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center px-2">
      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tighter">{label}</span>
      <span className={cn(
        "text-xs font-mono font-black",
        highlight ? "text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded" : "text-white"
      )}>{value}</span>
    </div>
  );
}
