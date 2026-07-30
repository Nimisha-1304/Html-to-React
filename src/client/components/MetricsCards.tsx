import React from 'react';
import { Layers, FileCode, Package, Image } from 'lucide-react';
import { MigrationJobProgress } from '../../engine/types';

interface Props {
  progress: MigrationJobProgress;
}

export const MetricsCards: React.FC<Props> = ({ progress }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div className="glass-card rounded-2xl p-4 flex items-center justify-between border border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-400">Pages Discovered</p>
          <h4 className="text-2xl font-bold font-mono text-white mt-1">
            {progress.totalPagesDiscovered}
          </h4>
        </div>
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
          <Layers className="w-5 h-5" />
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 flex items-center justify-between border border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-400">Reusable Components</p>
          <h4 className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            {progress.totalComponentsFound}
          </h4>
        </div>
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
          <Package className="w-5 h-5" />
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 flex items-center justify-between border border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-400">Assets Downloaded</p>
          <h4 className="text-2xl font-bold font-mono text-amber-400 mt-1">
            {progress.totalAssetsDownloaded}
          </h4>
        </div>
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
          <Image className="w-5 h-5" />
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 flex items-center justify-between border border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-400">Converted Routes</p>
          <h4 className="text-2xl font-bold font-mono text-violet-400 mt-1">
            {progress.convertedPages.length}
          </h4>
        </div>
        <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center border border-violet-500/20">
          <FileCode className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
