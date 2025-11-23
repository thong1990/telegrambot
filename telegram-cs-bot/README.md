# Telegram Customer Service Bot

Intelligent Telegram customer service automation system combining AI auto-reply, automated order checking, and human-in-the-loop approval workflows.

## Architecture Overview

This bot implements three core scenarios using patterns from production examples:

- **Scenario 1**: AI auto-answer for business/IT questions in Main Group (using OpenAI Agent pattern)
- **Scenario 2**: Automated order checking with web scraping (using Anchorbrowser pattern)
- **Scenario 3**: Human approval workflow for abnormal orders (using Wait Token pattern with Telegram Inline Buttons)

## Tech Stack

- **Telegraf**: Node.js Telegram Bot framework
- **Trigger.dev v4**: Background task orchestration platform
- **OpenAI GPT-4o**: AI model for customer service responses
- **Anchorbrowser**: Web scraping tool for order system queries
- **TypeScript**: Strongly typed development with ES modules

## Project Structure

```
telegram-cs-bot/
├── src/
│   ├── telegram/
│   │   ├── bot.ts                 # Main bot entry with group routing
│   │   └── handlers/
│   │       ├── mainGroup.ts       # AI auto-answer handler (Scenario 1)
│   │       └── csGroup.ts         # Order query handler (Scenario 2)
│   ├── trigger/
│   │   ├── index.ts               # Trigger.dev jobs export
│   │   └── jobs/
│   │       ├── checkOrder.ts      # Order checking job (Scenario 2)
│   │       └── humanApproval.ts   # Human approval job (Scenario 3)
│   ├── ai/
│   │   └── agent.ts               # OpenAI GPT-4o configuration
│   └── utils/
│       └── telegram.ts            # Telegram helper utilities
├── trigger.config.ts              # Trigger.dev configuration
├── tsconfig.json                  # TypeScript configuration
├── package.json                   # Project dependencies and scripts
└── .env.example                   # Environment variables template
```

## Setup Instructions

### 1. Install Dependencies

```bash
cd /home/futhong/examples/telegram-cs-bot
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
MAIN_GROUP_ID=your_main_group_chat_id
CS_GROUP_ID=your_cs_group_chat_id
STAFF_GROUP_ID=your_staff_group_chat_id

# AI Configuration
OPENAI_API_KEY=your_openai_api_key

# Trigger.dev Configuration
TRIGGER_SECRET_KEY=your_trigger_secret_key
TRIGGER_PROJECT_REF=your_trigger_project_ref

# Order System Configuration (customize for your order system)
ORDER_SYSTEM_URL=https://your-order-system.com
ORDER_SYSTEM_USERNAME=your_username
ORDER_SYSTEM_PASSWORD=your_password
```

### 3. Get Telegram Chat IDs

To get the Chat IDs for your Telegram groups:

1. Temporarily enable the `logChatInfo` utility in `src/telegram/bot.ts`:

```typescript
import { logChatInfo } from '../utils/telegram.js';

bot.on('text', async (ctx) => {
  await logChatInfo(ctx); // Add this line temporarily
  // ... rest of the handler
});
```

2. Run the bot:

```bash
npm run dev
```

3. Send a message in each group (Main Group, CS Group, Staff Group)
4. Check the console output for Chat IDs
5. Update your `.env` file with the correct Chat IDs
6. Remove the `logChatInfo` call from bot.ts

### 4. Set Up Trigger.dev

