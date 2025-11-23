# Telegram Intelligent Customer Service Automation System - Implementation Plan

## 🎯 Project Requirements

**Goal**: Multi-tenant Telegram customer service system supporting 100+ companies with AI auto-reply + order checking + manual approval

### **System Architecture**

**Multi-Company Support**:
- **100+ Main Groups** (各公司主群) - AI auto-answer
- **100+ CS Groups** (各公司客服群) - Order checking
- **1 Staff Group** (统一审批群) - Human approval for all companies

**Key Features**:
- ✅ One-command registration: `/setup main` or `/setup cs`
- ✅ Zero configuration deployment - add bot to group and run `/setup`
- ✅ Dynamic routing based on group registration
- ✅ Centralized staff approval for all companies

### **Core Scenarios**

| Scenario | Group | Feature | Trigger Condition | Technology |
|----------|-------|---------|------------------|------------|
| **Scenario 1** | Main Group (100+) | AI auto-answer | Default behavior | OpenAI GPT-4o |
| **Scenario 1b** | Main Group (100+) | Settlement approval | Message contains "settlement" | Trigger.dev + Wait Token |
| **Scenario 2** | CS Group (100+) | Order checking | Order ID detected | Anchorbrowser scraper |
| **Scenario 3** | CS Group (100+) | Abnormal order approval | Order status abnormal | Trigger.dev + Inline Button |

**触发条件说明**:
- **Main Group**:
  - 普通问题 → AI自动回答
  - 包含"settlement"关键词 → 触发人工审批
- **CS Group**:
  - 订单正常 → 自动回复订单信息
  - 订单异常 → 触发人工审批

---

## 🏗️ Tech Stack

- **Trigger.dev v4**: Background task processing and orchestration
- **Telegraf**: Telegram Bot API framework
- **Anchorbrowser**: Web scraper for order system queries
- **OpenAI GPT-4o**: AI model for customer service
- **Node.js/TypeScript**: Development with ES modules
- **JSON Config**: Lightweight group configuration storage

---

## 📊 System Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│           Telegram Groups (Multi-Company)                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Main Group (100+)              CS Group (100+)              │
│      ↓                              ↓                        │
│  Contains "settlement"?         Order Checking               │
│  ├─ Yes → Settlement            ↓                           │
│  │         Approval         Order Status?                   │
│  └─ No → AI Auto-answer     ├─ Normal → Auto-reply         │
│                              └─ Abnormal → Human Approval    │
└──────┼────────────────────────────┼──────────────────────────┘
       │                            │
       ↓                            ↓
┌──────────────────┐     ┌──────────────────────┐
│ settlementApproval│     │ humanApproval Job    │
│ Job (Trigger.dev)│     │ (Trigger.dev)        │
└─────────┬────────┘     └──────────┬───────────┘
          │                         │
          └─────────┬───────────────┘
                    ↓
         ┌──────────────────────┐
         │   Staff Group (1)    │
         │   Inline Button      │
         │  [Approve] [Reject]  │
         └──────────┬───────────┘
                    │
             After Staff Clicks
                    │
                    ↓
         ┌──────────────────────┐
         │  Reply to Customer   │
         │  (Original Group)    │
         └──────────────────────┘
```

---

## 📋 Implementation Phases

### **Phase 0: Configuration System** 🗂️

**Goal**: Create dynamic group registration system

#### **Step 0.1: Config Manager**

```typescript
// src/config/manager.ts
import fs from 'fs/promises';
import path from 'path';

interface GroupConfig {
  type: 'MAIN' | 'CS';
  company: string;
  title: string;
  registeredAt: string;
}

interface Config {
  groups: Record<string, GroupConfig>;
  staffGroupId: string;
}

const CONFIG_PATH = path.join(process.cwd(), 'config', 'groups.json');

// Load config
export async function loadConfig(): Promise<Config> {
  try {
    const data = await fs.readFile(CONFIG_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // If file doesn't exist, return default config
    return {
      groups: {},
      staffGroupId: process.env.STAFF_GROUP_ID || '',
    };
  }
}

// Save config
export async function saveConfig(config: Config): Promise<void> {
  const dir = path.dirname(CONFIG_PATH);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2));
}

