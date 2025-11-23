# Business Knowledge Guide

## 📋 Overview

This guide explains how to configure the AI customer service bot to understand your business and answer vendor questions.

---

## ✅ Implementation Complete

**What's Working Now:**

✅ **Zero Configuration** - Add bot to any Telegram group and it works immediately
✅ **Smart Routing** - Automatically detects settlement, orders, and general questions
✅ **Business Knowledge** - AI understands your company information from config file
✅ **Hot Reload** - Update business knowledge without restarting the bot
✅ **Multi-Language** - Answers in the same language as the question (Chinese/English/etc.)

---

## 🎯 How AI Understands Similar Questions

### ✨ Natural Language Understanding

**Good News**: GPT-4o doesn't need exact wording! It understands the **intent** behind questions.

### Example: Settlement Questions

If you write in `config/business-knowledge.md`:

```markdown
Q: 结算周期是多久？
A: 我们的结算周期是每月15号和30号，付款会在结算日后3-5个工作日到账。
```

**AI can answer ALL these variations:**

| User Question | AI Understanding |
|--------------|------------------|
| "多久可以结算？" | ✅ Settlement timing |
| "结算要等多长时间？" | ✅ Settlement timing |
| "什么时候付款？" | ✅ Payment timing |
| "几天到账？" | ✅ Money arrival time |
| "settlement period?" | ✅ Settlement timing (English) |
| "when will I get paid?" | ✅ Payment timing (English) |
| "钱什么时候会打给我？" | ✅ Payment arrival |
| "结算日期是哪天？" | ✅ Settlement date |

**One QA entry handles ~10+ question variations!**

### Why This Works

1. **Semantic Understanding**: GPT-4o understands meaning, not just keywords
2. **Context Awareness**: Recognizes related concepts (settlement = payment = money arrival)
3. **Language Flexibility**: Works across Chinese, English, and mixed languages
4. **Variation Handling**: Understands formal, casual, and abbreviated questions

---

## 📝 How to Update Business Knowledge

### Step 1: Edit the Config File

File location: `/config/business-knowledge.md`

```bash
# Open the file
vim config/business-knowledge.md
# or
nano config/business-knowledge.md
```

### Step 2: Add Your Company Information

Replace the template content with your actual business information:

```markdown
## 公司信息 / Company Information

**公司名称 / Company Name**: 您的实际公司名称

**业务范围 / Business Scope**: 跨境电商、B2B批发、物流服务等

**联系方式 / Contact**:
- Email: your-real-email@example.com
- 电话 / Phone: +86 xxx xxxx xxxx
- 工作时间 / Business Hours: 周一至周五 9:00-18:00
```

### Step 3: Add Common Questions & Answers

```markdown
### 结算相关 / Settlement

**Q: 结算周期是多久？**
A: 我们的结算周期是每月15号和30号，付款会在结算日后3-5个工作日到账。

**Q: 最低结算金额是多少？**
A: 最低结算金额为1000元人民币。
```

### Step 4: Save the File

**Important**: No need to restart the bot! The AI automatically reloads the file when it detects changes.

---

## 🔥 Hot Reload Feature

### How It Works

The AI checks if `business-knowledge.md` has been modified before each response:

1. User asks a question
2. AI checks file modification time
3. If file changed → Reload content automatically
4. Use updated knowledge to answer

### Benefits

✅ **Zero Downtime** - Update knowledge without restarting bot
✅ **Instant Updates** - Changes take effect on next question
✅ **Safe Updates** - Bot continues working even if file has errors
✅ **Performance** - Only reloads when file actually changes

### Testing Hot Reload

```bash
# 1. Start the bot
npm run dev

# 2. In another terminal, edit the knowledge file
vim config/business-knowledge.md

# 3. Ask a question in Telegram - AI uses NEW content immediately!
```

---

## 📖 Writing Effective QA Entries

### Best Practices

#### ✅ DO

**Write Natural Questions**
```markdown
Q: 结算周期是多久？
A: 我们的结算周期是每月15号和30号...
```

**Provide Complete Answers**
```markdown
Q: 如何申请退款？
A: 退款流程：
1. 在订单群发送订单号
2. 说明退款原因
3. 客服会在24小时内处理
4. 退款将在3-5个工作日到账
```

**Include Both Languages**
```markdown
Q: 产品质保期多久？/ What's the warranty period?
A:
- 电子产品：12个月
- 配件：6个月

Electronics: 12 months, Accessories: 6 months
```

#### ❌ DON'T

**Don't Use Keywords Only**
```markdown
❌ Q: 结算
❌ A: 15号和30号
```

**Don't Write Too Technical**
```markdown
❌ Q: SETTLEMENT_CYCLE
❌ A: See table in section 4.2.1
```

**Don't Skip Context**
```markdown
❌ Q: 多久？
❌ A: 3-5天
```

### QA Template

```markdown
**Q: [Natural question in Chinese and/or English]**

A: [Complete answer with details]

[Additional context if needed]
- Bullet point 1
- Bullet point 2

[English translation if question was Chinese-only]
```

---

## 🎨 Content Structure

### Recommended Sections

