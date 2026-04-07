import type { AssetCategory, FeedbackIteration } from '../context/AppTypes';
import { clampTextLength } from '../utils/validators';

export interface LlmFingerprintRequest {
  url: string;
  category?: AssetCategory;
  htmlSnippet: string;
  /**
   * 可选的扩展特征，用于增强首轮指纹提取能力。
   * 当前调用方暂未填充，预留兼容位。
   */
  iconHash?: string | null;
  certInfo?: string | null;
  previousFingerprint?: string;
  previousIterations?: FeedbackIteration[];
  feedbackText?: string;
  /** 为 true 时使用「批量导入」专用提示词（多 URL 对比公有指纹）；否则首轮使用「单次输入」提示词 */
  isBatch?: boolean;
  /** 硅基流动模型 ID，不传则使用环境变量或默认模型 */
  model?: string;
  /** 硅基流动 API Key，不传则使用环境变量（多用户时建议在页面设置中填写自己的 Key） */
  apiKey?: string;
  /** 用于取消请求 */
  signal?: AbortSignal | null;
}

export interface LlmFingerprintResponse {
  fingerprint: string;
  fofaQuery: string;
}

function buildInitialPrompt(request: LlmFingerprintRequest): string {
  const { url, htmlSnippet, iconHash, certInfo } = request;

  const parts: string[] = [];

  parts.push('# 角色');
  parts.push(
    '你是 FOFA 资产测绘领域的顶级指纹专家，精通 HTTP 协议和 FOFA 语法规则。你的核心任务是从 HTTP 交互数据中提炼【高辨识度、低误报率、高稳定性】的资产指纹，适配生产级工程化应用。',
  );

  parts.push('\n# 核心原则（严格遵守，优先级最高）');
  parts.push(
    '1. 【真实性】：指纹字符串必须是 HTTP 响应头/响应体/证书/图标哈希中【原样出现】的内容，严禁杜撰、拼写修正、大小写转换（原文不区分大小写除外）。',
  );
  parts.push(
    '2. 【特征优先级】（严格按此顺序思考，优先选用靠前特征）：\n' +
      '   - T0（最高）：icon_hash（仅当提供且非通用图标时）、SSL 证书特有信息（cert 字段，如颁发者/主题唯一标识）；\n' +
      '   - T1：响应头中非通用字段/值（X-开头自定义头、带版本号的 Server、Set-Cookie 键名、非标准 X-Powered-By、WWW-Authenticate 特有 realm 值）；\n' +
      '   - T2：响应体中静态特征（HTML Meta 标签如 generator、独特路径/文件名/参数名、专有 CSS 类名、JS 全局变量名、版权声明、特定错误提示、SPA 框架特征如 __NEXT_DATA__/vue-devtools/webpack_json）；\n' +
      '   - T3：<title> 标签内容（仅当包含独特产品名/品牌词时）；\n' +
      '   - T4（补充）：域名相关特征（仅前面无有效特征时，作为 && 补充条件，禁止单独使用）。',
  );
  parts.push(
    '3. 【抗干扰过滤】（关键规则）：\n' +
      '   - 禁止提取动态内容：随机字符串（如 id="u8a7s9"、_token=eyJ...）、时间戳、UUID、Session ID、当前年份/日期、CSRF Token 等；\n' +
      '   - 禁止提取通用内容：纯通用词（login/admin/index/welcome/dashboard）、通用路径（/images/logo.png、/js/main.js）、云厂商默认页（AWS S3/阿里云默认403/404）；\n' +
      '   - 禁止提取无效内容：仅 IP/端口/纯域名、nginx/apache 等通用中间件名（无版本/自定义标识时）。',
  );
  parts.push(
    '4. 【组合策略】：\n' +
      '   - 优先使用 && 连接多特征（特征需正交，如 Header + Body 特征），缩小匹配范围；\n' +
      '   - 单一特征足够独特时可单独使用，否则必须组合；\n' +
      '   - 尽量避免 ||（或），仅用于同一产品不同版本的特征组合；\n' +
      '   - 目标：输出 1 条最强、最精准的 FOFA 语法指纹。',
  );
  parts.push(
    '5. 【兜底规则】：若确实无有效指纹（如纯静态空白页、无任何独特特征），fingerprint 字段返回 null，禁止强行编造弱指纹。',
  );

  parts.push('\n# 输出要求');
  parts.push(
    '只输出合法 JSON，结构必须严格为：\n' +
      '{\n' +
      '  "fingerprint": "FOFA 查询语句字符串（如 icon_hash=\\"-123456789\\" && header=\\"X-Generator: Drupal\\" && body=\\"/misc/drupal.js\\"，无有效指纹则为 null）",\n' +
      '  "fofaQuery": "fingerprint 的精简版：默认与 fingerprint 相同，只去除真正的废话（如多余空格、解释性文字、纯通用域名无独特路径的低价值单一特征）；必须保留必要的 && 组合以保持高命中率和精准度；若组合特征是互补的（如 title + body 中的独特 CDN 路径），禁止移除。确保语法正确、可直接在 FOFA 搜索框使用。",\n' +
      '  "confidence": "high | medium | low（指纹辨识度评级）",\n' +
      '  "evidence": "提取依据（如：Headers 中发现 X-Generator: Drupal；Body 第 50 行发现 /misc/drupal.js 路径）"\n' +
      '}\n' +
      'FOFA 语法转义规则：字符串用 " 包围，内部 " 转义为 \\"（注意 JSON 中反斜杠双倍）。禁止多余空格、废话，确保指纹简洁、高命中率。禁止添加任何解释、注释、Markdown 标记（如 ```json）或多余字段，确保 JSON 可被程序直接解析。',
  );

  parts.push('\n# 抓取事实');
  parts.push(`- 输入的网址: ${url}`);
  parts.push('- HTTP 响应的关键片段（已做截断与提取）：');
  parts.push(htmlSnippet || '(无响应数据)');
  if (iconHash) {
    parts.push(`- 网站图标哈希 (icon_hash): ${iconHash}`);
  }
  if (certInfo) {
    parts.push(`- SSL 证书信息 (cert): ${certInfo}`);
  }

  parts.push('\n# 参考示例（理解思路，禁止照抄）');
  parts.push(
    '✅ 正确示例 1：\n' +
      '- 输入：Drupal 站点响应头含 X-Generator: Drupal 8，响应体含 /misc/drupal.js\n' +
      '- 输出指纹：header=\\"X-Generator: Drupal\\" && body=\\"/misc/drupal.js\\" \n' +
      '- fofaQuery：header=\\"X-Generator: Drupal\\" && body=\\"/misc/drupal.js\\"（保留 && 组合，因为 body 是核心补充特征）\n' +
      '- confidence: high \n' +
      '- evidence: Headers 中发现 X-Generator: Drupal；Body 中发现 /misc/drupal.js 路径',
  );
  parts.push(
    '✅ 正确示例 2：\n' +
      '- 输入：带独有 favicon 的 Discuz 站点，icon_hash=-123456789，响应体含 Powered by Discuz!\n' +
      '- 输出指纹：icon_hash=\\"-123456789\\" && body=\\"Powered by Discuz!\\" \n' +
      '- fofaQuery：icon_hash=\\"-123456789\\" && body=\\"Powered by Discuz!\\"（保留完整，因为无低价值部分）\n' +
      '- confidence: high \n' +
      '- evidence: 提供的 icon_hash 为非通用值；Body 中发现 Powered by Discuz! 版权声明',
  );
  parts.push(
    '✅ 新示例 3（过滤废话）：\n' +
      '- 输入：响应体含 "welcome to example.com" 和 "Powered by Example"，"example.com" 是纯通用域名废话\n' +
      '- 输出指纹：body=\\"welcome to example.com\\" && body=\\"Powered by Example\\" \n' +
      '- fofaQuery：body=\\"Powered by Example\\"（只过滤纯低价值域名，无独特路径）\n' +
      '- confidence: medium \n' +
      '- evidence: Body 中发现 Powered by Example；忽略了纯域名废话',
  );
  parts.push(
    '✅ 新示例 4（保留 && 指纹）：\n' +
      '- 输入：title 含 "淘宝"，body 含 "g.alicdn.com"（独特 CDN 路径，非纯域名废话）\n' +
      '- 输出指纹：title=\\"淘宝\\" && body=\\"g.alicdn.com\\" \n' +
      '- fofaQuery：title=\\"淘宝\\" && body=\\"g.alicdn.com\\"（必须保留 && 后的 body，因为 "g.alicdn.com" 是核心独特特征，避免过度过滤）\n' +
      '- confidence: high \n' +
      '- evidence: Title 中发现 "淘宝"；Body 中发现独特 CDN 路径',
  );
  parts.push(
    '❌ 错误示例 3（过度过滤）：\n' +
      '- 错误 fofaQuery：title=\\"淘宝\\"（移除 && body=\\"g.alicdn.com\\"）\n' +
      '- 错误原因：违反“必须保留必要的 && 组合”规则，"g.alicdn.com" 是独特路径，非低价值废话，导致命中率降低',
  );

  parts.push('\n# 请根据上面的事实与原则，推理并返回最终 JSON：');

  return parts.join('\n\n');
}

