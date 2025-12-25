import { ParsedData, ParsedRule, ObjectGroup } from '../types';

/**
 * A specialized parser for firewall configurations (Huawei USG/H3C style).
 * It handles object-groups and security-policy rules.
 */
export const parseFirewallConfig = (text: string): ParsedData => {
  const lines = text.split('\n').map(l => l.trimEnd());
  const objectGroups: ObjectGroup[] = [];
  const rules: ParsedRule[] = [];
  
  let currentBlock: 'none' | 'object-group' | 'security-policy' | 'rule' = 'none';
  let currentGroup: ObjectGroup | null = null;
  let currentRule: ParsedRule | null = null;
  
  // Helper to finalize a rule and add it to the list
  const pushCurrentRule = () => {
    if (currentRule) {
      // Set defaults if empty
      if (currentRule.sourceZone.length === 0) currentRule.sourceZone.push('any');
      if (currentRule.destinationZone.length === 0) currentRule.destinationZone.push('any');
      if (currentRule.sourceAddress.length === 0) currentRule.sourceAddress.push('any');
      if (currentRule.destinationAddress.length === 0) currentRule.destinationAddress.push('any');
      if (currentRule.service.length === 0) currentRule.service.push('any');
      
      rules.push(currentRule);
      currentRule = null;
    }
  };

  const pushCurrentGroup = () => {
    if (currentGroup) {
      objectGroups.push(currentGroup);
      currentGroup = null;
    }
  };

  /**
   * Helper to clean address lines. 
   * Handles:
   * - source-address address-set NAME
   * - source-ip NAME
   * - destination-ip-host 1.1.1.1
   */
  const extractValue = (line: string, keywordRegex: RegExp): string => {
    let val = line.replace(keywordRegex, '').trim();
    val = val.replace('address-set', '').trim();
    // Some configs might use "host" keyword for single IPs inside the line, remove it if it's a prefix
    // e.g. "source-ip host 1.1.1.1" -> "1.1.1.1"
    if (val.startsWith('host ')) {
        val = val.substring(5).trim();
    }
    return val;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // --- 1. Detect Object Groups ---
    // Format: object-group ip address NAME
    if (line.startsWith('object-group ip') || line.startsWith('object-group service')) {
      pushCurrentRule(); // Safety close
      pushCurrentGroup();
      
      const isIp = line.includes('ip');
      const nameParts = line.split(' ');
      const name = nameParts[nameParts.length - 1]; // Simply take the last part as name
      
      currentGroup = {
        name: name,
        type: isIp ? 'ip' : 'service',
        items: []
      };
      currentBlock = 'object-group';
      continue;
    }

    // --- 2. Detect Security Policy Block ---
    if (line.startsWith('security-policy')) {
      pushCurrentGroup();
      pushCurrentRule();
      currentBlock = 'security-policy';
      continue;
    }

    // --- 3. Parsing Logic based on current block ---

    if (currentBlock === 'object-group' && currentGroup) {
      if (line === 'quit' || line.startsWith('object-group') || line.startsWith('security-policy')) {
        pushCurrentGroup();
        if (line.startsWith('security-policy')) currentBlock = 'security-policy';
        else if (line.startsWith('object-group')) {
           i--; 
           currentBlock = 'none';
        } else {
           currentBlock = 'none';
        }
      } else {
        // Parse items inside group
        // Example: 0 network 192.168.1.0 255.255.255.0
        // Example: 0 service tcp destination eq 80
        const parts = line.split(' ');
        // If first part is a sequence number, remove it
        if (!isNaN(Number(parts[0]))) {
          currentGroup.items.push(parts.slice(1).join(' '));
        } else {
          currentGroup.items.push(line);
        }
      }
    }

    else if (currentBlock === 'security-policy' || currentBlock === 'rule') {
      // Start of a new rule
      if (line.startsWith('rule name')) {
        pushCurrentRule();
        const nameMatch = line.match(/rule name "?(.+?)"?$/);
        const ruleName = nameMatch ? nameMatch[1] : `Rule_${rules.length + 1}`;
        
        currentRule = {
          id: crypto.randomUUID(),
          name: ruleName,
          sourceZone: [],
          destinationZone: [],
          sourceAddress: [],
          destinationAddress: [],
          service: [],
          action: 'deny', // Default assumption
        };
        currentBlock = 'rule';
        continue;
      }

      if (line === 'quit' || line.startsWith('return')) {
          pushCurrentRule();
          currentBlock = 'none'; // Exit policy block
          continue;
      }

      // Inside a rule
      if (currentRule) {
        // Source Zone
        if (line.startsWith('source-zone')) {
          const val = line.replace('source-zone', '').trim();
          currentRule.sourceZone.push(val);
        }
        // Destination Zone
        else if (line.startsWith('destination-zone')) {
          const val = line.replace('destination-zone', '').trim();
          currentRule.destinationZone.push(val);
        }
        // Source Address (handles source-address, source-ip, source-ip-host)
        else if (/^source-(address|ip)/.test(line)) {
          // Regex matches 'source-address', 'source-ip', 'source-ip-host'
          const val = extractValue(line, /^source-(address|ip)(-host)?/);
          currentRule.sourceAddress.push(val);
        }
        // Destination Address (handles destination-address, destination-ip, destination-ip-host)
        else if (/^destination-(address|ip)/.test(line)) {
           const val = extractValue(line, /^destination-(address|ip)(-host)?/);
           currentRule.destinationAddress.push(val);
        }
        // Service
        else if (line.startsWith('service')) {
          const val = line.replace('service', '').trim();
          currentRule.service.push(val);
        }
        // Action
        else if (line.startsWith('action')) {
          currentRule.action = line.replace('action', '').trim();
        }
        // Description
        else if (line.startsWith('description')) {
          currentRule.description = line.replace('description', '').trim();
        }
      }
    }
  }

  // Final cleanup
  pushCurrentRule();
  pushCurrentGroup();

  // --- POST PROCESSING: RESOLVE ADDRESS SETS ---
  // Create a map for quick IP group lookup
  const ipGroupMap = new Map<string, string[]>();
  objectGroups.forEach(g => {
      if (g.type === 'ip') {
          ipGroupMap.set(g.name, g.items);
      }
  });

  // Function to resolve a list of address strings
  const resolveAddresses = (addresses: string[]) => {
      return addresses.map(addr => {
          if (ipGroupMap.has(addr)) {
              // Found a group! Append content.
              // Format: "GroupName { item1, item2... }"
              const items = ipGroupMap.get(addr);
              if (items && items.length > 0) {
                 // Clean up items for display (remove 'network' keyword if common)
                 const cleanItems = items.map(i => i.replace(/^network /, ''));
                 return `${addr} { ${cleanItems.join(', ')} }`;
              }
          }
          return addr;
      });
  };

  // Apply resolution to all rules
  rules.forEach(rule => {
      rule.sourceAddress = resolveAddresses(rule.sourceAddress);
      rule.destinationAddress = resolveAddresses(rule.destinationAddress);
  });

  return {
    rules,
    objectGroups,
    rawLineCount: lines.length
  };
};