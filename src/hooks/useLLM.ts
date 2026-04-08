import { useState } from 'react';

export interface LLMConfig {
  apiKey: string;
  endpoint?: string;
  model: string;
}

export const useLLM = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (prompt: string, config: LLMConfig, signal?: AbortSignal): Promise<string> => {
    setLoading(true);
    setError(null);
    
    const endpoint = config.endpoint || "https://api.siliconflow.cn/v1/chat/completions";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            {
              role: "system",
              content: "你是一个资深的网络安全专家，擅长编写 FOFA 指纹。请根据提供的 HTML 内容或 URL 特征，提取高辨识度、低误报的 FOFA 查询语法。只返回 FOFA 语法，不要包含任何解释。"
            },
            {
              role: "user",
              content: prompt
            }
          ],
          stream: false,
        }),
        signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API Error ${response.status}: ${errText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content || "";
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError("用户取消操作");
      } else {
        setError(err.message || "未知错误");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { generate, loading, error };
};