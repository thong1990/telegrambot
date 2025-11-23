# 多知识库系统使用指南 / Multi Knowledge Base Guide

## 📋 概述 / Overview

现在机器人支持**智能知识库选择**，根据群名称自动加载相应的知识库：

- **业务群** → 加载 `business-knowledge.md`
- **IT群** → 加载 `it-knowledge.md`
- **未知群** → 加载两个文件（全能模式）

---

## 🎯 工作原理 / How It Works

### 自动检测逻辑

**IT群检测关键词**:
```
'it', 'tech', 'technical', '技术', '系统', 'system'
```

**业务群检测关键词**:
```
'main', 'cs', 'business', '主群', '客服', '业务'
```

### 示例

| 群名称 | 检测结果 | 加载知识库 |
|--------|---------|-----------|
| "ABC公司 - Main Group" | ✅ Business | business-knowledge.md |
| "ABC公司 - CS客服" | ✅ Business | business-knowledge.md |
| "ABC公司 - IT Support" | ✅ IT | it-knowledge.md |
| "ABC公司 - 技术支持" | ✅ IT | it-knowledge.md |
| "ABC公司 - System Team" | ✅ IT | it-knowledge.md |
| "ABC公司 - 通用群" | ⚪ Both | 两个文件都加载 |

---

## 📁 文件结构

```
telegram-cs-bot/
├── config/
│   ├── business-knowledge.md    # 业务知识库
│   └── it-knowledge.md          # IT知识库
└── src/
    └── ai/
        └── agent.ts             # 智能路由逻辑
```

---

## ✏️ 如何使用

### 步骤1: 编辑业务知识库

```bash
vim config/business-knowledge.md
```

**内容示例**:
```markdown
### 结算相关

**Q: 结算周期是多久？**
A: 我们的结算周期是每月15号和30号...

**Q: 最低结算金额？**
A: 最低结算金额为1000元人民币...
```

### 步骤2: 编辑IT知识库

```bash
vim config/it-knowledge.md
```

**内容示例**:
```markdown
### 系统登录

**Q: 如何登录系统？**
A:
1. 访问 https://your-system.com
2. 使用公司邮箱作为用户名...

**Q: 忘记密码怎么办？**
A: 点击"忘记密码"，系统会发送重置链接...
```

### 步骤3: 保存并测试

**无需重启机器人！** 文件会自动热加载。

---

## 🧪 测试场景

### 场景1: 业务群测试

**群名称**: "ABC公司 - Main Group"

```
用户问: "结算周期是多久？"
AI回答: "我们的结算周期是每月15号和30号..." ✅
来源: business-knowledge.md

用户问: "如何登录系统？"
AI回答: "抱歉，这是业务群，IT问题请在IT支持群询问" ✅
```

### 场景2: IT群测试

**群名称**: "ABC公司 - IT Support"

```
用户问: "如何登录系统？"
AI回答: "访问 https://your-system.com，使用公司邮箱..." ✅
来源: it-knowledge.md

用户问: "结算周期是多久？"
AI回答: "这是IT支持群，业务问题请在主群询问" ✅
```

### 场景3: 通用群测试

**群名称**: "ABC公司 - 通用讨论群"

```
用户问: "结算周期是多久？"
AI回答: "我们的结算周期是每月15号和30号..." ✅
来源: business-knowledge.md

用户问: "如何登录系统？"
AI回答: "访问 https://your-system.com..." ✅
来源: it-knowledge.md

✨ 全能模式：可以回答所有类型的问题！
```

---

## 🎨 命名建议

为了让自动检测更准确，建议按以下方式命名群组：

### ✅ 推荐的命名

**业务群**:
- "公司名 - Main Group"
- "公司名 - CS客服"
- "公司名 - Business Support"
- "公司名 - 主群"
- "公司名 - 业务支持"

**IT群**:
- "公司名 - IT Support"
- "公司名 - Tech Team"
- "公司名 - 技术支持"
- "公司名 - 系统支持"
- "公司名 - Technical Support"

**通用群**:
- "公司名 - General"
- "公司名 - 通用群"
- "公司名 - All Staff"

---

## 🔧 高级配置

### 自定义检测关键词

如果需要添加其他关键词，编辑 `src/ai/agent.ts`:

```typescript
// IT group keywords
const itKeywords = ['it', 'tech', 'technical', '技术', '系统', 'system',
                    'dev', 'developer', '开发'];  // 添加新关键词

// Business group keywords
const businessKeywords = ['main', 'cs', 'business', '主群', '客服', '业务',
                          'sales', '销售'];  // 添加新关键词
```

保存后重启机器人。

---

