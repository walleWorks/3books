# 3Books - AI驱动的书籍推荐Chrome插件

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue.svg)](https://developer.chrome.com/docs/extensions/)
[![Gemini API](https://img.shields.io/badge/Powered%20by-Gemini%20AI-orange.svg)](https://ai.google.dev/)

## 功能介绍

3Books是一个基于Gemini AI的Chrome浏览器插件，可以帮助你根据选中的文本智能推荐相关书籍。

### 主要功能

- **智能文本分析**：选中网页上的任意文本，自动分析内容
- **双模式推荐**：
  - 短词语模式：直接根据关键词推荐相关书籍
  - 长文本模式：先提取核心主题，再根据主题推荐书籍
- **侧边栏展示**：在浏览器侧边栏优雅地展示书籍信息
- **一键搜索**：点击按钮直接在Google搜索书籍详情

## 安装方法

### 1. 获取Gemini API Key

1. 访问 [Google AI Studio](https://aistudio.google.com/app/apikey)
2. 登录你的Google账号
3. 创建并复制API Key
4. **重要**：妥善保管API Key，不要泄露给他人

### 2. 安装插件

1. 下载或克隆本项目
2. 打开Chrome浏览器，进入 `chrome://extensions/`
3. 开启右上角的"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择本项目文件夹

### 3. 配置API Key

1. 点击插件图标打开侧边栏
2. 在配置区域输入你的Gemini API Key
3. 点击"保存"按钮

## 使用方法

### 方法一：选中文本自动触发

1. 在任意网页上选中一段文本
2. 插件会自动打开侧边栏并开始分析
3. 等待几秒钟，查看推荐的书籍

### 方法二：右键菜单

1. 选中网页上的文本
2. 右键点击选中的文本
3. 选择"用3Books搜索书籍"

## 文件结构

```
3books/
├── manifest.json          # Chrome插件配置文件
├── background.js          # 后台服务脚本（处理API调用）
├── content.js            # 内容脚本（处理文本选择）
├── sidepanel.html        # 侧边栏HTML
├── sidepanel.js          # 侧边栏JavaScript
├── sidepanel.css         # 侧边栏样式
├── README.md             # 说明文档
└── geminireferencecode.py # Gemini API参考代码
```

## 技术特点

- **Manifest V3**：使用最新的Chrome扩展API
- **Gemini 2.0 Flash**：使用最新的Gemini模型进行分析
- **智能Prompt设计**：根据文本长度自动选择合适的分析策略
- **JSON格式化输出**：确保数据结构清晰可靠
- **优雅的UI设计**：现代化的侧边栏界面

## API调用说明

### 短文本处理（词语）

当选中的文本少于20个字符且不包含句号时，插件会直接根据关键词推荐书籍。

### 长文本处理（段落）

当选中较长文本时，插件会：
1. 先分析文本提取核心主题
2. 根据核心主题推荐相关书籍
3. 在侧边栏显示主题和书籍列表

## 返回数据格式

### 短文本模式
```json
[
  {
    "title": "书名",
    "author": "作者",
    "description": "简介"
  }
]
```

### 长文本模式
```json
{
  "theme": "核心主题",
  "books": [
    {
      "title": "书名",
      "author": "作者", 
      "description": "简介"
    }
  ]
}
```

## 注意事项

1. **API Key安全**：
   - API Key会存储在Chrome的sync storage中，请妥善保管
   - 不要在公开场合分享你的API Key
   - 如果泄露，请立即在Google AI Studio中删除并重新生成

2. **API配额**：Gemini API有使用配额限制，请注意控制使用频率

3. **网络连接**：需要稳定的网络连接才能访问Gemini API

4. **文本选择**：建议选择有意义的文本内容以获得更好的推荐结果

5. **缓存机制**：插件会自动缓存查询结果，重复查询相同关键词时无需调用API

## 常见问题

### Q: 为什么没有反应？
A: 请确保已正确配置Gemini API Key，并检查网络连接。

### Q: 推荐结果不准确？
A: 可以尝试选择更具体或更完整的文本内容。

### Q: API调用失败？
A: 检查API Key是否正确，是否超出配额限制。

## 开发说明

基于Gemini 2.0 Flash Experimental模型开发，参考了最新的Gemini API使用规范。

## License

MIT License

## 作者

3Books Team
```

这个Chrome插件现在已经完全实现，包含以下功能：

1. ✅ 文本选择自动触发
2. ✅ 智能判断文本类型（词语/段落）
3. ✅ Gemini API集成
4. ✅ JSON格式数据返回
5. ✅ 侧边栏展示书籍信息
6. ✅ 配置API Key功能
7. ✅ 右键菜单快捷方式
8. ✅ 现代化UI设计

要使用这个插件，你需要：
1. 获取Gemini API Key
2. 在Chrome中加载插件
3. 配置API Key
4. 开始选择文本获取书籍推荐！
