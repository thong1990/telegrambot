import { Context } from 'telegraf';
import { tasks } from '@trigger.dev/sdk/v3';

/**
 * Handle settlement requests - Called when "settlement" keyword detected
 * Triggers human approval workflow for settlement requests
 */
export async function handleSettlementRequest(ctx: Context, companyName: string) {
  if (!ctx.message || !('text' in ctx.message)) return;

  const message = ctx.message.text;
  const userId = ctx.from!.id;
  const chatId = ctx.chat.id;

  console.log(`🔔 Settlement request from User ${userId} (Company: ${companyName})`);

  try {
    await ctx.reply('⏳ Settlement request detected, forwarding to staff for review...');

    // Trigger settlement approval job
    await tasks.trigger('settlement-approval', {
      userId,
      chatId,
      messageId: ctx.message.message_id,
      message,
      company: companyName,
      requestType: 'settlement',
    });

    console.log(`✅ Settlement approval triggered for ${companyName}`);
  } catch (error) {
    console.error('❌ Settlement trigger error:', error);
    await ctx.reply('❌ Error occurred, please try again later.');
  }
}
