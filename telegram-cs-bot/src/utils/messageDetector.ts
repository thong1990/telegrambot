/**
 * Message Detection Utilities
 * Detect message types for smart routing
 */

/**
 * Check if message contains settlement keywords
 */
export function isSettlementRequest(message: string): boolean {
  const lowerMessage = message.toLowerCase();

  // Settlement keywords (English and Chinese)
  const keywords = [
    'settlement',
    '结算',
    '结账',
    'settle',
  ];

  return keywords.some(keyword => lowerMessage.includes(keyword));
}

/**
 * Extract order ID from message
 * Supports multiple formats:
 * - ORDER-123, ORDER_123, ORDER123
 * - #ABC123
 * - order id: 123, order number: ABC123
 * - Direct order number: ABC123456
 */
export function extractOrderId(message: string): string | null {
  const patterns = [
    /ORDER[-_]?([A-Z0-9]+)/i,           // ORDER-123, ORDER_123, ORDER123
    /#([A-Z0-9]+)/,                      // #ABC123
    /order[-\s]*(id|number|no)[:：\s]+([A-Z0-9]+)/i,  // order id: 123
    /^([A-Z0-9]{6,})$/i,                 // Pure order number (6+ chars)
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      // Return the captured group (last element of match array)
      return match[match.length - 1].toUpperCase();
    }
  }

  return null;
}

/**
 * Extract company name from group title (optional)
 * Examples:
 * - "Acme Corp Main" → "Acme Corp"
 * - "Tech Solutions CS" → "Tech Solutions"
 * - "公司A 客服群" → "公司A"
 */
export function extractCompanyFromGroupTitle(title: string): string {
  // Remove common suffixes
  const suffixes = [
    /\s*(main|cs|客服|主群|客服群)\s*$/i,
  ];

  let companyName = title;
  for (const suffix of suffixes) {
    companyName = companyName.replace(suffix, '');
  }

  return companyName.trim() || 'Unknown Company';
}
