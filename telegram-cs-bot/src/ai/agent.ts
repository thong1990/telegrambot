import OpenAI from 'openai';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Load environment variables
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Get current directory for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Knowledge cache with hot-reload support
const knowledgeCache = {
  business: { content: '', lastModified: 0 },
  it: { content: '', lastModified: 0 },
};

/**
 * Detect group type from group title
 * @param groupTitle - Telegram group title
 * @returns 'business' | 'it' | 'both'
 */
export function detectGroupType(groupTitle: string): 'business' | 'it' | 'both' {
  const titleLower = groupTitle.toLowerCase();

  // IT group keywords
  const itKeywords = ['it', 'tech', 'technical', '技术', '系统', 'system'];
  const isITGroup = itKeywords.some((keyword) => titleLower.includes(keyword));

  if (isITGroup) {
    return 'it';
  }

  // Business group keywords (Main, CS, 主群, 客服)
  const businessKeywords = ['main', 'cs', 'business', '主群', '客服', '业务'];
  const isBusinessGroup = businessKeywords.some((keyword) => titleLower.includes(keyword));

  if (isBusinessGroup) {
    return 'business';
  }

  // Unknown group type - load both knowledge bases
  return 'both';
}

/**
 * Load knowledge base from config file with hot-reload
 * @param type - 'business' | 'it' | 'both'
 * @returns Knowledge base content
 */
function loadKnowledge(type: 'business' | 'it' | 'both'): string {
  const configDir = path.join(__dirname, '../../config');

  try {
    if (type === 'both') {
      // Load both knowledge bases
      const businessContent = loadSingleKnowledge('business', configDir);
      const itContent = loadSingleKnowledge('it', configDir);
      return `${businessContent}\n\n${itContent}`;
    }

    return loadSingleKnowledge(type, configDir);
  } catch (error) {
    console.error('❌ Error loading knowledge:', error);
    return '';
  }
}

/**
 * Load a single knowledge base file with hot-reload
 */
function loadSingleKnowledge(type: 'business' | 'it', configDir: string): string {
  const filename = type === 'business' ? 'business-knowledge.md' : 'it-knowledge.md';
  const configPath = path.join(configDir, filename);

  try {
    // Check if file exists
    if (!fs.existsSync(configPath)) {
      console.warn(`⚠️ ${type} knowledge file not found:`, configPath);
      return '';
    }

    // Check file modification time
    const stats = fs.statSync(configPath);
    const currentModified = stats.mtimeMs;

    // Hot-reload: Only reload if file changed
    if (currentModified > knowledgeCache[type].lastModified || !knowledgeCache[type].content) {
      knowledgeCache[type].content = fs.readFileSync(configPath, 'utf-8');
      knowledgeCache[type].lastModified = currentModified;
      console.log(`✅ ${type.toUpperCase()} knowledge loaded/reloaded`);
    }

    return knowledgeCache[type].content;
  } catch (error) {
    console.error(`❌ Error loading ${type} knowledge:`, error);
    return '';
  }
}

/**
 * Get AI response for customer service questions
 * Uses OpenAI GPT-4o with professional customer service prompt + knowledge base
 * @param message - User's question
 * @param groupTitle - Telegram group title (optional, for auto-detection)
 * @returns AI response
 */
export async function getAIResponse(message: string, groupTitle?: string): Promise<string> {
  try {
    // Detect group type and load appropriate knowledge base
    const groupType = groupTitle ? detectGroupType(groupTitle) : 'both';
    const knowledge = loadKnowledge(groupType);

    // Build context-aware system prompt
    let contextHint = '';
    if (groupType === 'business') {
      contextHint = '- Focus on business questions (orders, settlement, products, services)';
    } else if (groupType === 'it') {
      contextHint = '- Focus on IT/technical questions (system, login, errors, troubleshooting)';
    } else {
      contextHint = '- Answer both business and IT/technical questions';
    }

    // Build system prompt with knowledge base
    const systemPrompt = `You are a professional customer service assistant.

Your responsibilities:
${contextHint}
- Use the company knowledge base below to answer questions
- Maintain professional and friendly tone
- Keep responses concise (under 200 words)
- Answer in the same language as the question (Chinese/English/etc.)

${knowledge ? `\n--- COMPANY KNOWLEDGE BASE ---\n${knowledge}\n--- END OF KNOWLEDGE BASE ---\n` : ''}

If you cannot answer, guide customers:
- Order issues → Send order number (e.g., ORDER-12345 or #12345) in the group
- Settlement issues → Type "settlement" to forward to staff
- IT issues → Describe the problem with screenshots if possible
- Complex issues → Contact customer service or IT support`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    return completion.choices[0]?.message.content || 'Sorry, I cannot answer this question.';
  } catch (error) {
    console.error('AI Error:', error);
    return 'Sorry, system error occurred. Please try again later.';
  }
}
