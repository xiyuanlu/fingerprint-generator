import { useState } from 'react';

export const useLLM = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (input: string, signal?: AbortSignal): Promise<string> => {
    setLoading(true);
    setError(null);
    
    const apiKey = localStorage.getItem('apiKey') || '';
    const model = localStorage.getItem('selectedModel') || 'deepseek-ai/DeepSeek-V3';
    const endpoint = import.meta.env.VITE_SILICONFLOW_ENDPOINT || 'https://api.siliconflow.cn/v1/chat/completions';

    if (!apiKey) {
      setError('请先在设置中配置 API Key');
      setLoading(false);
      throw new Error('API Key missing');
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: 'system',
              content: '你是一个专业的 FOFA 指纹生成助手。请根据用户提供的 URL 或 HTML 片段，提取高辨识度、低误报的 FOFA 查询语法指纹。只返回 FOFA 语法，不要包含解释。'
            },
            {
              role: 'user',
              content: input
            }
          ],
          stream: false
        }),
        signal
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `API Error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content || '';
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError('已取消生成');
      } else {
        setError(err.message || '生成失败');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { generate, loading, error };
};
