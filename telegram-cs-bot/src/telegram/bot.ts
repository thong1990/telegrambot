import { Telegraf } from 'telegraf';
import dotenv from 'dotenv';
import { isSettlementRequest, extractOrderId, extractCompanyFromGroupTitle } from '../utils/messageDetector.js';

dotenv.config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!);

// Import handlers
import { handleAIResponse } from './handlers/mainGroup.js';
import { handleOrderCheck } from './handlers/csGroup.js';
import { handleSettlementRequest } from './handlers/settlement.js';

// Smart Routing - Listen to all text messages
bot.on('text', async (ctx) => {
  if (!ctx.message || !('text' in ctx.message)) return;

  const message = ctx.message.text;
  const chatId = ctx.chat.id;
  const groupTitle = 'title' in ctx.chat ? ctx.chat.title : 'Unknown Group';
  const companyName = extractCompanyFromGroupTitle(groupTitle);

  // Log for debugging
  console.log('\n📍 CHAT INFO:');
  console.log(`   Chat ID: ${chatId}`);
  console.log(`   Chat Type: ${ctx.chat.type}`);
  console.log(`   Group Title: ${groupTitle}`);
  console.log(`   Company: ${companyName}`);
  console.log(`   Message: ${message}`);

  try {
    // Priority 1: Settlement keyword detection
    if (isSettlementRequest(message)) {
      console.log('🔔 Settlement request detected');
      await handleSettlementRequest(ctx, companyName);
      return;
    }

    // Priority 2: Order ID detection
    const orderId = extractOrderId(message);
    if (orderId) {
      console.log(`📦 Order ID detected: ${orderId}`);
      await handleOrderCheck(ctx, orderId, companyName);
      return;
    }

    // Priority 3: Default AI response
    console.log('🤖 AI auto-response');
    await handleAIResponse(ctx);

  } catch (error) {
    console.error('❌ Error handling message:', error);
    await ctx.reply('Sorry, an error occurred while processing your message.');
  }
});

// Handle Inline Button clicks for human approval workflow
bot.on('callback_query', async (ctx) => {
  if (!('data' in ctx.callbackQuery)) return;

  const data = ctx.callbackQuery.data;
  const staffName = ctx.from.username || ctx.from.first_name;

  // Parse callback_data: approve_TOKEN or reject_TOKEN
  const [action, tokenId] = data.split('_');

  if (!tokenId) return;

  try {
    // Complete Wait Token
    const { completeToken } = await import('@trigger.dev/sdk/v3');
    await completeToken(tokenId, {
      action: action as 'approve' | 'reject',
      staffName,
    });

    // Update button message
    await ctx.editMessageReplyMarkup({
      inline_keyboard: [
        [
          {
            text:
              action === 'approve'
                ? `✅ Approved by @${staffName}`
                : `❌ Rejected by @${staffName}`,
            callback_data: 'done',
          },
        ],
      ],
    });

    // Reply operation success
    await ctx.answerCbQuery(`✅ Operation successful: ${action === 'approve' ? 'Approved' : 'Rejected'}`);

    console.log(`✅ Staff @${staffName} clicked ${action}`);
  } catch (error) {
    console.error('Callback Error:', error);
    await ctx.answerCbQuery('❌ Operation failed, please retry');
  }
});

// Launch bot
bot.launch({
  dropPendingUpdates: true,
  allowedUpdates: ['message', 'callback_query']
});

console.log('✅ Telegram Bot started');

// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

export { bot };
