export const AVAILABLE_MODELS = [
  { label: 'DeepSeek-V3', value: 'deepseek-ai/DeepSeek-V3', context: 64000 },
  { label: 'Qwen2.5-72B-Instruct', value: 'Qwen/Qwen2.5-72B-Instruct', context: 131072 },
  { label: 'Qwen2.5-7B-Instruct', value: 'Qwen/Qwen2.5-7B-Instruct', context: 131072 },
  { label: 'GLM-4-Flash', value: 'THUDM/glm-4-flash', context: 128000 },
  { label: 'Kimix (Moonshot)', value: 'MoonshotAI/Kimi-Moonlight-v1-8k', context: 8192 },
];

export const DEFAULT_MODEL = 'deepseek-ai/DeepSeek-V3';

export const STORAGE_KEYS = {
  API_KEY: 'fingerprint_api_key',
  PROXY_URL: 'fingerprint_proxy_url',
  MODEL: 'fingerprint_model',
  NOTEBOOK: 'fingerprint_notebook',
};
