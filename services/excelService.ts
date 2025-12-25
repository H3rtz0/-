import * as XLSX from 'xlsx';
import { ParsedData } from '../types';

export const generateExcel = (data: ParsedData, filename: string = '防火墙策略导出.xlsx') => {
  if (!data.rules.length) return;

  // --- Sheet 1: Policies (5-Tuple) ---
  const policyRows = data.rules.map(rule => ({
    '策略名称': rule.name,
    '源区域': rule.sourceZone.join(', '),
    '目的区域': rule.destinationZone.join(', '),
    '源地址': rule.sourceAddress.join(', '),
    '目的地址': rule.destinationAddress.join(', '),
    '服务': rule.service.join(', '),
    '动作': rule.action,
    '描述': rule.description || ''
  }));

  const worksheet = XLSX.utils.json_to_sheet(policyRows);

  // Auto-width for columns
  const wscols = [
    { wch: 20 }, // Name
    { wch: 15 }, // S-Zone
    { wch: 15 }, // D-Zone
    { wch: 30 }, // S-Addr
    { wch: 30 }, // D-Addr
    { wch: 20 }, // Service
    { wch: 10 }, // Action
    { wch: 30 }, // Desc
  ];
  worksheet['!cols'] = wscols;

  // --- Sheet 2: Object Groups (Definitions) ---
  const groupRows: any[] = [];
  data.objectGroups.forEach(group => {
    // Flatten group items for display
    group.items.forEach(item => {
        groupRows.push({
            '对象组名称': group.name,
            '类型': group.type,
            '内容': item
        });
    });
  });
  
  const worksheetGroups = XLSX.utils.json_to_sheet(groupRows);
  const wscolsGroups = [{ wch: 25 }, { wch: 10 }, { wch: 40 }];
  worksheetGroups['!cols'] = wscolsGroups;

  // --- Workbook Creation ---
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '安全策略');
  XLSX.utils.book_append_sheet(workbook, worksheetGroups, '对象组定义');

  XLSX.writeFile(workbook, filename);
};