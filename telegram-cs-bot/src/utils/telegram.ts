import { Context } from 'telegraf';

/**
 * Helper function to log chat information
 * Use this temporarily in bot.ts to get Chat IDs for your groups
 */
export async function logChatInfo(ctx: Context) {
  console.log('Chat ID:', ctx.chat?.id);
  console.log('Chat Type:', ctx.chat?.type);
  console.log('Chat Title:', 'title' in ctx.chat! ? ctx.chat.title : 'N/A');
}