1. **公司信息** - Company basics (name, scope, contact)
2. **结算相关** - Settlement and payment
3. **订单相关** - Order processing and status
4. **产品相关** - Products and services
5. **退换货** - Returns and exchanges
6. **技术支持** - Technical support
7. **特殊说明** - Special notes and policies

### Section Example

```markdown
### 订单相关 / Orders

**Q: 订单处理需要多久？/ How long does order processing take?**

A:
- 正常订单：24小时内处理
- 定制订单：3-5个工作日
- 大批量订单：5-7个工作日

Processing time:
- Standard orders: Within 24 hours
- Custom orders: 3-5 business days
- Bulk orders: 5-7 business days

---

**Q: 如何查询订单状态？/ How to check order status?**

A: 直接在群里发送订单号（例如：ORDER-12345 或 #12345），我会立即为您查询。

Simply send your order ID in the group (e.g., ORDER-12345 or #12345), and I'll check it immediately.
```

---

## 🧪 Testing Your Knowledge Base

### Test Checklist

After updating the business knowledge file:

- [ ] Ask exact questions from the QA
- [ ] Ask similar questions with different wording
- [ ] Ask in different languages (Chinese/English)
- [ ] Ask casual variations ("几天到账？" vs "结算周期？")
- [ ] Test with typos and abbreviations
- [ ] Verify AI uses YOUR company information

### Example Test Conversation

```
User: 多久结算？
AI: 我们的结算周期是每月15号和30号，付款会在结算日后3-5个工作日到账。✅

User: when will I get paid?
AI: Settlement occurs on the 15th and 30th of each month... ✅

User: 几天到账
AI: 付款会在结算日后3-5个工作日到账。✅
```

---

## 🚀 Advanced Usage

### Multiple Companies

If you manage multiple companies with different policies:

**Option 1: Conditional Answers**
```markdown
Q: 结算周期是多久？
A:
- 公司A客户：每周结算
- 公司B客户：每月15号和30号结算
- 公司C客户：每月末结算
```

**Option 2: Company-Specific Files** (future enhancement)
```markdown
config/
  ├── business-knowledge-companyA.md
  ├── business-knowledge-companyB.md
  └── business-knowledge-companyC.md
```

### Dynamic Information

For information that changes frequently (like promotions):

```markdown
### 当前活动 / Current Promotions

**Q: 有什么优惠活动？**
A:
🎉 当前活动（截止2024年1月31日）：
- 新客户首单8折
- 单笔订单满1000元包邮
- 推荐新客户奖励100元

📅 记得更新截止日期！
```

### Fallback to Human

For complex cases, guide users to human support:

```markdown
**Q: 特殊情况怎么处理？**
A: 如遇特殊情况，请：

1. **订单问题** - 在群里发送订单号，系统会自动查询
2. **结算问题** - 在群里输入"settlement"，客服会处理
3. **紧急问题** - 联系客服专线：+86 xxx xxxx
```

---

## 🛠️ Troubleshooting

### Problem: AI not using business knowledge

**Check:**
1. File exists at `config/business-knowledge.md`
2. File has correct permissions (readable)
3. Check bot logs for "✅ Business knowledge loaded"

**Solution:**
```bash
# Check file exists
ls -la config/business-knowledge.md

# Check bot logs
npm run dev
# Look for: ✅ Business knowledge loaded/reloaded
```

### Problem: AI gives wrong answers

**Check:**
1. Is the QA entry clear and complete?
2. Is the answer up-to-date?
3. Is there contradicting information?

**Solution:**
- Rewrite QA to be more specific
- Remove outdated information
- Keep ONE clear answer per question

### Problem: AI says "I don't know"

**Cause:** Question not covered in knowledge base

**Solution:**
1. Add missing QA to `business-knowledge.md`
2. Save file
3. Ask again - AI will use new knowledge!

---

## 📊 Monitoring

### Success Indicators

✅ **AI responds correctly** to business questions
✅ **Vendors get answers** without human intervention
✅ **Response time** < 3 seconds
✅ **Fewer escalations** to human staff

### What to Monitor

- Questions AI couldn't answer → Add to knowledge base
- Repeated questions → Improve existing answers
- Wrong answers → Update/clarify QA entries

---

## 🎓 Quick Start Checklist

For new users:

- [ ] Copy `config/business-knowledge.md` template
- [ ] Replace company information with yours
- [ ] Add 5-10 most common questions
- [ ] Start the bot: `npm run dev`
- [ ] Test with actual vendor questions
- [ ] Iterate: Add more QA based on what vendors ask
- [ ] Monitor and improve weekly

---

## 🔗 Related Documentation

- [Main README](../README.md) - Bot setup and deployment
- [.env.example](../.env.example) - Environment configuration
- [Implementation Plan](../telegram-cs-bot-implementation-plan.md) - Technical architecture

---

## 💡 Tips

1. **Start Small** - Begin with 10-15 most common questions
2. **Iterate Often** - Add new QA weekly based on actual questions
3. **Keep It Updated** - Review monthly for outdated information
4. **Use Real Language** - Write QA in the way vendors actually ask
5. **Test Variations** - Verify AI handles different phrasings
6. **Monitor Logs** - Check what questions AI struggles with
7. **Get Feedback** - Ask vendors if answers are helpful

---

**Last Updated**: 2024-11-23
**File Version**: 1.0
