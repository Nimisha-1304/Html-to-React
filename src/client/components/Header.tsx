import React from 'react';
import { Layers, ShieldCheck, Zap } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="w-full bg-[#0B0F19]/80 backdrop-blur-md border-b border-slate-800/80 px-6 py-4 sticky top-0 z-50 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
            Website Migration Engine
            <span className="px-2 py-0.5 text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full font-mono">
              v1.0 Local Core
            </span>
          </h1>
          <p className="text-xs text-slate-400">
            Enterprise Multi-Page Website to Next.js + React + Tailwind Converter
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Zero Cloud API Dependency</span>
        </div>
        <div className="flex items-center space-x-2 text-xs px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">
          <Zap className="w-4 h-4 text-indigo-400" />
          <span>Playwright + AST Parser</span>
        </div>
      </div>
    </header>
  );
};