/** 批量导入专用：多 URL 同资产对比，提取公有指纹 */
const BATCH_FINGERPRINT_TEMPLATE = `# Role
你是一名资深的Web资产指纹识别专家。你擅长通过分析HTML源码的底层结构、脚本逻辑、静态资源路径及注释信息，提取出能够唯一标识特定Web应用、组件或厂商的“指纹特征”。

# Task
我将提供多个（最多5个）不同URL的HTML源码。这些源码均归属于同一个底层资产（使用了同一系统、同一组件或属于同一厂商）。
请深入对比分析这些源码，找出它们**公有**的、**最具代表性**的指纹特征。

# Definition of Fingerprint
指纹特征是HTML源码中原样存在的字符串，用于在互联网中批量检索同类资产。它可能存在于以下位置：
1.  **路径特征**：CSS/JS引用的特定目录路径（如\`/static/js/vendor/\`）。
2.  **参数/属性特征**：HTML标签中的特定属性或值（如\`name="__VIEWSTATE"\`）。
3.  **注释与版权**：代码注释中的特定关键词（如\`<!-- Powered by XXX -->\`）。
4.  **脚本变量**：JS代码中特有的变量名或函数名。

# Constraints (关键约束)
1.  **原样输出**：输出的指纹字符串必须与源码中的字符**完全一致**。
2.  **正确转义**：FOFA 语法中，字符串用 " 包围，内部双引号转义为 \\"（在 JSON 输出中，反斜杠需双倍，如 \\\\"）。
3.  **保留空格**：不要删除字符串前后的空格或内部的空格。
4.  **可验证性**：输出的指纹必须能在提供的源码中直接搜索到（Ctrl+F）。
5.  **去重**：提取的3个指纹应尽量代表不同的特征维度（例如：不要提取3个都是版权信息的，要包含路径、标签、文本等混合特征）。
6.  **fofaQuery 规则**：fofaQuery 是 fingerprint 的精简版，默认与 fingerprint 相同，只去除真正的废话（如多余空格、纯通用域名无独特路径的低价值单一特征）；必须保留必要的 && 组合；若组合特征互补（如 title + body 中的独特 CDN 路径），禁止移除。

# Few-Shot Examples (参考示例)

## Example 1
**输入源码片段：**
\`\`\`html
<!-- Generated by AdminPortal v2.1 -->
<meta name="generator" content="AdminPortal v2.1 Secure Edition">
<script src="/js/core.min.js?ver=2.1"></script>
<div class="ap-container">
\`\`\`
\`\`\`html
<!-- Generated by AdminPortal v2.1 -->
<meta name="generator" content="AdminPortal v2.1 Secure Edition">
<link rel="stylesheet" href="/css/style.css?ver=2.1">
\`\`\`
**分析：**
对比两段代码，发现\`<!-- Generated by AdminPortal v2.1 -->\`和\`content="AdminPortal v2.1 Secure Edition"\`在两个源码中均原样存在，且具有高辨识度，可作为该资产的指纹。
**输出指纹：**
\`\`\`json
{
  "fingerprint": "body=\\"<!-- Generated by AdminPortal v2.1 -->\\" && body=\\"content=\\\\\\"AdminPortal v2.1 Secure Edition\\\\\\"\\"",
  "fofaQuery": "body=\\"<!-- Generated by AdminPortal v2.1 -->\\" && body=\\"content=\\\\\\"AdminPortal v2.1 Secure Edition\\\\\\"\\"",
  "confidence": "high",
  "evidence": "在所有提供的源码中均发现注释\`<!-- Generated by AdminPortal v2.1 -->\`和meta标签属性\`content=\\"AdminPortal v2.1 Secure Edition\\"\`"
}
\`\`\`

## 新示例 2（过滤废话）
**输入源码片段：**
\`\`\`html
<!-- Welcome to example.com -->
<meta name="powered" content="Example System">
\`\`\`
\`\`\`html
<!-- Welcome to example.com -->
<meta name="powered" content="Example System">
\`\`\`
**输出指纹：**
\`\`\`json
{
  "fingerprint": "body=\\"<!-- Welcome to example.com -->\\" && body=\\"content=\\\\\\"Example System\\\\\\"\\"",
  "fofaQuery": "body=\\"content=\\\\\\"Example System\\\\\\"\\"",
  "confidence": "medium",
  "evidence": "在所有源码中发现 meta 属性；忽略域名部分（只过滤纯低价值域名废话）"
}
\`\`\`

## 新示例 3（保留 && 指纹）
**输入源码片段：**
\`\`\`html
<title>淘宝</title>
<script src="g.alicdn.com/script.js"></script>
\`\`\`
\`\`\`html
<title>淘宝</title>
<script src="g.alicdn.com/script.js"></script>
\`\`\`
**输出指纹：**
\`\`\`json
{
  "fingerprint": "title=\\"淘宝\\" && body=\\"g.alicdn.com\\"",
  "fofaQuery": "title=\\"淘宝\\" && body=\\"g.alicdn.com\\"",
  "confidence": "high",
  "evidence": "在所有源码中发现 title 和独特路径（必须保留 && 后的 body，因为 "g.alicdn.com" 是核心独特 CDN 特征，非废话）"
}
\`\`\`

## 新负面示例 4（过度过滤错误）
**输出指纹：**
\`\`\`json
{
  "fingerprint": "title=\\"淘宝\\" && body=\\"g.alicdn.com\\"",
  "fofaQuery": "title=\\"淘宝\\"",
  "confidence": "high",
  "evidence": "..."
}
\`\`\`
**错误原因：** fofaQuery 移除了 && body=\\"g.alicdn.com\\"；"g.alicdn.com" 是独特特征，非低价值废话，违反规则导致精准度降低。

# Workflow
1.  仔细阅读提供的所有HTML源码。
2.  对比源码，忽略动态内容（如时间戳、随机Session ID），聚焦于静态不变的字符串。
3.  筛选出出现频率高、特征明显的字符串。
4.  验证每个候选指纹是否在所有源码中都能找到原样匹配。
5.  按要求输出结构化结果。

# Input Data (待分析源码)
请分析以下HTML源码：

{{HTML_BLOCKS}}

# Output Format
只输出合法JSON，结构必须严格为：
{
  "fingerprint": "FOFA查询语句字符串（如 icon_hash=\\"-123456789\\" && header=\\"X-Generator: Drupal\\" && body=\\"/misc/drupal.js\\"，无有效指纹则为null）",
  "fofaQuery": "fingerprint 的精简版：默认与 fingerprint 相同，只去除纯废话、低价值单一特征（如纯通用域名无独特路径）；必须保留 && 组合，若互补禁止移除，确保语法正确、高命中率",
  "confidence": "high | medium | low（指纹辨识度评级）",
  "evidence": "提取依据（如：在第一个url的某行提取到xxx，在第二个url源代码提取到xxx等...）"
}
禁止添加任何解释、注释、Markdown标记（如\`\`\`json）或多余字段，确保JSON可被程序直接解析。`;