1. Sign up at [trigger.dev](https://trigger.dev)
2. Create a new project
3. Copy your `TRIGGER_PROJECT_REF` and `TRIGGER_SECRET_KEY` to `.env`
4. Start the Trigger.dev dev server:

```bash
npm run trigger:dev
```

### 5. Run the Bot

In a separate terminal, start the bot:

```bash
npm run dev
```

## Scenario Details

### Scenario 1: AI Auto-Answer in Main Group

**Pattern**: OpenAI Agents SDK with Trigger.dev playground

**Workflow**:
1. User asks business/IT question in Main Group
2. Bot shows typing indicator
3. OpenAI GPT-4o generates response
4. Bot replies to the user's message

**Example**:
```
User: What are your business hours?
Bot: Our business hours are Monday to Friday, 9 AM to 6 PM...
```

**Implementation**: [src/telegram/handlers/mainGroup.ts](src/telegram/handlers/mainGroup.ts:8-33)

### Scenario 2: Order Checking with Anchorbrowser

**Pattern**: Anchor Browser Web Scraper

**Workflow**:
1. User sends order query in CS Group (e.g., "ORDER-12345", "#ABC123", "check order ORDER_XYZ")
2. Bot extracts order ID using multiple pattern matching
3. Triggers Trigger.dev job `check-order`
4. Anchorbrowser scrapes order system for order status
5. Bot analyzes order status:
   - **Normal**: Auto-reply with order details
   - **Abnormal**: Trigger human approval workflow (Scenario 3)

**Supported Order ID Formats**:
- `ORDER-12345`, `ORDER_12345`
- `#ABC123`
- `order id: 12345`, `order number: ABC123`
- Direct order ID: `ABC123456`

**Example - Normal Order**:
```
User: check order ORDER-12345
Bot: 🔍 Checking order, please wait...
Bot: ✅ Order #ORDER-12345 status normal
     Status: completed
     Amount: $99.99
     Payment: paid
```

**Example - Abnormal Order** (triggers Scenario 3):
```
User: check #ABC123
Bot: 🔍 Checking order, please wait...
Bot: ⚠️ Order #ABC123 status abnormal
     Manual review has been requested, staff will handle shortly.
```

**Implementation**:
- Handler: [src/telegram/handlers/csGroup.ts](src/telegram/handlers/csGroup.ts:8-63)
- Job: [src/trigger/jobs/checkOrder.ts](src/trigger/jobs/checkOrder.ts:10-76)

**TODO**: Implement actual Anchorbrowser scraping logic in `checkOrder.ts` (currently has mock implementation)

### Scenario 3: Human Approval with Inline Buttons

**Pattern**: Meme Generator Human-in-the-Loop with Wait Tokens

**Workflow**:
1. Abnormal order detected in Scenario 2
2. Bot triggers `human-approval` job
3. Job creates Wait Token with 10-minute timeout
4. Bot sends message with Inline Buttons to Staff Group
5. Staff clicks either:
   - ✅ **Approve**: Tell customer order is normal
   - ❌ **Reject**: Tell customer order has issues
6. Callback completes Wait Token
7. Bot replies to customer based on staff decision

**Example**:

*In Staff Group*:
```
Bot: ⚠️ Order Abnormal - Needs Review

     Order ID: #ABC123
     Status: pending
     Amount: $199.99
     Payment: processing

     Customer ID: 123456789
     Token: `abc123def456`

     [✅ Approve - Tell customer normal]
     [❌ Reject - Order has issue]
```

*Staff clicks "Approve"*

*In CS Group (reply to customer)*:
```
Bot: ✅ Order #ABC123 reviewed

     Confirmed by staff @JohnStaff, your order status is normal.
     Status: pending
     Amount: $199.99
```

**Timeout Handling**:
If no staff response within 10 minutes:
```
Bot: ⏰ Sorry, your order review timed out, please contact customer service.
```

**Implementation**:
- Job: [src/trigger/jobs/humanApproval.ts](src/trigger/jobs/humanApproval.ts:10-112)
- Callback Handler: [src/telegram/bot.ts](src/telegram/bot.ts:50-79)

## Development Workflow

### Start Bot in Development Mode

```bash
npm run dev
```

This uses `tsx watch` for hot-reloading TypeScript files.

### Start Trigger.dev Dev Server

In a separate terminal:

```bash
npm run trigger:dev
```

This runs Trigger.dev jobs locally for testing.

### Build TypeScript

```bash
npm run build
```

Compiles TypeScript to JavaScript in `dist/` directory.

## Deployment

### Deploy Trigger.dev Jobs

```bash
npm run trigger:deploy
```

This deploys your background jobs to Trigger.dev cloud.

### Deploy Bot (Production)

For production deployment, use a process manager like PM2:

```bash
# Install PM2 globally
npm install -g pm2

# Build the project
npm run build

# Start bot with PM2
pm2 start dist/telegram/bot.js --name telegram-cs-bot

# Save PM2 configuration
pm2 save

# Set up PM2 to start on system boot
pm2 startup
```

## Testing Guide

### Test Scenario 1: AI Auto-Answer

1. Send a business question in Main Group
2. Verify bot shows typing indicator
3. Verify bot replies with AI-generated answer
4. Check that reply is threaded to your message

### Test Scenario 2: Order Checking

**Test Normal Order**:
1. Send "check order ORDER-12345" in CS Group
2. Verify bot shows "🔍 Checking order, please wait..."
3. Verify bot replies with order status (if order is normal)
4. Check all order details are displayed correctly

**Test Abnormal Order**:
1. Send "check order ORDER-99999" in CS Group (use an abnormal order ID)
2. Verify bot shows "🔍 Checking order, please wait..."
3. Verify bot notifies about manual review request
4. This should trigger Scenario 3

### Test Scenario 3: Human Approval

**Test Approve Flow**:
1. Trigger an abnormal order (see Scenario 2 test)
2. Check Staff Group for approval message with Inline Buttons
3. Click "✅ Approve - Tell customer normal"
4. Verify bot replies to customer in CS Group with approval message
5. Check staff name appears in reply

**Test Reject Flow**:
1. Trigger another abnormal order
2. Check Staff Group for approval message
3. Click "❌ Reject - Order has issue"
4. Verify bot replies to customer in CS Group with rejection message

**Test Timeout**:
1. Trigger an abnormal order
2. Wait 10 minutes without clicking any button
3. Verify bot sends timeout message to customer

### Test Order ID Extraction

Test these formats in CS Group:
```
ORDER-12345
ORDER_12345
#ABC123
order id: 12345
order number: ABC123
check order ORDER-XYZ
ABC123456
```

All should be correctly extracted and processed.

## Troubleshooting

### Bot Not Responding

1. Check `.env` file has correct `TELEGRAM_BOT_TOKEN`
2. Verify bot is running with `npm run dev`
3. Check console for error messages
4. Ensure bot is added to the correct Telegram groups
5. Verify Chat IDs in `.env` match your groups

### Trigger.dev Jobs Not Running

1. Check `npm run trigger:dev` is running
2. Verify `TRIGGER_SECRET_KEY` and `TRIGGER_PROJECT_REF` in `.env`
3. Check Trigger.dev dashboard for job logs
4. Ensure `trigger.config.ts` is properly configured

### AI Responses Not Working

1. Check `OPENAI_API_KEY` in `.env`
2. Verify OpenAI API quota and billing
3. Check console for OpenAI API errors
4. Test with simple questions first

### Order Checking Not Working

1. Implement actual Anchorbrowser logic in `src/trigger/jobs/checkOrder.ts`
2. Verify `ORDER_SYSTEM_URL`, `ORDER_SYSTEM_USERNAME`, `ORDER_SYSTEM_PASSWORD` in `.env`
3. Test order system credentials separately
4. Check Trigger.dev job logs for scraping errors

### Inline Buttons Not Working

1. Verify callback_query handler is registered in `bot.ts`
2. Check Staff Group ID is correct in `.env`
3. Ensure Trigger.dev jobs are running
4. Check browser console for callback_query events
5. Verify Wait Token is created successfully

### Import Errors

This project uses ES modules (`type: "module"`). Ensure all imports use `.js` extensions:

```typescript
// Correct
import { bot } from './telegram/bot.js';

// Incorrect
import { bot } from './telegram/bot';
```

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather | `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11` |
| `MAIN_GROUP_ID` | Chat ID for Main Group | `-1001234567890` |
| `CS_GROUP_ID` | Chat ID for CS Group | `-1001234567891` |
| `STAFF_GROUP_ID` | Chat ID for Staff Group | `-1001234567892` |
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `TRIGGER_SECRET_KEY` | Trigger.dev secret key | `tr_dev_...` |
| `TRIGGER_PROJECT_REF` | Trigger.dev project reference | `proj_...` |
| `ORDER_SYSTEM_URL` | Order system base URL | `https://orders.example.com` |
| `ORDER_SYSTEM_USERNAME` | Order system login username | `admin` |
| `ORDER_SYSTEM_PASSWORD` | Order system login password | `secure_password` |

## License

MIT

## Support

For issues and questions, please open an issue on GitHub or contact the development team.
