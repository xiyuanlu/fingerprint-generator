import { useState } from 'react';

interface LLMConfig {
  apiKey: string;
  endpoint: string;
  model: string;
}

interface UseLLMReturn {
  generate: (prompt: string, signal?: AbortSignal) => Promise<string>;
  isLoading: boolean;
  error: string | null;
}

export const useLLM = (): UseLLMReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (prompt: string, signal?: AbortSignal): Promise<string> => {
    setIsLoading(true);
    setError(null);

    const apiKey = localStorage.getItem('fingerprint-generator-apikey') || '';
    const endpoint = localStorage.getItem('fingerprint-generator-endpoint') || 'https://api.siliconflow.cn/v1/chat/completions';
    const model = localStorage.getItem('fingerprint-generator-model') || 'deepseek-ai/DeepSeek-V3';

    if (!apiKey) {
      setError('请先设置 API Key');
      setIsLoading(false);
      throw new Error('API Key missing');
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: 'system', content: '你是一个资深的 FOFA 指纹生成专家。请根据提供的 HTML 内容或 URL，提取高辨识度、低误报的 FOFA 查询语法指纹。只输出 FOFA 语法，不要包含任何解释。' },
            { role: 'user', content: prompt }
          ],
          stream: false,
        }),
        signal,
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError('操作已取消');
      } else {
        setError(err.message || '生成失败');
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { generate, isLoading, error };
};