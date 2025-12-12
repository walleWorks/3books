// Background service worker
console.log('3Books background service worker loaded');

// Gemini API配置
const GEMINI_API_KEY = 'YOUR_GEMINI_API_KEY'; // 需要用户配置
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

// 缓存配置
const CACHE_CONFIG = {
  MAX_ENTRIES: 500,           // 最多缓存500条
  MAX_TEXT_LENGTH: 30,        // 只缓存30字符以内的短文本
  CACHE_DURATION: 90 * 24 * 60 * 60 * 1000, // 90天（毫秒）
  STORAGE_KEY: 'booksCache'
};

// 缓存管理器
class CacheManager {
  constructor() {
    this.cache = new Map();
    this.loadCache();
  }
  
  // 从storage加载缓存
  async loadCache() {
    try {
      const result = await chrome.storage.local.get([CACHE_CONFIG.STORAGE_KEY]);
      if (result[CACHE_CONFIG.STORAGE_KEY]) {
        const cacheData = result[CACHE_CONFIG.STORAGE_KEY];
        this.cache = new Map(Object.entries(cacheData));
        console.log(`📦 已加载 ${this.cache.size} 条缓存记录`);
        // 清理过期缓存
        this.cleanExpiredCache();
      }
    } catch (error) {
      console.error('加载缓存失败:', error);
    }
  }
  
  // 保存缓存到storage
  async saveCache() {
    try {
      const cacheData = Object.fromEntries(this.cache);
      await chrome.storage.local.set({ [CACHE_CONFIG.STORAGE_KEY]: cacheData });
    } catch (error) {
      console.error('保存缓存失败:', error);
    }
  }
  
  // 规范化缓存键
  normalizeKey(text) {
    return text.toLowerCase().trim().replace(/\s+/g, ' ');
  }
  
  // 获取缓存
  get(text) {
    const key = this.normalizeKey(text);
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }
    
    // 检查是否过期
    const now = Date.now();
    if (now - cached.timestamp > CACHE_CONFIG.CACHE_DURATION) {
      this.cache.delete(key);
      this.saveCache();
      return null;
    }
    
    // 更新最后访问时间（LRU）
    cached.lastAccess = now;
    cached.hitCount = (cached.hitCount || 0) + 1;
    this.saveCache();
    
    console.log(`💰 缓存命中: "${text}" (命中${cached.hitCount}次)`);
    return cached.data;
  }
  
  // 设置缓存
  async set(text, data) {
    // 只缓存短文本
    if (text.length > CACHE_CONFIG.MAX_TEXT_LENGTH) {
      console.log(`⏭️  文本过长(${text.length}字符)，不缓存`);
      return;
    }
    
    const key = this.normalizeKey(text);
    const now = Date.now();
    
    // LRU淘汰：如果超过最大条目数，删除最久未使用的
    if (this.cache.size >= CACHE_CONFIG.MAX_ENTRIES) {
      this.evictLRU();
    }
    
    this.cache.set(key, {
      data: data,
      timestamp: now,
      lastAccess: now,
      hitCount: 0,
      originalText: text
    });
    
    await this.saveCache();
    console.log(`💾 已缓存: "${text}" (当前缓存数: ${this.cache.size})`);
  }
  
  // LRU淘汰：删除最久未访问的条目
  evictLRU() {
    let oldestKey = null;
    let oldestTime = Date.now();
    
    for (const [key, value] of this.cache.entries()) {
      if (value.lastAccess < oldestTime) {
        oldestTime = value.lastAccess;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey);
      console.log(`🗑️  LRU淘汰: "${oldestKey}"`);
    }
  }
  
  // 清理过期缓存
  cleanExpiredCache() {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > CACHE_CONFIG.CACHE_DURATION) {
        this.cache.delete(key);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`🧹 已清理 ${cleanedCount} 条过期缓存`);
      this.saveCache();
    }
  }
  
  // 获取缓存统计
  getStats() {
    const totalHits = Array.from(this.cache.values())
      .reduce((sum, item) => sum + (item.hitCount || 0), 0);
    
    return {
      totalEntries: this.cache.size,
      totalHits: totalHits,
      maxEntries: CACHE_CONFIG.MAX_ENTRIES,
      usagePercent: Math.round((this.cache.size / CACHE_CONFIG.MAX_ENTRIES) * 100)
    };
  }
}

// 初始化缓存管理器
const cacheManager = new CacheManager();

// 使用统计
let usageStats = {
  queryCount: 0,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  lastReset: new Date().toISOString()
};

// 加载统计数据
chrome.storage.local.get(['usageStats'], (result) => {
  if (result.usageStats) {
    usageStats = result.usageStats;
    // 每月重置
    const lastReset = new Date(usageStats.lastReset);
    const now = new Date();
    if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
      usageStats = {
        queryCount: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        lastReset: now.toISOString()
      };
      chrome.storage.local.set({ usageStats });
    }
  }
});

// 跟踪使用情况
function trackUsage(inputTokens, outputTokens) {
  usageStats.queryCount++;
  usageStats.totalInputTokens += inputTokens;
  usageStats.totalOutputTokens += outputTokens;
  
  // 计算预估成本（付费层价格）
  const estimatedCost = (
    (usageStats.totalInputTokens * 0.10 / 1000000) +
    (usageStats.totalOutputTokens * 0.40 / 1000000)
  );
  
  console.log(`📊 3Books使用统计:`);
  console.log(`本月查询: ${usageStats.queryCount}次`);
  console.log(`Token消耗: ${usageStats.totalInputTokens + usageStats.totalOutputTokens}`);
  console.log(`预估成本: $${estimatedCost.toFixed(4)}`);
  
  // 保存统计数据
  chrome.storage.local.set({ usageStats });
}

