/**
 * 硅基流动（SiliconFlow）可选大模型列表，用于网页端切换。
 */
export interface SiliconFlowModelOption {
  value: string;
  label: string;
}

export const SILICONFLOW_MODEL_DEFAULT = 'Pro/zai-org/GLM-5';

export const SILICONFLOW_MODELS: SiliconFlowModelOption[] = [
  // 智谱 / 月之暗面
  { value: 'Pro/zai-org/GLM-5', label: 'GLM-5 (智谱 旗舰)' },
  { value: 'Pro/zai-org/GLM-4.7', label: 'GLM-4.7 (智谱)' },
  { value: 'Pro/moonshotai/Kimi-K2.5', label: 'Kimi-K2.5 (月之暗面)' },
  // DeepSeek（速度与准确度平衡推荐）
  { value: 'deepseek-ai/DeepSeek-V3.2', label: 'DeepSeek-V3.2' },
  { value: 'Pro/deepseek-ai/DeepSeek-V3.2', label: 'DeepSeek-V3.2 (Pro)' },
  { value: 'deepseek-ai/DeepSeek-V3.1-Terminus', label: 'DeepSeek-V3.1-Terminus (推荐·速度)' },
  { value: 'Pro/deepseek-ai/DeepSeek-V3.1-Terminus', label: 'DeepSeek-V3.1-Terminus (Pro)' },
  { value: 'deepseek-ai/DeepSeek-V3', label: 'DeepSeek-V3' },
  { value: 'deepseek-ai/DeepSeek-R1', label: 'DeepSeek-R1 (推理)' },
  { value: 'Pro/deepseek-ai/DeepSeek-R1', label: 'DeepSeek-R1 (Pro)' },
  // Qwen 3.5
  { value: 'Qwen/Qwen3.5-397B-A17B', label: 'Qwen3.5-397B-A17B' },
  { value: 'Qwen/Qwen3.5-122B-A10B', label: 'Qwen3.5-122B-A10B' },
  { value: 'Qwen/Qwen3.5-35B-A3B', label: 'Qwen3.5-35B-A3B' },
  { value: 'Qwen/Qwen3.5-27B', label: 'Qwen3.5-27B (推荐·速度)' },
  { value: 'Qwen/Qwen3.5-9B', label: 'Qwen3.5-9B (最快)' },
  { value: 'Qwen/Qwen3.5-4B', label: 'Qwen3.5-4B (通义·轻量 4B/256K)' },
  // Qwen 2.5
  { value: 'Pro/Qwen/Qwen2.5-7B-Instruct', label: 'Qwen2.5-7B-Instruct (阿里云·通用助手)' },
  // 百度 PaddleOCR
  { value: 'PaddlePaddle/PaddleOCR-VL-1.5', label: 'PaddleOCR-VL-1.5 (百度·OCR/文档)' },
];