// Get group config
export async function getGroupConfig(chatId: string): Promise<GroupConfig | null> {
  const config = await loadConfig();
  return config.groups[chatId] || null;
}

// Save group config
export async function saveGroupConfig(
  chatId: string,
  type: 'MAIN' | 'CS',
  company: string,
  title: string
): Promise<void> {
  const config = await loadConfig();

  config.groups[chatId] = {
    type,
    company,
    title,
    registeredAt: new Date().toISOString(),
  };

  await saveConfig(config);
}

// List all companies
export async function listCompanies(): Promise<string[]> {
  const config = await loadConfig();
  const companies = new Set<string>();

  Object.values(config.groups).forEach(group => {
    companies.add(group.company);
  });

  return Array.from(companies);
}
```

#### **Step 0.2: Config File Structure**

```json
// config/groups.json (auto-generated)
{
  "groups": {
    "-1001234567890": {
      "type": "MAIN",
      "company": "Acme Corp",
      "title": "Acme Corp Main",
      "registeredAt": "2025-11-23T10:00:00.000Z"
    },
    "-1001234567891": {
      "type": "CS",
      "company": "Acme Corp",
      "title": "Acme Corp CS",
      "registeredAt": "2025-11-23T10:01:00.000Z"
    }
  },
  "staffGroupId": "-1001234567892"
}
```

**Deliverables:**
- [ ] Config manager created
- [ ] Config directory structure created
- [ ] Load/save functions working

---

### **Phase 1: Project Initialization** ⚙️

**Goal**: Set up project foundation

#### **Step 1.1: Create Project Structure**

```bash
mkdir telegram-cs-bot
cd telegram-cs-bot
npm init -y
npm install typescript tsx @types/node --save-dev
npx tsc --init
```

#### **Step 1.2: Install Dependencies**

```bash
# Telegram Bot
npm install telegraf

# Trigger.dev
npm install @trigger.dev/sdk trigger.dev @trigger.dev/build

# AI
npm install openai

# Anchorbrowser (web scraper)
npm install anchorbrowser

# Utilities
npm install dotenv
```

#### **Step 1.3: Project Structure**

```
telegram-cs-bot/
├── src/
│   ├── telegram/
│   │   ├── bot.ts              # Telegram Bot main entry
│   │   └── handlers/
│   │       ├── mainGroup.ts    # Main Group handler (AI + Settlement)
│   │       └── csGroup.ts      # CS Group handler (Orders)
│   ├── trigger/
│   │   ├── jobs/
│   │   │   ├── checkOrder.ts        # Order checking Job
│   │   │   ├── humanApproval.ts     # Abnormal order approval Job
│   │   │   └── settlementApproval.ts # Settlement approval Job
│   │   └── index.ts
│   ├── ai/
│   │   └── agent.ts            # AI Agent configuration
│   ├── config/
│   │   └── manager.ts          # Config management
│   └── utils/
│       └── telegram.ts         # Telegram utilities
├── config/
│   └── groups.json             # Auto-generated group configs
├── trigger.config.ts
├── package.json
├── tsconfig.json
└── .env
```

#### **Step 1.4: Environment Variables**

```env
# Telegram
TELEGRAM_BOT_TOKEN=your_bot_token
STAFF_GROUP_ID=-1001234567892  # Only need Staff Group ID

# AI
OPENAI_API_KEY=sk-proj-xxx

# Trigger.dev
TRIGGER_SECRET_KEY=tr_dev_xxx
TRIGGER_PROJECT_REF=proj_xxx

# Anchorbrowser (optional)
ANCHORBROWSER_API_KEY=your_api_key

# Order System (customize per company, or use dynamic config)
ORDER_SYSTEM_URL=https://your-order-system.com
ORDER_SYSTEM_USERNAME=admin
ORDER_SYSTEM_PASSWORD=password
```

**Note**: Main Group IDs and CS Group IDs are now stored in `config/groups.json`, not in `.env`!

**Deliverables:**
- [ ] Project initialization completed
- [ ] All dependencies installed successfully
- [ ] Environment variables configured

---

### **Phase 2: Telegram Bot with Dynamic Routing** 🤖

**Goal**: Create bot with `/setup` command and dynamic group routing

#### **Step 2.1: Bot Main Entry with Dynamic Routing**

```typescript
// src/telegram/bot.ts
import { Telegraf } from 'telegraf';
import dotenv from 'dotenv';
import { getGroupConfig, saveGroupConfig, listCompanies } from '../config/manager.js';

