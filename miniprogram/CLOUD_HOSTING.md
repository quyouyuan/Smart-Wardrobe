# Smart Wardrobe 中国大陆节点与微信登录部署指南

为同时服务 **海外用户**（Google Cloud Run `asia-east1`）与 **中国大陆微信小程序用户**（低延迟、免梯子、合规备案），本仓库的同一份 `server.js` 可直接部署至 **微信云托管** 或 **腾讯云 / 阿里云**。

## 1. 所需环境变量

| 变量名 | 用途 | 必填 |
| --- | --- | --- |
| `PORT` | 监听端口（默认 `8080`） | 否 |
| `WECHAT_APPID` | 微信小程序正式 AppID | 启用微信云端登录时必填 |
| `WECHAT_SECRET` | 微信小程序 AppSecret | 启用微信云端登录时必填 |
| `AI_DEFAULT_PROVIDER` | 默认 AI 试衣引擎（默认 `alibaba`） | 否 |
| `DASHSCOPE_API_KEY` | 阿里云百炼 API Key（`aitryon` + `qwen-vl-plus`） | 启用阿里云 AI 时必填 |
| `VOLC_ARK_API_KEY` | 火山引擎方舟 API Key | 可选 |
| `TENCENT_HUNYUAN_API_KEY` | 腾讯云混元 API Key | 可选 |

## 2. 微信云托管（推荐，免运维）

1. 在微信公众平台开通 **微信云托管**，新建服务并绑定本 GitHub 仓库 `quyouyuan/Smart-Wardrobe`。
2. 设置启动命令为 `node server.js`，端口 `8080`，并在服务环境变量中填入 `WECHAT_APPID`、`WECHAT_SECRET` 与 `DASHSCOPE_API_KEY`。
3. 在微信云托管控制台获取或绑定你的 **已 ICP 备案 HTTPS 域名**（例如 `https://api.yourdomain.cn`）。
4. 将该域名添加到微信小程序后台的 **开发管理 → 开发设置 → 服务器域名 → request 合法域名**。
5. 在小程序「洞察 → 云端同步与区域节点」中填入该大陆域名并点击「节点测速」，即可自动优先走大陆节点，海外自动回退至 `https://smartwardrobe-ai.cloud.run`。
