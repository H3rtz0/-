import React, { useState, useCallback } from 'react';
import { Shield, FileText, Download, RotateCcw, AlertTriangle } from 'lucide-react';
import FileUploader from './components/FileUploader';
import PreviewTable from './components/PreviewTable';
import { parseFirewallConfig } from './services/parser';
import { generateExcel } from './services/excelService';
import { ParsedData } from './types';

function App() {
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileLoaded = useCallback((content: string, name: string) => {
    setIsProcessing(true);
    // Use setTimeout to allow UI to update before heavy parsing if file is huge
    setTimeout(() => {
      try {
        const result = parseFirewallConfig(content);
        setParsedData(result);
        setFileName(name);
      } catch (error) {
        console.error("Parsing error", error);
        alert("文件解析过程中发生错误。");
      } finally {
        setIsProcessing(false);
      }
    }, 100);
  }, []);

  const handleExport = () => {
    if (parsedData) {
      const exportName = fileName.replace(/\.[^/.]+$/, "") + "_parsed.xlsx";
      generateExcel(parsedData, exportName);
    }
  };

  const handleReset = () => {
    setParsedData(null);
    setFileName('');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2.5 rounded-lg shadow-lg shadow-blue-200">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">防火墙策略提取工具</h1>
              <p className="text-slate-500 text-sm">离线将防火墙配置文件转换为结构化的 Excel 报表。</p>
            </div>
          </div>
          
          {parsedData && (
             <div className="flex items-center gap-3">
               <button 
                  onClick={handleReset}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  重置
                </button>
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 shadow-sm shadow-green-200 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  导出 Excel
                </button>
             </div>
          )}
        </header>

        {/* Main Content */}
        <main>
          {!parsedData ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] animate-in fade-in duration-500">
              {isProcessing ? (
                <div className="text-center space-y-4">
                  <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
                  <h3 className="text-lg font-medium text-slate-700">正在分析配置...</h3>
                </div>
              ) : (
                <div className="w-full">
                  <FileUploader onFileLoaded={handleFileLoaded} />
                  
                  <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-600 max-w-4xl mx-auto">
                    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                      <div className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                        <span className="bg-blue-100 text-blue-700 py-0.5 px-1.5 rounded text-xs">01</span>
                        上传 (Upload)
                      </div>
                      拖拽上传您的防火墙配置文件（支持华为/H3C 格式语法）。
                    </div>
                    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                      <div className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                        <span className="bg-blue-100 text-blue-700 py-0.5 px-1.5 rounded text-xs">02</span>
                        解析 (Parse)
                      </div>
                      脚本将自动提取安全策略中的安全区域、地址、服务和动作。
                    </div>
                    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                      <div className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                        <span className="bg-blue-100 text-blue-700 py-0.5 px-1.5 rounded text-xs">03</span>
                        导出 (Export)
                      </div>
                      下载格式化的五元组 Excel 文件，对象定义包含在单独的工作表中。
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              {/* Stats Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500 uppercase">策略总数</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{parsedData.rules.length}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500 uppercase">对象组数</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{parsedData.objectGroups.length}</div>
                </div>
                 <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500 uppercase">已处理行数</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{parsedData.rawLineCount}</div>
                </div>
                 <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
                   <div className="text-xs text-slate-500">文件:</div>
                   <div className="font-medium text-slate-900 truncate" title={fileName}>{fileName}</div>
                </div>
              </div>

              {parsedData.rules.length === 0 && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex items-start gap-3 text-amber-800">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">未检测到策略。</p>
                    <p className="text-sm mt-1">
                      请检查您的文件是否包含 <code>security-policy</code> 和 <code>rule name</code> 关键字。
                    </p>
                  </div>
                </div>
              )}

              {/* Data Table */}
              <PreviewTable data={parsedData} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;