dotenv.config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!);

// Import handlers
import { handleMainGroup } from './handlers/mainGroup.js';
import { handleCSGroup } from './handlers/csGroup.js';

// /setup command - Register group
bot.command('setup', async (ctx) => {
  // Check if user is group admin
  const member = await ctx.getChatMember(ctx.from.id);
  if (!['creator', 'administrator'].includes(member.status)) {
    await ctx.reply('⛔ Only group admins can run /setup');
    return;
  }

  const args = ctx.message.text.split(' ');
  const type = args[1]?.toLowerCase();
  const company = args.slice(2).join(' ') || 'Unknown Company';

  if (!type || !['main', 'cs'].includes(type)) {
    await ctx.reply(
      '📝 Usage:\n' +
      '/setup main "Company Name" - Register as Main Group\n' +
      '/setup cs "Company Name" - Register as CS Group\n\n' +
      'Example: /setup main Acme Corp'
    );
    return;
  }

  const chatId = ctx.chat.id.toString();
  const title = 'title' in ctx.chat ? ctx.chat.title : 'Unknown';

  // Check if already registered
  const existing = await getGroupConfig(chatId);
  if (existing) {
    await ctx.reply(
      `⚠️ This group is already registered as ${existing.type} for ${existing.company}\n\n` +
      'To re-register, please contact admin.'
    );
    return;
  }

  // Save configuration
  await saveGroupConfig(chatId, type.toUpperCase() as 'MAIN' | 'CS', company, title);

  await ctx.reply(
    `✅ Registered successfully!\n\n` +
    `Type: ${type.toUpperCase()}\n` +
    `Company: ${company}\n` +
    `Group: ${title}\n` +
    `Chat ID: ${chatId}`
  );

  console.log(`✅ Registered: ${title} as ${type.toUpperCase()} for ${company}`);
});

// /companies command - List all registered companies
bot.command('companies', async (ctx) => {
  const companies = await listCompanies();

  if (companies.length === 0) {
    await ctx.reply('No companies registered yet.');
    return;
  }

  await ctx.reply(
    `📋 Registered Companies (${companies.length}):\n\n` +
    companies.map((c, i) => `${i + 1}. ${c}`).join('\n')
  );
});