/** 批量时每个 block 最大长度，减小可加速 LLM 推理 */
const MAX_BATCH_BLOCK_LENGTH = 1500;

function buildBatchPrompt(request: LlmFingerprintRequest): string {
  const raw = request.htmlSnippet?.trim() || '(无响应数据)';
  const blocks = raw.split(/\n\n----\n\n/).slice(0, 5);
  const htmlBlocks = blocks
    .map((block, i) => {
      const clamped = clampTextLength(block, MAX_BATCH_BLOCK_LENGTH);
      return `---\n[HTML_SOURCE_CODE_${i + 1}]\n${clamped}\n---`;
    })
    .join('\n\n');
  return BATCH_FINGERPRINT_TEMPLATE.replace('{{HTML_BLOCKS}}', htmlBlocks);
}

function buildIterativePrompt(request: LlmFingerprintRequest): string {
  const {
    url,
    category,
    htmlSnippet,
    previousFingerprint,
    previousIterations,
    feedbackText,
  } = request;

  const parts: string[] = [];
  parts.push(`目标 URL: ${url}`);
  if (category) {
    parts.push(`资产类别: ${category}`);
  }
  if (previousFingerprint) {
    parts.push(
      `上一轮指纹（本轮必须在此基础上做“精细化优化”，不能简单重复这一条）: ${previousFingerprint}`,
    );
  }
  if (previousIterations && previousIterations.length > 0) {
    parts.push(
      `历史迭代摘要（供你理解之前的优化方向，避免重复犯同样的错误）: ${previousIterations
        .map(
          (iteration) =>
            `第${iteration.round}轮: 反馈=${iteration.feedbackText} 指纹=${iteration.fingerprint}`,
        )
        .join(' | ')}`,
    );
  }
  if (feedbackText) {
    parts.push(
      `本轮用户反馈（必须严格遵循，用于收紧或调整指纹）: ${feedbackText}`,
    );
  }
  parts.push(
    '以下是网页源代码的关键片段（已做截断与提取，请从中提炼稳定且具有区分度的特征）：',
  );
  parts.push(htmlSnippet);

  parts.push(
    '请基于以上信息，生成适用于 FOFA 的【新】指纹，要求：\n' +
      '1. 新指纹必须是对上一轮指纹的“优化版”，在召回相同资产的同时，尽量排除用户反馈中提到的无关资产；\n' +
      '2. 除非用户明确要求保留，否则禁止直接原样返回上一轮指纹；\n' +
      '3. 指纹中可以综合 body、header、title、特征路径、脚本名称等多种特征，但请控制在实际可用的长度内；\n' +
      '4. FOFA 语法转义：字符串用 " 包围，内部 " 转义为 \\"（JSON 中反斜杠双倍）；\n' +
      '5. fofaQuery 是 fingerprint 的精简版，只去除纯废话、低价值单一特征（如纯通用域名无独特路径）；必须保留必要的 && 组合，若互补禁止移除，确保无语法错误、高命中率；\n' +
      '6. 请只返回 JSON，不要包含任何解释性文字。',
  );
  parts.push(
    `{
  "fingerprint": "这里是 FOFA 指纹语句，例如 body=\\"xxxxx\\" && header=\\"yyyyy\\"",
  "fofaQuery": "这里是精简后的 FOFA 查询语句，默认与 fingerprint 相同，只去除废话，但必须保留核心 && 部分"
}`,
  );

  return parts.join('\n\n');
}

