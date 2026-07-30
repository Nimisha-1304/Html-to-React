import React from 'react';
import { Download, FolderCheck, Terminal, CheckCircle2, Play } from 'lucide-react';
import { MigrationJobProgress } from '../../engine/types';

interface Props {
  progress: MigrationJobProgress;
}

export const ExportCard: React.FC<Props> = ({ progress }) => {
  if (progress.status !== 'completed' || !progress.jobId) return null;

  const handleDownload = () => {
    const downloadUrl = `http://localhost:5000/api/migration/download/${progress.jobId}`;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `${progress.jobId}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="glass-panel rounded-2xl p-6 mb-6 glow-emerald border-emerald-500/30">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Migration Complete! Next.js Project Ready
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Your modern Next.js + React + TypeScript + Tailwind CSS project was successfully created.
            </p>
            {progress.outputDir && (
              <p className="text-xs font-mono text-emerald-400 mt-2 flex items-center gap-1.5">
                <FolderCheck className="w-3.5 h-3.5" />
                <span>Path: {progress.outputDir}</span>
              </p>
            )}
          </div>
        </div>

        <button
          onClick={handleDownload}
          className="px-6 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 flex items-center space-x-2 text-sm transition-all active:scale-95 shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Download Next.js Project (.ZIP)</span>
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400">
        <div className="flex items-center space-x-2 font-mono">
          <Terminal className="w-4 h-4 text-indigo-400" />
          <span>Run locally:</span>
          <code className="bg-slate-900 px-3 py-1 rounded text-indigo-300 font-bold border border-slate-800">
            npm install && npm run dev
          </code>
        </div>
        <span className="text-slate-500 mt-2 md:mt-0 font-mono">Zero external cloud APIs required</span>
      </div>
    </div>
  );
};
