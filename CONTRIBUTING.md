# 贡献指南

感谢你对 fingerprint-generator 项目的关注！我们欢迎任何形式的贡献。

## 开发环境搭建

1.  **克隆仓库**
    ```bash
    git clone <repository-url>
    cd fingerprint-generator
    ```

2.  **安装依赖**
    ```bash
    npm install
    ```

3.  **启动开发服务器**
    ```bash
    npm run dev
    ```

4.  **代码规范**
    项目使用 ESLint 进行代码检查，提交前请确保代码通过检查：
    ```bash
    npm run lint
    ```

## 项目结构

```
fingerprint-generator/
├── src/
│   ├── components/     # 通用 UI 组件（如输入框、结果展示卡片等）
│   ├── pages/          # 页面级组件（单次输入、批量输入、记事本等）
│   ├── services/       # API 调用服务（与 SiliconFlow 交互、代理请求等）
│   ├── utils/          # 工具函数（FOFA 语法校验、数据处理等）
│   ├── hooks/          # 自定义 React Hooks
│   ├── types/          # TypeScript 类型定义
│   ├── App.tsx         # 根组件
│   └── main.tsx        # 应用入口
├── public/             # 静态资源
├── proxy-server.mjs    # 本地代理服务脚本
└── vite.config.ts      # Vite 配置文件
```

## 如何新增模型

项目支持通过 SiliconFlow API 切换不同的大模型。若需新增模型支持：

1.  找到 `src/services` 或 `src/constants` 中定义模型列表的文件（通常命名为 `models.ts` 或在配置文件中）。
2.  在模型列表数组中添加新的模型对象，通常包含 `id`（API 调用 ID）和 `name`（显示名称）。
    ```typescript
    // 示例
    export const MODELS = [
      // ... 现有模型
      {
        id: "new-model-id",
        name: "New Model Name",
      },
    ];
    ```
3.  确保该模型 ID 在 SiliconFlow 平台可用且支持相应的 API 格式。

## 如何修改 Prompt

Prompt（提示词）决定了大模型生成 FOFA 指纹的质量和格式。

1.  定位 Prompt 模板文件，通常位于 `src/services` 或 `src/prompts` 目录下。
2.  找到构建请求体的函数，修改 `messages` 或 `prompt` 字段。
3.  **注意事项**：
    *   保持输出格式的稳定性，确保前端解析逻辑（如 JSON 解析）能够匹配。
    *   强调“低误报”和“高辨识度”的要求。
    *   如果修改了输出结构，请同步更新 `src/types` 中的类型定义。

## 提交 Pull Request

1.  Fork 本仓库。
2.  创建特性分支 (`git checkout -b feature/AmazingFeature`)。
3.  提交更改 (`git commit -m 'feat: add some amazing feature'`)。
4.  推送到分支 (`git push origin feature/AmazingFeature`)。
5.  开启 Pull Request。
