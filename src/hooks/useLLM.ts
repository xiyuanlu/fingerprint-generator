import { useState, useRef } from 'react';

interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface UseLLMOptions {
  apiKey: string;
  model: string;
  baseUrl?: string;
  systemPrompt?: string;
}

interface UseLLMReturn {
  generate: (prompt: string) => Promise<string>;
  loading: boolean;
  error: string | null;
  cancel: () => void;
}

export const useLLM = (options: UseLLMOptions): UseLLMReturn => {
  const { apiKey, model, baseUrl = 'https://api.siliconflow.cn/v1', systemPrompt } = options;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const generate = async (prompt: string): Promise<string> => {
    setLoading(true);
    setError(null);
    abortControllerRef.current = new AbortController();

    try {
      const messages: LLMMessage[] = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          stream: false,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `API Error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || '';
    } catch (e: any) {
      if (e.name === 'AbortError') {
        setError('操作已取消');
      } else {
        setError(e.message || '生成失败');
      }
      throw e;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const cancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  return { generate, loading, error, cancel };
};