// Listen to all text messages - Dynamic routing
bot.on('text', async (ctx) => {
  const chatId = ctx.chat.id.toString();

  // Get group configuration
  const config = await getGroupConfig(chatId);

  if (!config) {
    // Group not registered
    await ctx.reply(
      '📍 This group is not registered\n\n' +
      'Admin: Use /setup to register this group\n' +
      'Example: /setup main "Your Company Name"'
    );
    return;
  }

  // Route based on group type
  if (config.type === 'MAIN') {
    await handleMainGroup(ctx, config);
  } else if (config.type === 'CS') {
    await handleCSGroup(ctx, config);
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

console.log('✅ Telegram Bot started - Multi-company support enabled');

// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

export { bot };
```

**Deliverables:**
- [ ] Bot with `/setup` command working
- [ ] `/companies` command working
- [ ] Dynamic routing based on config
- [ ] Group registration tested

---

### **Phase 3: Main Group - AI + Settlement Detection** 🧠

**Goal**: Implement AI auto-answer + settlement keyword detection

#### **Step 3.1: Main Group Handler with Settlement Detection**

```typescript
// src/telegram/handlers/mainGroup.ts
import { Context } from 'telegraf';
import { getAIResponse } from '../../ai/agent.js';
import { tasks } from '@trigger.dev/sdk/v3';

interface GroupConfig {
  type: 'MAIN' | 'CS';
  company: string;
  title: string;
  registeredAt: string;
}

export async function handleMainGroup(ctx: Context, config: GroupConfig) {
  if (!ctx.message || !('text' in ctx.message)) return;

  const message = ctx.message.text;
  const userId = ctx.from?.id;

  console.log(`📨 Main Group (${config.company}): ${message}`);

  // Check for "settlement" keyword
  if (message.toLowerCase().includes('settlement')) {
    console.log(`🔔 Settlement keyword detected in ${config.company}`);

    try {
      await ctx.reply('⏳ Settlement request detected, forwarding to staff for review...');

      // Trigger settlement approval job
      await tasks.trigger('settlement-approval', {
        userId,
        chatId: ctx.chat.id,
        messageId: ctx.message.message_id,
        message,
        company: config.company,
        requestType: 'settlement',
      });

      console.log(`✅ Settlement approval triggered for ${config.company}`);
    } catch (error) {
      console.error('Settlement trigger error:', error);
      await ctx.reply('❌ Error occurred, please try again later.');
    }

    return; // Stop here, don't proceed to AI
  }

  // Normal AI auto-answer
  try {
    // Show typing indicator
    await ctx.sendChatAction('typing');

    // Call AI
    const response = await getAIResponse(message);

    // Reply to message
    await ctx.reply(response, {
      reply_to_message_id: ctx.message.message_id,
    });

    console.log(`✅ AI replied to ${config.company}`);
  } catch (error) {
    console.error('Main Group Error:', error);
    await ctx.reply('Sorry, error occurred while processing message.');
  }
}
```

#### **Step 3.2: AI Agent Configuration**

```typescript
// src/ai/agent.ts
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function getAIResponse(message: string): Promise<string> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are a professional customer service assistant.

Your responsibilities:
- Answer business questions (products, services, pricing, etc.)
- Answer technical questions (IT support, technical consulting)
- Maintain professional and friendly tone
- Keep responses concise (under 200 words)

If you cannot answer, guide customers:
- Order issues → Go to CS Group and send order number
- Settlement issues → Staff will review your request
- Complex technical issues → Contact IT team`,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    return completion.choices[0].message.content || 'Sorry, I cannot answer this question.';
  } catch (error) {
    console.error('AI Error:', error);
    return 'Sorry, system error occurred. Please try again later.';
  }
}
```

**Testing Process:**
1. Register a Main Group: `/setup main Test Company`
2. Send normal message: "What are your business hours?" → AI responds
3. Send settlement message: "I need settlement for last month" → Triggers approval

**Deliverables:**
- [ ] Main Group handler with settlement detection
- [ ] AI auto-answer working
- [ ] Settlement keyword detection working

---

### **Phase 4: CS Group - Order Checking Job** 📦

**Goal**: Implement order checking with abnormal order detection

#### **Step 4.1: CS Group Handler**

```typescript
// src/telegram/handlers/csGroup.ts
import { Context } from 'telegraf';
import { tasks } from '@trigger.dev/sdk/v3';

interface GroupConfig {
  type: 'MAIN' | 'CS';
  company: string;
  title: string;
  registeredAt: string;
}

export async function handleCSGroup(ctx: Context, config: GroupConfig) {
  if (!ctx.message || !('text' in ctx.message)) return;

  const message = ctx.message.text;
  const userId = ctx.from!.id;
  const chatId = ctx.chat.id;

  // Extract order ID (supports multiple formats)
  const orderId = extractOrderId(message);

  if (!orderId) {
    // Not an order query, ignore
    return;
  }

  console.log(`📦 CS Group (${config.company}) - Order: ${orderId}`);

  try {
    await ctx.sendChatAction('typing');
    await ctx.reply('🔍 Checking order, please wait...');

    // Trigger Trigger.dev Job
    const handle = await tasks.trigger('check-order', {
      orderId,
      userId,
      chatId,
      messageId: ctx.message.message_id,
      company: config.company,
    });

    // Wait for result
    const result = await handle.waitFor();

    if (result.ok) {
      if (result.output.type === 'auto-reply') {
        // Auto-reply
        await ctx.reply(result.output.message, {
          reply_to_message_id: ctx.message.message_id,
        });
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
          company: config.company,
        });
      }
    }
  } catch (error) {
    console.error('CS Group Error:', error);
    await ctx.reply('❌ Error occurred while checking order, please try again later.');
  }
}

// Extract order ID
function extractOrderId(message: string): string | null {
  // Supported formats: ORDER123, #ORDER123, Order ID: ORDER123, ORDER-123
  const patterns = [
    /ORDER[-_]?([A-Z0-9]+)/i,
    /#([A-Z0-9]+)/,
    /order[-\s]*(id|number|no)[:：\s]+([A-Z0-9]+)/i,
    /^([A-Z0-9]{6,})$/i, // Pure order number
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return match[match.length - 1].toUpperCase();
    }
  }

  return null;
}
```

#### **Step 4.2: Create checkOrder Job**

```typescript
// src/trigger/jobs/checkOrder.ts
import { task } from '@trigger.dev/sdk/v3';

export const checkOrder = task({
  id: 'check-order',
  run: async (payload: {
    orderId: string;
    userId: number;
    chatId: number;
    messageId: number;
    company: string;
  }) => {
    console.log(`🔍 Checking order: ${payload.orderId} for ${payload.company}`);

    // TODO: Implement actual Anchorbrowser scraping
    // For now, mock implementation
    const orderStatus = await checkOrderSystem(payload.orderId);

    console.log(`Order status:`, orderStatus);

    // Check if order is normal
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
        message: `⚠️ Order #${payload.orderId} status abnormal`,
      };
    }
  },
});

