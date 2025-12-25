export interface ParsedRule {
  id: string;
  name: string;
  sourceZone: string[];
  destinationZone: string[];
  sourceAddress: string[];
  destinationAddress: string[];
  service: string[];
  action: string;
  description?: string;
}

export interface ObjectGroup {
  name: string;
  type: 'ip' | 'service';
  items: string[];
}

export interface ParsedData {
  rules: ParsedRule[];
  objectGroups: ObjectGroup[];
  rawLineCount: number;
}