# Smart Wardrobe 微信小程序

原生微信小程序版本，完整覆盖 Smart Wardrobe 的 5 大核心模块，并直连在线天气接口 `https://smartwardrobe-ai.cloud.run/api/weather`。

## 目录结构

```text
miniprogram/
├── project.config.json   # 微信开发者工具项目配置
├── app.json              # 5 个底部 Tab 页面路由与主题配置
├── app.js                # 全局状态、本地持久化与天气 API 同步
├── app.wxss              # 极简奢华风全局样式（rpx）
├── utils/wardrobe.js     # 单品数据、色彩和谐度与推荐算法
└── pages/
    ├── wardrobe/         # 智能衣橱（分类检索、拍照/相册录入）
    ├── recommend/        # 天气穿搭推荐（喜欢/跳过偏好学习、收藏）
    ├── tryon/            # 虚拟试穿工作室（底图上传、自由叠穿）
    ├── calendar/         # 穿搭日历与每日 OOTD 记录
    └── insights/         # 偏好洞察与单次穿着成本分析
```

## 本地预览与发布步骤

1. 下载并打开 **微信开发者工具**。
2. 选择「导入项目」，目录选择本仓库的 `miniprogram/` 文件夹。
3. 在「AppID」中填入你的小程序 AppID（本地测试可先使用测试号 `touristappid`）。
4. 正式发布前，请登录 **微信公众平台 -> 开发管理 -> 开发设置 -> 服务器域名**，将以下域名加入 `request` 合法域名：
   - `https://smartwardrobe-ai.cloud.run`
5. 在开发者工具中点击「编译」即可预览，点击「上传」即可提交体验版与审核发布。