// Mock order checking (TODO: Replace with Anchorbrowser)
async function checkOrderSystem(orderId: string) {
  // Simulate API call or web scraping
  return {
    orderId,
    status: 'pending',
    amount: '$199.99',
    paymentStatus: 'processing',
  };
}
```

**Deliverables:**
- [ ] CS Group handler implemented
- [ ] Order ID extraction working
- [ ] checkOrder Job created
- [ ] Auto-reply for normal orders

---

### **Phase 5: Manual Approval Jobs** 👨‍💼

**Goal**: Implement human approval for both settlement and abnormal orders

#### **Step 5.1: Settlement Approval Job**

```typescript
// src/trigger/jobs/settlementApproval.ts
import { task, wait } from '@trigger.dev/sdk/v3';
import { bot } from '../../telegram/bot.js';

const STAFF_GROUP_ID = process.env.STAFF_GROUP_ID!;

export const settlementApproval = task({
  id: 'settlement-approval',
  maxDuration: 600, // 10 minutes timeout
  run: async (payload: {
    userId: number;
    chatId: number;
    messageId: number;
    message: string;
    company: string;
    requestType: string;
  }) => {
    console.log(`🔔 Settlement approval for ${payload.company}`);

    // Step 1: Create wait token
    const token = await wait.createToken({ timeout: '10m' });

    // Step 2: Send to Staff Group with Inline Button
    await bot.telegram.sendMessage(
      STAFF_GROUP_ID,
      `🔔 *Settlement Request*\n\n` +
        `Company: ${payload.company}\n` +
        `User ID: ${payload.userId}\n` +
        `Message: ${payload.message}\n\n` +
        `Token: \`${token.id.slice(0, 12)}\``,
      {
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [[
            { text: '✅ Approve', callback_data: `approve_${token.id}` },
            { text: '❌ Reject', callback_data: `reject_${token.id}` }
          ]]
        }
      }
    );

    // Step 3: Wait for staff decision
    const result = await wait.forToken<{
      action: 'approve' | 'reject';
      staffName: string;
    }>(token.id);

    if (!result.ok) {
      // Timeout
      await bot.telegram.sendMessage(
        payload.chatId,
        '⏰ Sorry, your settlement request timed out, please contact customer service.',
        { reply_to_message_id: payload.messageId }
      );
      return { status: 'timeout' };
    }

    // Step 4: Reply to customer
    if (result.output.action === 'approve') {
      await bot.telegram.sendMessage(
        payload.chatId,
        `✅ Settlement request approved by staff @${result.output.staffName}`,
        { reply_to_message_id: payload.messageId }
      );
    } else {
      await bot.telegram.sendMessage(
        payload.chatId,
        `❌ Settlement request rejected. Please contact customer service.`,
        { reply_to_message_id: payload.messageId }
      );
    }

    return {
      status: 'completed',
      action: result.output.action,
      staffName: result.output.staffName,
    };
  },
});
```

#### **Step 5.2: Human Approval Job (Abnormal Orders)**

```typescript
// src/trigger/jobs/humanApproval.ts
import { task, wait } from '@trigger.dev/sdk/v3';
import { bot } from '../../telegram/bot.js';

