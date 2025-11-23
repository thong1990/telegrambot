import { task } from '@trigger.dev/sdk/v3';
import type { AnchorBrowser } from 'anchorbrowser';

// Note: You'll need to initialize AnchorBrowser client in your actual implementation
// This is a template showing the pattern

export const checkOrder = task({
  id: 'check-order',
  run: async (payload: {
    orderId: string;
    userId: number;
    chatId: number;
    messageId: number;
  }) => {
    console.log(`🔍 Checking order: ${payload.orderId}`);

    // TODO: Initialize Anchorbrowser client
    // const client = new AnchorBrowser({ apiKey: process.env.ANCHORBROWSER_API_KEY! });

    // Step 1: Use Anchorbrowser to login and query order
    // This is a pattern - customize for your actual order system
    const orderStatus = await checkOrderSystem(payload.orderId);

    console.log(`Order status:`, orderStatus);

    // Step 2: Check if order is normal
    const isNormal = orderStatus.status === 'completed' &&
                     orderStatus.paymentStatus === 'paid';

    if (isNormal) {
      // Order normal → Auto-reply to customer
      return {
        type: 'auto-reply',
        message: `✅ Order #${payload.orderId} status normal\n\n` +
                 `Status: ${orderStatus.status}\n` +
                 `Amount: ${orderStatus.amount}\n` +
                 `Payment: ${orderStatus.paymentStatus}`,
      };
    } else {
      // Order abnormal → Trigger manual approval
      return {
        type: 'needs-approval',
        orderStatus,
        message: `⚠️ Order #${payload.orderId} status abnormal, needs manual review`,
      };
    }
  },
});

/**
 * Check order system using web scraping
 * Pattern based on anchor-browser-web-scraper example
 */
async function checkOrderSystem(orderId: string) {
  // This is a template implementation
  // Replace with actual Anchorbrowser scraping logic

  // Example pattern (customize for your order system):
  /*
  const session = await client.sessions.create({});

  try {
    // Login to order system
    await client.tools.performWebTask({
      sessionId: session.data.id,
      url: process.env.ORDER_SYSTEM_URL + '/login',
      prompt: `Login with username ${process.env.ORDER_SYSTEM_USERNAME} and password ${process.env.ORDER_SYSTEM_PASSWORD}`
    });

    // Query order
    const result = await client.tools.performWebTask({
      sessionId: session.data.id,
      url: `${process.env.ORDER_SYSTEM_URL}/orders/${orderId}`,
      prompt: `Extract the order status, amount, and payment status. Return as JSON with fields: status, amount, paymentStatus`
    });

    return JSON.parse(result.result);
  } finally {
    await client.sessions.delete(session.data.id);
  }
  */

  // Mock implementation for testing
  return {
    orderId,
    status: 'completed',
    amount: '$100.00',
    paymentStatus: 'paid',
  };
}
