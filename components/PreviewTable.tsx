import React, { useMemo, useState } from 'react';
import { ParsedData, ParsedRule } from '../types';
import { Search, Filter, ArrowUpDown } from 'lucide-react';

interface PreviewTableProps {
  data: ParsedData;
}

const PreviewTable: React.FC<PreviewTableProps> = ({ data }) => {
  const [search, setSearch] = useState('');
  
  const filteredRules = useMemo(() => {
    if (!search) return data.rules;
    const lowerSearch = search.toLowerCase();
    return data.rules.filter(rule => 
      rule.name.toLowerCase().includes(lowerSearch) ||
      rule.sourceAddress.some(s => s.toLowerCase().includes(lowerSearch)) ||
      rule.destinationAddress.some(s => s.toLowerCase().includes(lowerSearch)) ||
      rule.service.some(s => s.toLowerCase().includes(lowerSearch))
    );
  }, [data.rules, search]);

  const CellList = ({ items }: { items: string[] }) => (
    <div className="flex flex-wrap gap-1">
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          {item}
        </span>
      ))}
    </div>
  );

  return (
    <div className="w-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[600px]">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div className="flex items-center gap-2 text-slate-600">
           <span className="text-sm">共找到</span>
           <span className="font-semibold text-slate-800">{filteredRules.length}</span> 
           <span className="text-sm">条策略</span>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="搜索策略名、IP、服务..." 
            className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 sticky top-0 z-10 text-xs uppercase text-slate-500 font-semibold tracking-wider">
            <tr>
              <th className="px-4 py-3 border-b border-slate-200">策略名称 (Name)</th>
              <th className="px-4 py-3 border-b border-slate-200 w-24">动作 (Action)</th>
              <th className="px-4 py-3 border-b border-slate-200">源区域 (Src Zone)</th>
              <th className="px-4 py-3 border-b border-slate-200">目的区域 (Dst Zone)</th>
              <th className="px-4 py-3 border-b border-slate-200 w-64">源地址 (Src IP)</th>
              <th className="px-4 py-3 border-b border-slate-200 w-64">目的地址 (Dst IP)</th>
              <th className="px-4 py-3 border-b border-slate-200 w-40">服务 (Service)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredRules.length === 0 ? (
                <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                        没有找到匹配的策略。
                    </td>
                </tr>
            ) : (
                filteredRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-900">{rule.name}</td>
                    <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold capitalize
                        ${rule.action === 'permit' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {rule.action}
                    </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{rule.sourceZone.join(', ')}</td>
                    <td className="px-4 py-3 text-slate-600">{rule.destinationZone.join(', ')}</td>
                    <td className="px-4 py-3"><CellList items={rule.sourceAddress} /></td>
                    <td className="px-4 py-3"><CellList items={rule.destinationAddress} /></td>
                    <td className="px-4 py-3"><CellList items={rule.service} /></td>
                </tr>
                ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PreviewTable;