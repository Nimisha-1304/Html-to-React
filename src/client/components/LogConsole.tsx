import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Trash2, Filter } from 'lucide-react';
import { MigrationLogMessage } from '../../engine/types';

interface Props {
  logs: MigrationLogMessage[];
}

export const LogConsole: React.FC<Props> = ({ logs }) => {
  const [filterStage, setFilterStage] = useState<string>('all');
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const filteredLogs = logs.filter((log) => {
    if (filterStage === 'all') return true;
    return log.stage === filterStage;
  });

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <Terminal className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-bold text-white">Live Migration Engine Console</h3>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-slate-300 font-mono"
          >
            <option value="all">All Stages</option>
            <option value="discovery">Discovery</option>
            <option value="renderer">Renderer</option>
            <option value="normalizer">Normalizer</option>
            <option value="component_detection">Components</option>
            <option value="tailwind">Tailwind</option>
            <option value="project_gen">Project Gen</option>
            <option value="export">Export</option>
          </select>
        </div>
      </div>

      <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-xs max-h-64 overflow-y-auto space-y-1.5 shadow-inner">
        {filteredLogs.length === 0 ? (
          <div className="text-slate-600 italic">No logs recorded yet.</div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} className="flex items-start space-x-2 leading-relaxed">
              <span className="text-slate-500 text-[11px] shrink-0">[{log.timestamp}]</span>
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] uppercase font-bold shrink-0 ${
                  log.level === 'success'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : log.level === 'warn'
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : log.level === 'error'
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                }`}
              >
                {log.level}
              </span>
              <span className="text-slate-400 font-bold shrink-0">[{log.stage}]</span>
              <span className="text-slate-200 break-all">{log.message}</span>
            </div>
          ))
        )}
        <div ref={logEndRef} />
      </div>
    </div>
  );
};
