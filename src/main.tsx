import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'antd';
import App from './App.tsx';
import { appTheme } from './theme/antdTheme';
import './styles/global.css';
import { AppProvider } from './context/AppContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider theme={appTheme}>
      <AppProvider>
        <App />
      </AppProvider>
    </ConfigProvider>
  </StrictMode>,
);
