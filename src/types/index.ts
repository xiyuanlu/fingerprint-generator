export interface Model {
  id: string;
  name: string;
  contextWindow: number;
}

export interface Fingerprint {
  id: string;
  query: string;
  source: string;
  timestamp: number;
}

export const AVAILABLE_MODELS: Model[] = [
  { id: "deepseek-ai/DeepSeek-V3", name: "DeepSeek-V3", contextWindow: 64000 },
  { id: "Qwen/Qwen2.5-72B-Instruct", name: "Qwen2.5-72B", contextWindow: 32768 },
  { id: "THUDM/glm-4-9b-chat", name: "GLM-4-9B", contextWindow: 128000 },
  { id: "01-ai/Yi-1.5-34B-Chat", name: "Yi-1.5-34B", contextWindow: 16384 },
];