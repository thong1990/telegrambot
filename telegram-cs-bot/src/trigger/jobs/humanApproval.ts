import { task, wait } from '@trigger.dev/sdk/v3';
import { bot } from '../../telegram/bot.js';

const STAFF_GROUP_ID = parseInt(process.env.STAFF_GROUP_ID!);

/**
 * Human approval workflow for abnormal orders
 * Scenario 3: Uses Wait Token pattern from meme-generator-human-in-the-loop
 */
export const humanApproval = task({
  id: 'human-approval',
  maxDuration: 600, // 10 minutes timeout
  run: async (payload: {
    orderId: string;
    userId: number;
    chatId: number;
    messageId: number;
    orderStatus: {
      orderId: string;
      status: string;
      amount: string;
      paymentStatus: string;
    };
  }) => {
    console.log(`👨‍💼 Order ${payload.orderId} needs manual approval`);

    // Step 1: Create wait token
    const token = await wait.createToken({
      timeout: '10m',
    });

    // Step 2: Send message to staff group with Inline Button
    await bot.telegram.sendMessage(
      STAFF_GROUP_ID,
      `⚠️ *Order Abnormal - Needs Review*\n\n` +
        `Order ID: #${payload.orderStatus.orderId}\n` +
        `Status: ${payload.orderStatus.status}\n` +
        `Amount: ${payload.orderStatus.amount}\n` +
        `Payment: ${payload.orderStatus.paymentStatus}\n\n` +
        `Customer ID: ${payload.userId}\n` +
        `Token: \`${token.id.slice(0, 12)}\``,
      {
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '✅ Approve - Tell customer normal',
                callback_data: `approve_${token.id}`,
              },
            ],
            [
              {
                text: '❌ Reject - Order has issue',
                callback_data: `reject_${token.id}`,
              },
            ],
          ],
        },
      }
    );

    // Step 3: Wait for staff to click button
    const result = await wait.forToken<{
      action: 'approve' | 'reject';
      staffName: string;
    }>(token.id);

    if (!result.ok) {
      // Timeout - no response
      await bot.telegram.sendMessage(
        payload.chatId,
        '⏰ Sorry, your order review timed out, please contact customer service.',
        {
          reply_to_message_id: payload.messageId,
        }
      );
      return { status: 'timeout' };
    }

    // Step 4: Reply to customer based on staff decision
    if (result.output.action === 'approve') {
      await bot.telegram.sendMessage(
        payload.chatId,
        `✅ Order #${payload.orderId} reviewed\n\n` +
          `Confirmed by staff @${result.output.staffName}, your order status is normal.\n` +
          `Status: ${payload.orderStatus.status}\n` +
          `Amount: ${payload.orderStatus.amount}`,
        {
          reply_to_message_id: payload.messageId,
        }
      );
    } else {
      await bot.telegram.sendMessage(
        payload.chatId,
        `❌ Order #${payload.orderId} confirmed abnormal\n\n` +
          `Your order has issues, please contact customer service.\n` +
          `Status: ${payload.orderStatus.status}\n` +
          `Payment: ${payload.orderStatus.paymentStatus}`,
        {
          reply_to_message_id: payload.messageId,
        }
      );
    }

    return {
      status: 'completed',
      action: result.output.action,
      staffName: result.output.staffName,
    };
  },
});
