import React, { useState } from 'react';
import { Search, Link2, CheckCircle, Clock, AlertTriangle, ExternalLink } from 'lucide-react';
import { DiscoveredPage } from '../../engine/types';

interface Props {
  pages: DiscoveredPage[];
}

export const PageQueueTable: React.FC<Props> = ({ pages }) => {
  const [filter, setFilter] = useState('');

  const filteredPages = pages.filter(
    (p) => p.url.toLowerCase().includes(filter.toLowerCase()) || p.title.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            Discovered Pages Queue
            <span className="px-2 py-0.5 text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full font-mono">
              {pages.length} Pages
            </span>
          </h3>
          <p className="text-xs text-slate-400">Pages queued for Playwright DOM rendering and React conversion</p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter queue by URL..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>
      </div>

      <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono text-[10px] sticky top-0 border-b border-slate-800">
            <tr>
              <th className="px-4 py-2.5">Page Title / URL</th>
              <th className="px-4 py-2.5">Discovery Source</th>
              <th className="px-4 py-2.5 text-center">Depth</th>
              <th className="px-4 py-2.5 text-center">Status</th>
              <th className="px-4 py-2.5">Detected UI Sections</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {filteredPages.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No discovered pages in queue yet. Start a migration to discover pages.
                </td>
              </tr>
            ) : (
              filteredPages.map((page) => (
                <tr key={page.url} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-200 truncate max-w-xs">{page.title}</div>
                    <a
                      href={page.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-indigo-400 hover:underline flex items-center gap-1 truncate max-w-sm"
                    >
                      {page.path}
                      <ExternalLink className="w-3 h-3 text-slate-500 inline" />
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] border border-slate-700 capitalize">
                      {page.discoveredVia.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-slate-400 font-bold">
                    L{page.depth}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${
                        page.status === 'completed' || page.status === 'analyzing'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : page.status === 'crawling' || page.status === 'rendering'
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse'
                          : page.status === 'failed'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {page.status === 'completed' && <CheckCircle className="w-3 h-3 text-emerald-400" />}
                      {page.status === 'failed' && <AlertTriangle className="w-3 h-3 text-rose-400" />}
                      {page.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {page.componentsDetected.length > 0 ? (
                        page.componentsDetected.map((c) => (
                          <span
                            key={c}
                            className="px-1.5 py-0.5 text-[9px] bg-violet-500/10 text-violet-300 border border-violet-500/20 rounded"
                          >
                            {c}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-600 text-[10px]">Scanning...</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
