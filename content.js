// Content script - 处理文本选择
console.log('3Books content script loaded');

// 检查extension context是否有效
function isExtensionContextValid() {
  return chrome.runtime && chrome.runtime.id;
}

// 防抖延迟，避免频繁触发
let debounceTimer = null;

// 监听文本选择事件
document.addEventListener('mouseup', handleTextSelection);
document.addEventListener('keyup', handleTextSelection);

function handleTextSelection(event) {
  // 检查extension context是否有效
  if (!isExtensionContextValid()) {
    console.log('3Books: Extension context invalidated, removing listeners');
    document.removeEventListener('mouseup', handleTextSelection);
    document.removeEventListener('keyup', handleTextSelection);
    return;
  }
  
  // 清除之前的定时器
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  
  // 300ms防抖延迟
  debounceTimer = setTimeout(() => {
    processTextSelection();
  }, 300);
}

function processTextSelection() {
  // 获取选中的文本
  const selectedText = window.getSelection().toString().trim();
  
  // 文本长度过滤：2-500字符
  if (!selectedText || selectedText.length < 2 || selectedText.length > 500) {
    return;
  }
  
  // 过滤无意义文本：纯数字、纯符号等
  if (/^[\d\s\W]+$/.test(selectedText)) {
    console.log('3Books: Skipping meaningless text');
    return;
  }
  
  console.log('Selected text:', selectedText);
  
  // 发送选中的文本到background script
  chrome.runtime.sendMessage({
    type: 'TEXT_SELECTED',
    text: selectedText
  }).catch(err => {
    if (err.message.includes('Extension context invalidated')) {
      console.log('3Books: Extension reloaded, please refresh the page');
      document.removeEventListener('mouseup', handleTextSelection);
      document.removeEventListener('keyup', handleTextSelection);
    } else {
      console.error('Error sending message:', err);
    }
  });
}

// 监听来自background的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // 检查extension context是否有效
  if (!isExtensionContextValid()) {
    return false;
  }
  
  if (request.type === 'SHOW_LOADING') {
    console.log('Loading books...');
  } else if (request.type === 'BOOKS_FOUND') {
    console.log('Books found:', request.books);
  } else if (request.type === 'ERROR') {
    console.error('Error:', request.error);
  }
  sendResponse({ received: true });
  return true;
});