## 📊 日志监控

机器人会在控制台输出检测日志：

```bash
✅ BUSINESS knowledge loaded/reloaded
🤖 AI handling message from User 123456 in group: ABC公司 - Main Group
```

```bash
✅ IT knowledge loaded/reloaded
🤖 AI handling message from User 123456 in group: ABC公司 - IT Support
```

**监控要点**:
- 确认加载了正确的知识库
- 检查群名称识别是否准确
- 验证AI使用了对应的知识库

---

## 🚀 性能优化

### Hot Reload 机制

系统使用**智能缓存**:
- 只有文件被修改时才重新加载
- 每次AI回答前检查文件时间戳
- 独立缓存两个知识库

### 内存优化

```typescript
// 缓存结构
const knowledgeCache = {
  business: { content: '', lastModified: 0 },
  it: { content: '', lastModified: 0 },
};
```

- ✅ 避免重复读取文件
- ✅ 减少I/O操作
- ✅ 提高响应速度

---

## ⚠️ 常见问题

### Q1: AI加载了错误的知识库？

**原因**: 群名称不包含检测关键词

**解决方案**:
1. 重命名群组包含关键词（推荐）
2. 或在 `agent.ts` 添加自定义关键词
3. 或使用通用群名称（加载所有知识库）

### Q2: 修改知识库后没生效？

**检查步骤**:
1. 确认文件已保存
2. 在Telegram发送新消息触发AI
3. 查看日志是否有 "loaded/reloaded"

**强制重载**:
```bash
# 方法1: 触摸文件更新时间戳
touch config/business-knowledge.md

# 方法2: 重启机器人
npm run dev
```

### Q3: 想让某个群同时使用两个知识库？

**方案1**: 使用不包含检测关键词的群名称
```
"ABC公司 - 综合支持群"  → 自动加载两个库
```

**方案2**: 手动合并两个文件（不推荐）
```bash
cat config/business-knowledge.md config/it-knowledge.md > config/combined.md
```

### Q4: 如何查看当前加载了哪个知识库？

**查看日志**:
```bash
npm run dev

# 观察输出
✅ BUSINESS knowledge loaded/reloaded
✅ IT knowledge loaded/reloaded
```

**代码调试**:
在 `agent.ts` 添加日志:
```typescript
console.log(`📚 Loading knowledge type: ${groupType} for group: ${groupTitle}`);
```

---

## 🎓 最佳实践

### 1. 知识库内容组织

**业务知识库** (`business-knowledge.md`):
- ✅ 结算和付款
- ✅ 订单管理
- ✅ 产品和服务
- ✅ 退换货政策
- ✅ 联系方式

**IT知识库** (`it-knowledge.md`):
- ✅ 系统登录
- ✅ 密码重置
- ✅ 常见错误
- ✅ 浏览器兼容性
- ✅ 技术培训

### 2. 内容维护

- 📅 **每周检查**: 查看AI无法回答的问题
- 📝 **每月更新**: 根据实际问题更新QA
- 🔍 **季度审核**: 删除过时信息
- 📊 **记录日志**: 在文件末尾记录更新历史

### 3. 团队协作

**建议流程**:
1. **业务团队** 维护 `business-knowledge.md`
2. **IT团队** 维护 `it-knowledge.md`
3. **定期同步**: 每月团队会议对齐内容
4. **版本控制**: 使用Git追踪变更

---

## 📈 效果监控

### KPI指标

| 指标 | 目标 | 监控方法 |
|-----|------|---------|
| AI回答准确率 | >90% | 用户反馈 |
| 响应时间 | <3秒 | 日志分析 |
| 知识库覆盖率 | >80%常见问题 | 问题收集 |
| 人工介入率 | <20% | 工单统计 |

### 改进循环

```
收集问题 → 分析gaps → 更新知识库 → 测试验证 → 监控效果 → 收集问题...
```

---

## 🔗 相关文档

- [业务知识库使用指南](./BUSINESS_KNOWLEDGE_GUIDE.md)
- [主README](../README.md)
- [实施计划](../telegram-cs-bot-implementation-plan.md)

---

## 💡 快速开始检查清单

新用户设置检查：

- [ ] 创建了两个知识库文件
- [ ] 业务知识库添加了5-10个常见问题
- [ ] IT知识库添加了5-10个常见问题
- [ ] 群名称包含了检测关键词
- [ ] 启动机器人查看日志确认加载成功
- [ ] 在每个群测试对应类型的问题
- [ ] 验证热加载功能（修改文件后立即生效）
- [ ] 设置定期更新提醒

---

**最后更新**: 2024-11-23
**版本**: 1.0