const STAFF_GROUP_ID = process.env.STAFF_GROUP_ID!;

export const humanApproval = task({
  id: 'human-approval',
  maxDuration: 600, // 10 minutes timeout
  run: async (payload: {
    orderId: string;
    userId: number;
    chatId: number;
    messageId: number;
    company: string;
    orderStatus: {
      orderId: string;
      status: string;
      amount: string;
      paymentStatus: string;
    };
  }) => {
    console.log(`👨‍💼 Order ${payload.orderId} needs approval for ${payload.company}`);

    // Step 1: Create wait token
    const token = await wait.createToken({ timeout: '10m' });

    // Step 2: Send message to staff group with Inline Button
    await bot.telegram.sendMessage(
      STAFF_GROUP_ID,
      `⚠️ *Order Abnormal - Needs Review*\n\n` +
        `Company: ${payload.company}\n` +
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
            [{ text: '✅ Approve - Tell customer normal', callback_data: `approve_${token.id}` }],
            [{ text: '❌ Reject - Order has issue', callback_data: `reject_${token.id}` }],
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
        { reply_to_message_id: payload.messageId }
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
        { reply_to_message_id: payload.messageId }
      );
    } else {
      await bot.telegram.sendMessage(
        payload.chatId,
        `❌ Order #${payload.orderId} confirmed abnormal\n\n` +
          `Your order has issues, please contact customer service.\n` +
          `Status: ${payload.orderStatus.status}\n` +
          `Payment: ${payload.orderStatus.paymentStatus}`,
        { reply_to_message_id: payload.messageId }
      );
    }

    return {
      status: 'completed',
      action: result.output.action,
      staffName: result.output.staffName,
    };
  },
});
```

#### **Step 5.3: Export All Jobs**

```typescript
// src/trigger/index.ts
export * from './jobs/checkOrder.js';
export * from './jobs/humanApproval.js';
export * from './jobs/settlementApproval.js';
```

**Deliverables:**
- [ ] Settlement approval job working
- [ ] Human approval job working
- [ ] Inline buttons functional
- [ ] Wait Token mechanism tested

---

### **Phase 6: Complete Testing Flow** ✅

**Test Setup:**
1. Create 3 test groups
2. Register them: `/setup main Test Co`, `/setup cs Test Co`
3. Test all scenarios

**Test Scenario 1: Main Group AI Answer**
1. Send in Main Group: "What payment methods do you support?"
2. Expected: Bot auto-replies with AI

**Test Scenario 1b: Main Group Settlement**
1. Send in Main Group: "I need settlement for last month"
2. Expected:
   - Bot replies "⏳ Settlement request detected..."
   - Staff group receives Inline Button
   - Staff clicks → Customer receives reply

**Test Scenario 2: CS Group Normal Order**
1. Send in CS Group: "ORDER12345"
2. Expected:
   - Bot replies "🔍 Checking order..."
   - Order normal → Auto-reply with order status

**Test Scenario 3: CS Group Abnormal Order**
1. Send in CS Group: "ORDER99999" (abnormal order)
2. Expected:
   - Bot replies "⏳ Order status abnormal..."
   - Staff group receives Inline Button
   - Staff clicks → Customer receives reply

**Deliverables:**
- [ ] All test scenarios passed
- [ ] Multi-company routing working
- [ ] Error handling completed
- [ ] Logging complete

---

## 📝 Complete Project Structure

```
telegram-cs-bot/
├── src/
│   ├── telegram/
│   │   ├── bot.ts                       # Bot with /setup command + dynamic routing
│   │   └── handlers/
│   │       ├── mainGroup.ts             # AI + Settlement detection
│   │       └── csGroup.ts               # Order checking
│   ├── trigger/
│   │   ├── jobs/
│   │   │   ├── checkOrder.ts            # Order checking job
│   │   │   ├── humanApproval.ts         # Abnormal order approval
│   │   │   └── settlementApproval.ts    # Settlement approval
│   │   └── index.ts                     # Export all jobs
│   ├── ai/
│   │   └── agent.ts                     # OpenAI GPT-4o
│   ├── config/
│   │   └── manager.ts                   # Config management
│   └── utils/
│       └── telegram.ts                  # Telegram utilities
├── config/
│   └── groups.json                      # Auto-generated group configs
├── trigger.config.ts                    # Trigger.dev config
├── package.json
├── tsconfig.json
└── .env
```

---

## 🚀 Deployment and Execution

### **Local Development**

```bash
# Start Telegram Bot
npm run dev

