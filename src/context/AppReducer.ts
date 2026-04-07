import type { AppAction, AppState } from './AppTypes';
import { loadCustomCategories, loadNotebookItems, loadUserSettings } from '../storage';

export function createInitialState(): AppState {
  const notebookItems = loadNotebookItems();
  const customCategories = loadCustomCategories();
  const userSettings = loadUserSettings();

  return {
    currentCategory: null,
    categories: ['CMS', 'Switch', 'OS', 'Gov', ...customCategories],
    results: {},
    cacheByUrl: {},
    notebookItems,
    activeFingerprintId: undefined,
    userSettings,
  };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CURRENT_CATEGORY':
      return { ...state, currentCategory: action.payload };
    case 'SET_CATEGORIES':
      return { ...state, categories: action.payload };
    case 'UPSERT_RESULT': {
      const { result } = action.payload;
      const results = { ...state.results, [result.id]: result };
      const cacheByUrl =
        result.url != null
          ? { ...state.cacheByUrl, [result.url]: result.id }
          : state.cacheByUrl;
      return {
        ...state,
        results,
        cacheByUrl,
        activeFingerprintId: result.id,
      };
    }
    case 'SET_ACTIVE_FINGERPRINT':
      return { ...state, activeFingerprintId: action.payload ?? undefined };
    case 'ADD_NOTEBOOK_ITEM':
      return {
        ...state,
        notebookItems: [...state.notebookItems, action.payload],
      };
    case 'UPDATE_NOTEBOOK_ITEM': {
      const updated = state.notebookItems.map((item) =>
        item.id === action.payload.id ? { ...item, ...action.payload } : item,
      );
      return { ...state, notebookItems: updated };
    }
    case 'DELETE_NOTEBOOK_ITEM':
      return {
        ...state,
        notebookItems: state.notebookItems.filter(
          (item) => item.id !== action.payload,
        ),
      };
    case 'SET_USER_SETTINGS':
      return { ...state, userSettings: { ...state.userSettings, ...action.payload } };
    case 'HYDRATE_STATE':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

