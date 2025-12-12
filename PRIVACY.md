# 隐私政策

## 数据收集

3Books Chrome插件不会收集、存储或传输任何个人身份信息。

## 本地存储

插件会在本地存储以下数据：

1. **Gemini API Key**：存储在Chrome的sync storage中，仅用于调用Gemini API
2. **查询缓存**：存储在Chrome的local storage中，用于提高响应速度和节省API调用
3. **使用统计**：本地记录查询次数和token消耗，不会上传到任何服务器

## 第三方服务

插件使用以下第三方服务：

1. **Google Gemini API**：用于分析文本和生成书籍推荐
   - 你选中的文本会被发送到Gemini API进行处理
   - Google的隐私政策：https://policies.google.com/privacy

## 数据安全

- 所有数据仅存储在你的浏览器本地
- API Key使用Chrome的安全存储机制
- 不会与第三方分享任何数据

## 权限说明

插件请求的权限用途：

- `storage`：保存API Key和缓存数据
- `sidePanel`：在侧边栏显示书籍推荐
- `contextMenus`：添加右键菜单选项
- `host_permissions`：访问Gemini API

## 联系方式

如有隐私相关问题，请通过GitHub Issues联系我们。

最后更新：2025年12月12日
