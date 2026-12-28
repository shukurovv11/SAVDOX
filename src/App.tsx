import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppSettingsProvider } from './hooks/useAppSettings';
import { AuthProvider } from './hooks/useAuth';
import { CartProvider } from './hooks/useCart';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { MerchantPage } from './pages/MerchantPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { StorePage } from './pages/StorePage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppSettingsProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/store/:slug" element={<StorePage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-success" element={<OrderSuccessPage />} />
              <Route path="/merchant" element={<MerchantPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </AppSettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
