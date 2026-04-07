export type AssetCategoryBase = 'CMS' | 'Switch' | 'OS' | 'Gov';

export type AssetCategory = AssetCategoryBase | string;

export type FingerprintSourceType = 'single' | 'batch' | 'feedback';

export interface FeedbackIteration {
  round: number;
  feedbackText: string;
  fingerprint: string;
  fofaQuery: string;
  fofaUrl: string;
  createdAt: string;
}

export interface FingerprintResult {
  id: string;
  sourceType: FingerprintSourceType;
  url?: string;
  assetName?: string;
  category?: AssetCategory;
  htmlSnippet: string;
  fingerprint: string;
  fofaQuery: string;
  fofaUrl: string;
  iterations: FeedbackIteration[];
  createdAt: string;
}

export interface NotebookItem {
  id: string;
  urlOrAssetName: string;
  originalFingerprint: string;
  feedbackHistory: FeedbackIteration[];
  category?: AssetCategory;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface UserSettings {
  llmApiKey?: string;
  defaultCategory?: AssetCategory;
  /** 硅基流动大模型 ID，用于网页端切换模型 */
  siliconFlowModel?: string;
  /** 抓取页面用的代理根地址，如 http://192.168.1.100:8787，留空则直连或使用构建时环境变量 */
  proxyBaseUrl?: string;
}

export interface AppState {
  currentCategory: AssetCategory | null;
  categories: AssetCategory[];
  results: Record<string, FingerprintResult>;
  cacheByUrl: Record<string, string>;
  notebookItems: NotebookItem[];
  activeFingerprintId?: string;
  userSettings: UserSettings;
}

export type AppAction =
  | { type: 'SET_CURRENT_CATEGORY'; payload: AssetCategory | null }
  | { type: 'SET_CATEGORIES'; payload: AssetCategory[] }
  | { type: 'UPSERT_RESULT'; payload: { result: FingerprintResult } }
  | { type: 'SET_ACTIVE_FINGERPRINT'; payload: string | null }
  | { type: 'ADD_NOTEBOOK_ITEM'; payload: NotebookItem }
  | { type: 'UPDATE_NOTEBOOK_ITEM'; payload: Partial<NotebookItem> & { id: string } }
  | { type: 'DELETE_NOTEBOOK_ITEM'; payload: string }
  | { type: 'SET_USER_SETTINGS'; payload: Partial<UserSettings> }
  | { type: 'HYDRATE_STATE'; payload: Partial<AppState> };

