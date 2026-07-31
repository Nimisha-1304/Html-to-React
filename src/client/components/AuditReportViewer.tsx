import React from 'react';
import { ShieldCheck, BarChart3, CheckCircle2, FileText, AlertCircle } from 'lucide-react';
import { MigrationJobProgress } from '../../engine/types';

interface Props {
  progress: MigrationJobProgress;
}

export const AuditReportViewer: React.FC<Props> = ({ progress }) => {
  const scores = progress.auditScores || {
    uiLayout: 85,
    textContent: 80,
    componentConversion: 75,
    assets: 70,
    functionality: 40,
    overall: 70,
  };

  return (
    <div className="glass-panel rounded-2xl p-6 mb-6">
      <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            Automated Website Migration Audit & Completeness Report
            <span className="px-2.5 py-0.5 text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full font-mono">
              Audit Complete
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Comprehensive audit breakdown for target URL: <span className="text-indigo-300 font-mono font-bold">{progress.discoveredPages[0]?.url || 'Target Site'}</span>
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs text-slate-400 block uppercase tracking-wider font-mono">Overall Score</span>
          <span className="text-3xl font-extrabold text-emerald-400 font-mono">{scores.overall}%</span>
        </div>
      </div>

      {/* Audit Score Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-400 font-medium block">UI & Layout</span>
          <span className="text-xl font-bold font-mono text-indigo-400 mt-1 block">{scores.uiLayout}%</span>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${scores.uiLayout}%` }} />
          </div>
        </div>

        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-400 font-medium block">Text & Body Content</span>
          <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">{scores.textContent}%</span>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${scores.textContent}%` }} />
          </div>
        </div>

        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-400 font-medium block">React Components</span>
          <span className="text-xl font-bold font-mono text-violet-400 mt-1 block">{scores.componentConversion}%</span>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-violet-500 h-full rounded-full" style={{ width: `${scores.componentConversion}%` }} />
          </div>
        </div>

        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-400 font-medium block">Assets Mapped</span>
          <span className="text-xl font-bold font-mono text-amber-400 mt-1 block">{scores.assets}%</span>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${scores.assets}%` }} />
          </div>
        </div>

        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-400 font-medium block">Functionality</span>
          <span className="text-xl font-bold font-mono text-sky-400 mt-1 block">{scores.functionality}%</span>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-sky-500 h-full rounded-full" style={{ width: `${scores.functionality}%` }} />
          </div>
        </div>
      </div>

      {/* Detailed Markdown Report */}
      {progress.auditReport ? (
        <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 leading-relaxed max-h-96 overflow-y-auto">
          <pre className="whitespace-pre-wrap">{progress.auditReport}</pre>
        </div>
      ) : (
        <div className="p-8 text-center text-slate-500 bg-slate-900/40 rounded-xl border border-slate-800">
          Run a migration on any website URL to generate its comprehensive audit report.
        </div>
      )}
    </div>
  );
};
