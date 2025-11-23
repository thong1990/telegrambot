import { Context } from 'telegraf';
import { getAIResponse } from '../../ai/agent.js';

/**
 * Handle AI auto-response for general questions
 * Default behavior when no special keywords detected
 */
export async function handleAIResponse(ctx: Context) {
  if (!ctx.message || !('text' in ctx.message)) return;

  const message = ctx.message.text;
  const userId = ctx.from?.id;

  // Get group title for smart knowledge base selection
  let groupTitle: string | undefined;
  if (ctx.chat && ('title' in ctx.chat)) {
    groupTitle = ctx.chat.title;
  }

  console.log(`🤖 AI handling message from User ${userId} in group: ${groupTitle || 'Unknown'}`);

  try {
    // Show typing indicator
    await ctx.sendChatAction('typing');

    // Call AI Agent with group title for smart knowledge base selection
    const response = await getAIResponse(message, groupTitle);

    // Reply to message
    await ctx.reply(response, {
      reply_parameters: {
        message_id: ctx.message.message_id,
      },
    });

    console.log(`✅ AI replied successfully`);
  } catch (error) {
    console.error('❌ AI Error:', error);
    await ctx.reply('Sorry, error occurred while processing message.');
  }
}