// 监听来自content script和sidepanel的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'TEXT_SELECTED') {
    handleTextSelection(request.text, sender.tab.id);
    sendResponse({ received: true });
  } else if (request.type === 'MANUAL_SEARCH') {
    // 从侧边栏手动搜索
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        handleTextSelection(request.text, tabs[0].id);
      }
    });
    sendResponse({ received: true });
  } else if (request.type === 'OPEN_SIDEPANEL') {
    // 从content script请求打开侧边栏
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]) {
        try {
          await chrome.sidePanel.open({ tabId: tabs[0].id });
        } catch (err) {
          console.log('Failed to open sidepanel:', err);
        }
      }
    });
    sendResponse({ received: true });
  } else if (request.type === 'GET_CACHE_STATS') {
    // 获取缓存统计
    const stats = cacheManager.getStats();
    sendResponse({ stats: stats });
  }
  return true;
});

// 处理文本选择
async function handleTextSelection(selectedText, tabId) {
  try {
    console.log('Processing selected text:', selectedText);
    
    // 通知侧边栏开始加载
    chrome.runtime.sendMessage({
      type: 'START_LOADING',
      text: selectedText
    }).catch(err => console.log('Sidepanel not ready yet'));
    
    // 先检查缓存
    const cachedResult = cacheManager.get(selectedText);
    if (cachedResult) {
      // 缓存命中，直接返回
      chrome.runtime.sendMessage({
        type: 'BOOKS_RESULT',
        books: cachedResult,
        originalText: selectedText,
        fromCache: true
      }).catch(err => console.log('Error sending result:', err));
      return;
    }
    
    // 缓存未命中，调用Gemini API
    console.log('🔍 缓存未命中，调用Gemini API...');
    const prompt = generatePrompt(selectedText);
    const books = await queryGemini(prompt);
    
    // 保存到缓存
    await cacheManager.set(selectedText, books);
    
    // 发送结果到侧边栏
    chrome.runtime.sendMessage({
      type: 'BOOKS_RESULT',
      books: books,
      originalText: selectedText,
      fromCache: false
    }).catch(err => console.log('Error sending result:', err));
    
  } catch (error) {
    console.error('Error handling text selection:', error);
    chrome.runtime.sendMessage({
      type: 'ERROR',
      error: error.message
    }).catch(err => console.log('Error sending error:', err));
  }
}

// 生成Gemini prompt（优化版，减少token消耗）
function generatePrompt(text) {
  // 判断是否是短词语（少于20个字符）
  const isShortWord = text.length <= 20 && !text.includes('。') && !text.includes('.') && !text.includes('\n');
  
  if (isShortWord) {
    // 直接根据词语推荐书籍（优化后：~80 tokens）
    return `根据关键词"${text}"推荐3本书。\n返回JSON数组：\n[{"title":"书名","author":"作者","description":"简介"}]`;
  } else {
    // 先分析主题，再推荐书籍（优化后：~100 tokens）
    return `分析文本主题并推荐3本书：\n${text}\n\n返回JSON：\n{"theme":"主题","books":[{"title":"","author":"","description":""}]}`;
  }
}

// 调用Gemini API
async function queryGemini(prompt) {
  try {
    // 从storage获取API key
    const result = await chrome.storage.sync.get(['geminiApiKey']);
    const apiKey = result.geminiApiKey || GEMINI_API_KEY;
    
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
      throw new Error('请先配置Gemini API Key');
    }
    
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Gemini API错误: ${errorData.error?.message || response.statusText}`);
    }
    
    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text;
    
    console.log('Gemini原始响应:', text);
    
    // 记录token使用情况
    if (data.usageMetadata) {
      const inputTokens = data.usageMetadata.promptTokenCount || 0;
      const outputTokens = data.usageMetadata.candidatesTokenCount || 0;
      trackUsage(inputTokens, outputTokens);
    }
    
    // 清理文本，移除markdown代码块标记
    let cleanText = text.trim();
    cleanText = cleanText.replace(/```json\s*/g, '');
    cleanText = cleanText.replace(/```\s*/g, '');
    cleanText = cleanText.trim();
    
    // 解析JSON响应
    const jsonMatch = cleanText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error('无法找到JSON数据，原始文本:', text);
      throw new Error('无法解析Gemini返回的数据，请重试');
    }
    
    let parsedData;
    try {
      parsedData = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error('JSON解析失败:', parseError);
      console.error('尝试解析的内容:', jsonMatch[0]);
      throw new Error('JSON格式错误，请重试');
    }
    
    // 标准化返回格式
    if (Array.isArray(parsedData)) {
      return {
        theme: null,
        books: parsedData
      };
    } else {
      return {
        theme: parsedData.theme || null,
        books: parsedData.books || []
      };
    }
    
  } catch (error) {
    console.error('Gemini API调用失败:', error);
    throw error;
  }
}

// 创建右键菜单
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'search-books',
    title: '用3Books搜索书籍',
    contexts: ['selection']
  });
});

// 处理右键菜单点击
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'search-books' && info.selectionText) {
    // 右键菜单是用户手势，可以打开侧边栏
    try {
      await chrome.sidePanel.open({ tabId: tab.id });
    } catch (err) {
      console.log('Failed to open sidepanel:', err);
    }
    handleTextSelection(info.selectionText, tab.id);
  }
});

// 处理工具栏图标点击
chrome.action.onClicked.addListener(async (tab) => {
  // 点击图标打开侧边栏
  try {
    await chrome.sidePanel.open({ tabId: tab.id });
  } catch (err) {
    console.log('Failed to open sidepanel:', err);
  }
});
