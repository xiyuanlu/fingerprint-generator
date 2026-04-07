import {
  createContext,
  type ReactNode,
  useContext,
  useReducer,
  useEffect,
} from 'react';
import type { AppAction, AppState } from './AppTypes';
import { appReducer, createInitialState } from './AppReducer';
import {
  saveCustomCategories,
  saveNotebookItems,
  saveUserSettings,
} from '../storage';

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  const [state, dispatch] = useReducer(appReducer, undefined, createInitialState);

  useEffect(() => {
    saveNotebookItems(state.notebookItems);
    saveCustomCategories(
      state.categories.filter(
        (category) =>
          category !== 'CMS' &&
          category !== 'Switch' &&
          category !== 'OS' &&
          category !== 'Gov',
      ),
    );
    saveUserSettings(state.userSettings);
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return ctx;
}

