import { Context } from 'telegraf';
import { tasks } from '@trigger.dev/sdk/v3';

/**
 * Handle order checking - Called when order ID detected in message
 * Scenario 2: Order checking with Anchorbrowser pattern
 */
export async function handleOrderCheck(ctx: Context, orderId: string, companyName: string) {
  if (!ctx.message) return;

  const userId = ctx.from!.id;
  const chatId = ctx.chat.id;

  console.log(`📦 Order check for ${orderId} (Company: ${companyName})`);

  try {
    await ctx.sendChatAction('typing');
    await ctx.reply('🔍 Checking order, please wait...');

    // Trigger Trigger.dev Job
    const handle = await tasks.trigger('check-order', {
      orderId,
      userId,
      chatId,
      messageId: ctx.message.message_id,
      company: companyName,
    });

    // Wait for result
    const result = await handle.waitFor();

    if (result.ok) {
      if (result.output.type === 'auto-reply') {
        // Auto-reply for normal orders
        await ctx.reply(result.output.message, {
          reply_to_message_id: ctx.message.message_id,
        });
        console.log(`✅ Order ${orderId} normal - Auto-replied`);
      } else if (result.output.type === 'needs-approval') {
        // Needs manual approval
        await ctx.reply(
          '⏳ Order status abnormal, submitted to staff for review, please wait...',
          {
            reply_to_message_id: ctx.message.message_id,
          }
        );

        // Trigger manual approval Job
        await tasks.trigger('human-approval', {
          orderId,
          userId,
          chatId,
          messageId: ctx.message.message_id,
          orderStatus: result.output.orderStatus,
          company: companyName,
        });
        console.log(`⚠️ Order ${orderId} abnormal - Triggered human approval`);
      }
    }
  } catch (error) {
    console.error('❌ Order check error:', error);
    await ctx.reply('❌ Error occurred while checking order, please try again later.');
  }
}
