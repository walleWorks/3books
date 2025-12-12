// Sidepanel JavaScript
console.log('3Books sidepanel loaded');

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  // 加载保存的API Key
  const result = await chrome.storage.sync.get(['geminiApiKey']);
  if (result.geminiApiKey) {
    document.getElementById('api-key').value = result.geminiApiKey;
    // 如果已经保存了API Key，隐藏配置区域
    document.getElementById('config-section').classList.add('hidden');
    document.getElementById('instructions').classList.remove('hidden');
  } else {
    // 如果没有API Key，显示配置区域
    document.getElementById('config-section').classList.remove('hidden');
  }
  
  // 加载使用统计
  loadUsageStats();
  
  // 加载使用统计
  loadUsageStats();
  
  // 保存API Key按钮
  document.getElementById('save-key-btn').addEventListener('click', async () => {
    const apiKey = document.getElementById('api-key').value.trim();
    if (apiKey) {
      await chrome.storage.sync.set({ geminiApiKey: apiKey });
      showToast('API Key已保存');
      // 保存后隐藏配置区域
      document.getElementById('config-section').classList.add('hidden');
      document.getElementById('instructions').classList.remove('hidden');
    }
  });
  
  // 搜索框回车事件
  document.getElementById('search-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  });
  
  // 搜索按钮点击事件
  document.getElementById('search-btn').addEventListener('click', handleSearch);
});

// 处理搜索
function handleSearch() {
  const searchText = document.getElementById('search-input').value.trim();
  if (searchText) {
    // 清空输入框
    document.getElementById('search-input').value = '';
    // 发送消息到background script
    chrome.runtime.sendMessage({
      type: 'MANUAL_SEARCH',
      text: searchText
    }).catch(err => {
      console.error('Error sending search:', err);
    });
  }
}

// 监听来自background的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Sidepanel received message:', request);
  
  if (request.type === 'START_LOADING') {
    showLoading(request.text);
  } else if (request.type === 'BOOKS_RESULT') {
    showResults(request.books, request.originalText);
  } else if (request.type === 'ERROR') {
    showError(request.error);
  }
  
  sendResponse({ received: true });
  return true;
});

// 显示加载状态
function showLoading(text) {
  hideAllSections();
  const loadingSection = document.getElementById('loading');
  loadingSection.classList.remove('hidden');
  
  const selectedTextEl = loadingSection.querySelector('.selected-text');
  if (text.length > 100) {
    selectedTextEl.textContent = `"${text.substring(0, 100)}..."`;
  } else {
    selectedTextEl.textContent = `"${text}"`;
  }
}

// 显示结果
function showResults(data, originalText) {
  hideAllSections();
  const resultSection = document.getElementById('result');
  resultSection.classList.remove('hidden');
  
  // 显示缓存命中提示
  if (data.fromCache) {
    showToast('💰 从缓存加载，节省API调用');
  }
  
  // 显示主题（如果有）
  const themeSection = document.getElementById('theme-section');
  const themeText = document.getElementById('theme-text');
  if (data.books && data.books.theme) {
    themeSection.classList.remove('hidden');
    themeText.textContent = data.books.theme;
  } else {
    themeSection.classList.add('hidden');
  }
  
  // 显示书籍列表
  const booksContainer = document.getElementById('books-container');
  booksContainer.innerHTML = '';
  
  const booksList = data.books && data.books.books ? data.books.books : data.books;
  
  if (booksList && booksList.length > 0) {
    booksList.forEach((book, index) => {
      const bookCard = createBookCard(book, index + 1);
      booksContainer.appendChild(bookCard);
    });
  } else {
    booksContainer.innerHTML = '<p class="no-results">未找到相关书籍</p>';
  }
}

