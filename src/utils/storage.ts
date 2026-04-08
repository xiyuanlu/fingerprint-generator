import { STORAGE_KEYS } from './constants';

export const storage = {
  getApiKey: () => localStorage.getItem(STORAGE_KEYS.API_KEY) || '',
  setApiKey: (key: string) => localStorage.setItem(STORAGE_KEYS.API_KEY, key),
  
  getProxyUrl: () => localStorage.getItem(STORAGE_KEYS.PROXY_URL) || '',
  setProxyUrl: (url: string) => localStorage.setItem(STORAGE_KEYS.PROXY_URL, url),
  
  getModel: () => localStorage.getItem(STORAGE_KEYS.MODEL) || 'deepseek-ai/DeepSeek-V3',
  setModel: (model: string) => localStorage.setItem(STORAGE_KEYS.MODEL, model),

  getNotebook: () => {
    const data = localStorage.getItem(STORAGE_KEYS.NOTEBOOK);
    return data ? JSON.parse(data) : [];
  },
  setNotebook: (data: any[]) => localStorage.setItem(STORAGE_KEYS.NOTEBOOK, JSON.stringify(data)),
};
