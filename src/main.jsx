import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AuthProvider from './Providers/AuthProvider';
import LangProvider from './Providers/LangProvider';
import CartProvider from './features/cart/CartProvider';
import App from './App';
import SavingBar from './Components/SavingBar';
import ThemeApplier from './Components/ThemeApplier';
import ScrollManager from './Components/ScrollManager';
import { applyTheme } from './utils/theme';
import { applyMode } from './utils/mode';
import { getCachedSettings } from './utils/brand';
import './styles/index.css';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

// show the saved colours and shop name immediately (no green flash before the settings arrive)
const cached = getCachedSettings();
if (cached) {
  applyTheme(cached.theme, undefined, applyMode());
  queryClient.setQueryData(['public-settings'], cached, { updatedAt: 0 });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollManager />
        <AuthProvider>
          <LangProvider>
          <CartProvider>
            <ThemeApplier />
            <SavingBar />
            <App />
            <Toaster position="top-center" containerStyle={{ top: 16 }} toastOptions={{ duration: 3500 }} />
          </CartProvider>
          </LangProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