# Start Trigger.dev Dev Server (in another terminal)
pnpm dlx trigger.dev@latest dev
```

### **Production Deployment**

```bash
# Deploy Trigger.dev Jobs
pnpm dlx trigger.dev@latest deploy

# Run Telegram Bot (using PM2)
pm2 start dist/telegram/bot.js --name telegram-cs-bot
```

---

## 📋 Implementation Checklist

### **Phase 0: Configuration System** 🗂️
- [ ] Create config manager
- [ ] Test load/save config
- [ ] Test group registration

### **Phase 1: Project Initialization** ⚙️
- [ ] Create project and install dependencies
- [ ] Configure TypeScript
- [ ] Configure environment variables (.env)
- [ ] Initialize Trigger.dev

### **Phase 2: Dynamic Bot** 🤖
- [ ] Implement `/setup` command
- [ ] Implement `/companies` command
- [ ] Implement dynamic routing
- [ ] Test group registration

### **Phase 3: Main Group** 🧠
- [ ] Implement AI auto-answer
- [ ] Implement settlement keyword detection
- [ ] Test both scenarios

### **Phase 4: CS Group** 📦
- [ ] Implement order checking
- [ ] Test normal orders
- [ ] Test abnormal orders

### **Phase 5: Approval Jobs** 👨‍💼
- [ ] Implement settlement approval job
- [ ] Implement human approval job
- [ ] Test Inline buttons
- [ ] Test Wait Token mechanism

### **Phase 6: Complete Testing** ✅
- [ ] Test with multiple companies
- [ ] Test all scenarios end-to-end
- [ ] Test error handling
- [ ] Test timeout handling

---

## 🎯 Usage Guide

### **For Admins: Setting Up New Company**

```
1. Create 2 Telegram groups:
   - "[Company Name] Main"
   - "[Company Name] CS"

2. Add bot to both groups

3. In Main Group, admin runs:
   /setup main Company Name

4. In CS Group, admin runs:
   /setup cs Company Name

5. Done! Bot starts working immediately
```

### **For Users: Daily Operations**

**In Main Group:**
- Ask business questions → AI answers
- Mention "settlement" → Staff reviews

**In CS Group:**
- Send order ID → Bot checks status
- Abnormal orders → Staff reviews

**In Staff Group:**
- Click ✅ Approve or ❌ Reject
- Customer receives reply automatically

---

## 📊 Key Technical Points

### **1. Dynamic Configuration**
- Groups self-register with `/setup` command
- Config stored in JSON file
- No hard-coded group IDs

### **2. Settlement Detection**
- Keyword: "settlement" (case-insensitive)
- Triggers separate approval workflow
- Prevents AI from answering settlement requests

### **3. Multi-Company Support**
- Each group linked to company name
- Staff sees company name in approval messages
- Unlimited companies supported

### **4. Wait Token Mechanism**
- `wait.createToken()` - Create wait token
- `wait.forToken()` - Wait for staff action
- `completeToken()` - Complete token (when staff clicks button)

### **5. Inline Button**
- Use `reply_markup.inline_keyboard`
- `callback_data` passes token ID
- `callback_query` handles click events

---

## 📝 Change Log

| Date | Phase | Status |
|------|-------|--------|
| 2025-11-23 | Planning | 🎯 **Updated for Multi-Company Architecture** |
| 2025-11-23 | Phase 0-1 | ✅ **Completed** |
| 2025-11-23 | Phase 2-5 | ✅ **Completed** |
| Pending | Phase 6 | Testing |

---

**Status**: 📋 Multi-Company Architecture Ready → Testing Phase

**Next Step**: Test `/setup` command and multi-company routing

**Ready for 100+ companies!** 🚀
