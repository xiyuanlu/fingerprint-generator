# fingerprint-generator

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

# 项目简介

面向 FOFA 资产测绘的指纹生成工具。从目标 URL 或提供的 HTML 片段中，利用大模型提取高辨识度、低误报的 FOFA 查询语法指纹。

支持单次输入、批量导入、反馈迭代优化指纹，以及笔记本视图；支持 icon_hash、证书、响应头/体等特征优先级与抗干扰规则。

# 项目框架

- **前端**：React 19 + TypeScript，构建工具 Vite 7，UI 组件库 Ant Design 6。
- **大模型**：硅基流动 API，支持多模型切换（智谱 GLM、月之暗面 Kimi、DeepSeek、Qwen 等）。
- **可选**：本地代理服务 `proxy-server.mjs`（解决跨域抓取目标页面，默认端口 8787）。

# 环境配置

其他人若想使用本项目，可按以下步骤操作。

**环境要求**：Node.js 建议 18+（项目使用 `node:` 前缀模块），npm 或 pnpm。

**步骤**：

1. 克隆仓库并进入项目根目录。
2. 安装依赖：`npm install`（或 `pnpm install`）。
3. **（推荐）配置环境变量**：复制项目根目录下的 `.env.example` 为 `.env`，根据需要修改配置。
4. 启动开发：`npm run dev`，按终端提示在浏览器打开。
5. **API Key**：在页面右上角点击「API Key」填写硅基流动 API Key（仅存于本机，不依赖环境变量）。
6. **可选·代理**：需要抓取目标页面（避免 CORS）时，**必须先**在项目根目录下另开一个终端执行 `npm run proxy`（保持运行不关闭），再在页面右上角「代理」里填写 `http://localhost:8787`。只填地址不运行代理会报「无法抓取页面」。

**环境变量说明**（在项目根目录创建 `.env` 或 `.env.local`）：

- `VITE_SILICONFLOW_ENDPOINT`：硅基流动 API 端点，不填则使用默认。
- `VITE_PROXY_BASE_URL`：抓取页面用的代理根地址（如 `http://localhost:8787`）。


# 演示案例

- **单次输入**
[输出界面](c452ddf6284b5fed20cf532d99c7bf6e.png)
[FOFA查询结果](9d8830775b9792462e38c8c85799eeda.png)
- **批量输入**
[批量输入输出界面](73a22806fa500fc9d3508c929edcb943.png)
[批量输入 FOFA 查询结果](4dae9fbec06afc0362044bf4981c1c42.png)
- **迭代优化**
- **记事本**
[记事本界面](0e43137158744909eb9bfd87f1e4d197.png)