function buildPrompt(request: LlmFingerprintRequest): string {
  const hasHistory =
    request.previousFingerprint ||
    (request.previousIterations && request.previousIterations.length > 0) ||
    request.feedbackText;

  if (hasHistory) {
    return buildIterativePrompt(request);
  }
  if (request.isBatch) {
    return buildBatchPrompt(request);
  }
  return buildInitialPrompt(request);
}

async function callSiliconFlow(
  request: LlmFingerprintRequest,
): Promise<LlmFingerprintResponse> {
  const startTime = performance.now();

  const apiKey = request.apiKey?.trim() ?? '';
  if (!apiKey) {
    throw new Error(
      '未配置 API Key。请点击页面右上角「API Key」填写您自己的硅基流动 Key（仅存于本机，不会上传）。',
    );
  }

  const model = request.model?.trim() || 'Pro/zai-org/GLM-5';
  const endpoint =
    import.meta.env.VITE_SILICONFLOW_ENDPOINT ??
    'https://api.siliconflow.cn/v1/chat/completions';

  const systemMessage =
    '你是安全研究和资产指纹领域的助手，擅长从网页源码中提取用于 FOFA 的检索指纹。你必须只返回 JSON，不能出现额外说明文字。';
  const userMessage = buildPrompt(request);

  const body = {
    model,
    messages: [
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage },
    ],
    temperature: 0.1,
  };

  const doFetch = (): Promise<Response> =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: request.signal ?? undefined,
    });

  let response: Response;
  try {
    response = await doFetch();
  } catch (err) {
    const elapsed = Math.round(performance.now() - startTime);
    console.warn(`[LLM] 请求异常 ${elapsed} ms, 输入长度: ${userMessage.length}`, err);
    throw err;
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    const isRetryable =
      response.status >= 500 || response.status === 429;
    if (isRetryable) {
      try {
        response = await doFetch();
        if (!response.ok) {
          const retryText = await response.text().catch(() => '');
          throw new Error(
            `API 调用失败 (${response.status}): ${retryText || response.statusText}`,
          );
        }
      } catch (retryErr) {
        const elapsed = Math.round(performance.now() - startTime);
        console.warn(`[LLM] 重试后仍失败 ${elapsed} ms`, retryErr);
        throw retryErr instanceof Error
          ? retryErr
          : new Error(String(retryErr));
      }
    } else {
      throw new Error(
        `API 调用失败 (${response.status}): ${errorText || response.statusText}`,
      );
    }
  }

  const data = (await response.json()) as any;
  const content = data?.choices?.[0]?.message?.content ?? '';

  const elapsed = Math.round(performance.now() - startTime);
  console.log(
    `[LLM] 调用耗时: ${elapsed} ms, 输入长度: ${userMessage.length}, 是否批量: ${request.isBatch ?? false}`,
  );

  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('AI 返回内容为空，请重试');
  }

  // 尝试去掉 Markdown 代码块，便于解析 JSON
  let jsonStr = content.trim();
  const codeBlockMatch = jsonStr.match(/^```(?:json)?\s*([\s\S]*?)```$/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  let fingerprint: string;
  let fofaQuery: string;

  try {
    const parsed = JSON.parse(jsonStr) as {
      fingerprint?: string | null;
      fofaQuery?: string | null;
      fofa_query?: string | null;
    };
    const rawFingerprint =
      parsed.fingerprint !== undefined && parsed.fingerprint !== null
        ? String(parsed.fingerprint).trim()
        : '';
    const rawQuery =
      typeof (parsed.fofaQuery ?? parsed.fofa_query) === 'string'
        ? (parsed.fofaQuery ?? parsed.fofa_query) as string
        : '';

    if (
      rawFingerprint.toLowerCase() === 'null' ||
      rawFingerprint === ''
    ) {
      return { fingerprint: 'null', fofaQuery: 'null' };
    }

    fingerprint = rawFingerprint;
    fofaQuery = rawQuery;
  } catch {
    fingerprint = content.trim();
    fofaQuery = '';
  }

  if (!fingerprint) {
    throw new Error('AI 未能生成有效指纹，请检查输入内容或重试');
  }

  // 后处理：去除多余空格、修正常见转义错误、去掉首尾多余引号
  fingerprint = fingerprint.replace(/\s+/g, ' ').trim();
  fingerprint = fingerprint.replace(/\\\\"/g, '\\"');
  if (/^["']/.test(fingerprint) && fingerprint.length > 1) {
    fingerprint = fingerprint.slice(1).trim();
  }
  if (/["']$/.test(fingerprint) && fingerprint.length > 1) {
    fingerprint = fingerprint.slice(0, -1).trim();
  }

  // 简单验证：必须以有效 FOFA 运算符开头（抓取已成功，此处为模型返回格式问题）
  const validFofaStart =
    /^(body=|header=|icon_hash=|title=|cert=)/i;
  if (!validFofaStart.test(fingerprint)) {
    throw new Error(
      '大模型返回的指纹格式不符合要求（应以 body=、header=、icon_hash=、title= 或 cert= 开头）。抓取已成功，可重试或更换更快/更稳的模型（如 Qwen3.5-27B）。',
    );
  }

  if (!fofaQuery || fofaQuery.trim() === '') {
    fofaQuery = fingerprint;
  } else {
    fofaQuery = fofaQuery.replace(/\s+/g, ' ').trim();
    fofaQuery = fofaQuery.replace(/\\\\"/g, '\\"');
    // 只处理纯域名（如 body="example.com"），不碰独特路径（如 g.alicdn.com）
    fofaQuery = fofaQuery.replace(
      /\s*&&\s*body="[^"/ ]+\.(com|cn|net|org)"\s*/gi,
      '',
    );
    fofaQuery = fofaQuery.trim();
  }

  // 防过度过滤：fingerprint 有 && 但 fofaQuery 没有时，用 fingerprint
  if (fingerprint.includes('&&') && !fofaQuery.includes('&&')) {
    fofaQuery = fingerprint;
  }

  return {
    fingerprint,
    fofaQuery: fofaQuery || fingerprint,
  };
}

export async function generateFingerprint(
  request: LlmFingerprintRequest,
): Promise<LlmFingerprintResponse> {
  return await callSiliconFlow(request);
}