// 创建书籍卡片
function createBookCard(book, index) {
  const card = document.createElement('div');
  card.className = 'book-card';
  
  card.innerHTML = `
    <div class="book-number">${index}</div>
    <div class="book-content">
      <h4 class="book-title">${escapeHtml(book.title)}</h4>
      <p class="book-author">作者: ${escapeHtml(book.author)}</p>
      <p class="book-description">${escapeHtml(book.description)}</p>
      <div class="book-actions">
        <button class="action-btn" data-platform="douban" data-title="${escapeHtml(book.title)}" data-author="${escapeHtml(book.author)}" title="豆瓣读书">
          📚 豆瓣
        </button>
        <button class="action-btn" data-platform="google" data-title="${escapeHtml(book.title)}" data-author="${escapeHtml(book.author)}" title="Google搜索">
          🔍 Google
        </button>
        <button class="action-btn" data-platform="amazon" data-title="${escapeHtml(book.title)}" data-author="${escapeHtml(book.author)}" title="Amazon">
          📖 Amazon
        </button>
        <button class="action-btn" data-platform="archive" data-title="${escapeHtml(book.title)}" data-author="${escapeHtml(book.author)}" title="Internet Archive（免费）">
          🎓 Archive
        </button>
      </div>
    </div>
  `;
  
  // 添加按钮点击事件
  const buttons = card.querySelectorAll('.action-btn');
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const platform = button.dataset.platform;
      const title = button.dataset.title;
      const author = button.dataset.author;
      const url = generateSearchUrl(platform, title, author);
      chrome.tabs.create({ url: url });
    });
  });
  
  return card;
}

// 生成不同平台的搜索URL
function generateSearchUrl(platform, title, author) {
  const query = `${title} ${author}`;
  
  const urls = {
    'douban': `https://search.douban.com/book/subject_search?search_text=${encodeURIComponent(title)}`,
    'google': `https://www.google.com/search?q=${encodeURIComponent(query + ' 书')}`,
    'amazon': `https://www.amazon.com/s?k=${encodeURIComponent(query)}&i=stripbooks`,
    'archive': `https://archive.org/search?query=${encodeURIComponent(title + ' ' + author)}&and[]=mediatype:texts`
  };
  
  return urls[platform] || urls['google'];
}

// 显示错误
function showError(errorMessage) {
  hideAllSections();
  const errorSection = document.getElementById('error');
  errorSection.classList.remove('hidden');
  document.getElementById('error-message').textContent = errorMessage;
}

// 隐藏所有内容区域
function hideAllSections() {
  document.getElementById('instructions').classList.add('hidden');
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('result').classList.add('hidden');
  document.getElementById('error').classList.add('hidden');
}

// 显示提示消息
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('show');
  }, 100);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 300);
  }, 2000);
}

// HTML转义函数
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 加载使用统计
async function loadUsageStats() {
  const result = await chrome.storage.local.get(['usageStats']);
  if (result.usageStats) {
    const stats = result.usageStats;
    const queryCountEl = document.getElementById('query-count');
    const costEl = document.getElementById('estimated-cost');
    
    if (queryCountEl) {
      queryCountEl.textContent = stats.queryCount || 0;
    }
    
    if (costEl) {
      const estimatedCost = (
        (stats.totalInputTokens * 0.10 / 1000000) +
        (stats.totalOutputTokens * 0.40 / 1000000)
      );
      costEl.textContent = `$${estimatedCost.toFixed(4)}`;
    }
  }
  
  // 获取缓存统计
  chrome.runtime.sendMessage({ type: 'GET_CACHE_STATS' }, (response) => {
    if (response && response.stats) {
      updateCacheStats(response.stats);
    }
  });
}

// 更新缓存统计显示
function updateCacheStats(stats) {
  const statsNote = document.querySelector('.stats-note');
  if (statsNote && stats.totalEntries > 0) {
    statsNote.innerHTML = `💡 免费层用户无需支付费用 | 📦 缓存: ${stats.totalEntries}条 (${stats.usagePercent}%)`;
  }
}

// 定期刷新统计数据
setInterval(loadUsageStats, 5000);

// 加载使用统计
async function loadUsageStats() {
  const result = await chrome.storage.local.get(['usageStats']);
  if (result.usageStats) {
    const stats = result.usageStats;
    document.getElementById('query-count').textContent = stats.queryCount || 0;
    
    const estimatedCost = (
      (stats.totalInputTokens * 0.10 / 1000000) +
      (stats.totalOutputTokens * 0.40 / 1000000)
    );
    document.getElementById('estimated-cost').textContent = `$${estimatedCost.toFixed(4)}`;
  }
}

// 定期刷新统计数据
setInterval(loadUsageStats, 5000);
