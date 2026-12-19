import React from 'react';
import { AccountView } from './components/AccountView';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { InvoiceModal } from './components/InvoiceModal';
import { ProductDetailView } from './components/ProductDetailView';
import { ShopView } from './components/ShopView';
import { SocialFloatingButtons } from './components/SocialFloatingButtons';
import {
  LookbookView,
  SizeGuideModal,
  SizeGuideView,
  StoryView,
} from './components/StaticViews';
import { StoreProvider, useStore } from './context/StoreContext';

const StoreShell: React.FC = () => {
  const { route, toastMessage } = useStore();

  return (
    <div className="min-h-screen w-full bg-beige text-ink flex flex-col">
      <Header />

      <div className="flex-1">
        {route === 'home' && <HomeView />}
        {(route === 'shop' || route === 'search') && <ShopView />}
        {route === 'product' && <ProductDetailView />}
        {route === 'lookbook' && <LookbookView />}
        {route === 'story' && <StoryView />}
        {route === 'size-guide' && <SizeGuideView />}
        {(route === 'account' || route === 'orders') && <AccountView />}
        {route === 'admin' && <AdminView />}
      </div>

      <Footer />

      <SocialFloatingButtons />

      <CartDrawer />
      <CheckoutModal />
      <InvoiceModal />
      <SizeGuideModal />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-cta text-ivory text-[12.5px] font-medium shadow-[0_10px_28px_rgba(20,25,31,0.28)] whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <StoreShell />
    </StoreProvider>
  );
}
