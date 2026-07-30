import React, { useState } from 'react';
import { Package, Code, Copy, Check, Eye } from 'lucide-react';
import { DetectedComponent } from '../../engine/types';

interface Props {
  components: DetectedComponent[];
}

export const ComponentInspector: React.FC<Props> = ({ components }) => {
  const [selectedComp, setSelectedComp] = useState<DetectedComponent | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            Detected Reusable UI Components
            <span className="px-2 py-0.5 text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full font-mono">
              {components.length} Shared Modules
            </span>
          </h3>
          <p className="text-xs text-slate-400">Heuristic structural cluster detection across all crawled pages</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {components.length === 0 ? (
          <div className="col-span-3 p-8 text-center text-slate-500 bg-slate-900/50 rounded-xl border border-slate-800">
            No components detected yet. Run the migration engine to inspect extracted components.
          </div>
        ) : (
          components.map((comp) => (
            <div
              key={comp.id}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                selectedComp?.id === comp.id
                  ? 'bg-indigo-600/20 border-indigo-500 glow-border'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
              onClick={() => setSelectedComp(comp)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded font-mono uppercase">
                  {comp.category}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {comp.instancesCount} {comp.instancesCount === 1 ? 'instance' : 'instances'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-100 font-mono">{comp.name}.tsx</h4>
              <p className="text-xs text-slate-400 mt-1">
                Found in {comp.foundInPages.length} {comp.foundInPages.length === 1 ? 'page' : 'pages'}
              </p>
            </div>
          ))
        )}
      </div>

      {selectedComp && (
        <div className="mt-4 p-4 bg-slate-950 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <div className="flex items-center space-x-2">
              <Code className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-mono font-bold text-white">
                components/{selectedComp.name}.tsx
              </span>
            </div>
            <button
              onClick={() => handleCopy(selectedComp.jsxCode)}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs flex items-center space-x-1 font-mono"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
              <span>{copied ? 'Copied' : 'Copy JSX'}</span>
            </button>
          </div>
          <pre className="p-3 bg-slate-900 rounded-lg text-xs font-mono text-indigo-300 overflow-x-auto max-h-60">
            <code>{selectedComp.jsxCode}</code>
          </pre>
        </div>
      )}
    </div>
  );
};
