#!/usr/bin/env node
import fetch from 'node-fetch';
import dotenv from 'dotenv';
import readline from 'readline';
import path from 'path';
import { fileURLToPath } from 'url';

// 加载环境变量（必须放在最顶部）
dotenv.config();

// 配置（从.env读取，避免硬编码）
const API_KEY = process.env.AGNES_API_KEY;
const BASE_URL = 'https://apihub.agnes-ai.com/v1';

// 路径设置：确保 Skill 模块能被正确导入（解决 Windows 路径问题）
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILLS_DIR = path.join(__dirname, 'skills');

// 密钥检查（找到密钥后立即进入对话）
if (!API_KEY) {
  console.error('❌ 错误：请在 .env 文件中设置 AGNES_API_KEY');
  console.error('示例：AGNES_API_KEY=sk-your-actual-key-here');
  process.exit(1);
}

// --- 1. 上下文记忆核心：全局对话历史数组 ---
const conversationHistory = [];

// --- 2. 导入所有 Skill（模块化路径）---
import { imageTool, executeImage } from './skills/image.js';
import { videoTool, executeVideo } from './skills/video.js';
import { searchTool, executeSearch } from './skills/search.js';

// 组装所有 Skill 到可用工具列表
const availableTools = [
  imageTool,
  videoTool,
  searchTool
];

// --- 3. 核心调度器：带上下文记忆的自主决策 ---
async function askAgnes(userInput) {
  try {
    // 第一步：将当前用户输入加入对话历史
    conversationHistory.push({ role: 'user', content: userInput });

    // 第二步：向模型发送包含历史的请求（模型自动关联上下文）
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'agnes-2.0-flash',
        messages: conversationHistory, // 关键：传递完整历史对话
        tools: availableTools,
        tool_choice: 'auto'
      })
    });

    const data = await response.json();
    const message = data.choices[0].message;

    // 第三步：处理模型调用工具的场景（多轮工具交互）
    if (message.tool_calls && message.tool_calls.length > 0) {
      // 将模型的工具调用指令加入历史
      conversationHistory.push(message);

      let skillResults = [];
      for (const toolCall of message.tool_calls) {
        const functionName = toolCall.function.name;
        const functionArgs = JSON.parse(toolCall.function.arguments);
        
        // 执行 Skill 并收集结果
        const result = await executeSkill(functionName, functionArgs);
        skillResults.push(`Skill ${functionName} 执行结果: ${JSON.stringify(result)}`);
        
        // 将工具执行结果加入历史（供模型后续推理）
        conversationHistory.push({
          role: 'tool',
          content: skillResults[skillResults.length - 1],
          tool_call_id: toolCall.id
        });
      }

      // 第四步：让模型根据工具结果生成最终回复
      const finalResponse = await fetch(`${BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'agnes-2.0-flash',
          messages: conversationHistory
        })
      });

      const finalData = await finalResponse.json();
      const finalMessage = finalData.choices[0].message;
      // 将最终回复加入历史
      conversationHistory.push(finalMessage);
      return `🤖 [自主调度 Agent]\n${finalMessage.content}`;
    } else {
      // 无工具调用：直接回复并加入历史
      conversationHistory.push(message);
      return `🤖 [文本模型]\n${message.content}`;
    }
  } catch (error) {
    return `❌ 调度请求出错: ${error.message}`;
  }
}

// --- 4. Skill 执行路由器（通过路径调用对应模块）---
async function executeSkill(skillName, args) {
  try {
    switch (skillName) {
      case 'generate_image':
        return await executeImage(args);
      case 'generate_video':
        return await executeVideo(args);
      case 'web_search':
        return await executeSearch(args);
      default:
        return { error: `未知 Skill：${skillName}` };
    }
  } catch (error) {
    return { error: `Skill 执行失败：${error.message}` };
  }
}

// --- 5. 交互式对话循环（密钥通过后直接进入）---
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// 欢迎语
console.log('🤖 Agnes 自主调度 Agent 已就绪（支持上下文记忆）！');
console.log('支持能力：');
console.log('  1. 文本对话（直接输入问题，自动关联历史）');
console.log('  2. 图像生成（输入“画一张XXX”）');
console.log('  3. 视频生成（输入“生成视频XXX”）');
console.log('  4. 实时搜索（输入“查一下XXX”）');
console.log('输入 exit 退出对话\n');

// 启动对话
function startConversation() {
  rl.question('你: ', async (userInput) => {
    const trimmedInput = userInput.trim();
    
    // 退出条件
    if (trimmedInput.toLowerCase() === 'exit') {
      console.log('👋 再见！');
      rl.close();
      return;
    }

    // 调用模型并输出结果
    try {
      const response = await askAgnes(trimmedInput);
      console.log('\n' + response + '\n');
    } catch (error) {
      console.error('❌ 调用失败:', error.message + '\n');
    }

    // 继续下一轮对话
    startConversation();
  });
}

// 开始对话（密钥已通过检查，直接启动）
startConversation();