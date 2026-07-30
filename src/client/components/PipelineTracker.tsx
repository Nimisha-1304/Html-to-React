import React from 'react';
import { Search, Monitor, Sparkles, Cpu, Palette, FolderOutput, CheckCircle2 } from 'lucide-react';
import { MigrationJobProgress } from '../../engine/types';

interface Props {
  currentStage: MigrationJobProgress['currentStage'];
  status: MigrationJobProgress['status'];
}

export const PipelineTracker: React.FC<Props> = ({ currentStage, status }) => {
  const stages = [
    { id: 'discovery', label: '1. Discovery', icon: Search, desc: 'Sitemap & Links' },
    { id: 'rendering', label: '2. Renderer', icon: Monitor, desc: 'DOM & Assets' },
    { id: 'normalizing', label: '3. Normalizer', icon: Sparkles, desc: 'Clean DOM AST' },
    { id: 'detecting_components', label: '4. Components', icon: Cpu, desc: 'Heuristic Extract' },
    { id: 'converting_tailwind', label: '5. Tailwind', icon: Palette, desc: 'CSS Utility Map' },
    { id: 'generating_project', label: '6. Next.js Gen', icon: FolderOutput, desc: 'App Router TSX' },
    { id: 'finished', label: '7. Export ZIP', icon: CheckCircle2, desc: 'Project Ready' },
  ];

  const getStageIndex = (stageId: string) => {
    return stages.findIndex((s) => s.id === stageId);
  };

  const currentIndex = getStageIndex(currentStage);

  return (
    <div className="glass-panel rounded-2xl p-5 my-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Migration Pipeline Status
        </h3>
        <span
          className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium border ${
            status === 'completed'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              : status === 'running'
              ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}
        >
          STATUS: {status.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isCurrent = currentStage === stage.id && status === 'running';
          const isDone = currentIndex > idx || status === 'completed';

          return (
            <div
              key={stage.id}
              className={`p-3 rounded-xl border transition-all flex flex-col items-center text-center space-y-1.5 ${
                isCurrent
                  ? 'bg-indigo-600/20 border-indigo-500/50 glow-border text-white'
                  : isDone
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-slate-900/60 border-slate-800/80 text-slate-500'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isCurrent
                    ? 'bg-indigo-600 text-white animate-bounce'
                    : isDone
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold">{stage.label}</p>
                <p className="text-[10px] text-slate-400 font-mono">{stage.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
