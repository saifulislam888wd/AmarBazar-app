import { useEffect, useRef, useState } from 'react';
import BaseLayout from '../../../shared/ui/layouts/BaseLayout/BaseLayout';
import Header from './Header';
import Sidebar from './Sidebar/Sidebar';
import ShoppingCart from '../components/(storefront)/cart/Cart';
import CustomerSupportWidget from '../app/Customer/CustomerSupportWidget';
import CustomerAudioAnnouncement from '../components/(storefront)/Announcement/CustomerAudioAnnouncement';
import CustomerAnnouncement from '../app/Customer/CustomerAnnouncement';
import { useCart } from '../context/CartContext';
import Footer from './Footer';
import Breadcrumb3D from '../../../shared/ui/components/navigation/Breadcrumb';

const MasterLayout = ({
  children,
  breadcrumbItems = [],
  activeTab,
  setActiveTab,
  wishlistCount = 0,
  onOpenAuth,
  categories = [],
  handleBack,
  productFilters,
  setProductFilters,
  brands = [],
  maxProductPrice = 100000,
  floatingAction,
}) => {
  const [isCartPinned, setIsCartPinned] = useState(false);
  const { isCartOpen, setIsCartOpen } = useCart();
  const returnTabRef = useRef('home');

  useEffect(() => {
    if (activeTab === 'cart') setIsCartOpen(true);
  }, [activeTab, setIsCartOpen]);

  const toggleCart = () => {
    if (isCartOpen) {
      setIsCartOpen(false);
      if (activeTab === 'cart') setActiveTab(returnTabRef.current || 'home');
      return;
    }

    if (activeTab !== 'cart') returnTabRef.current = activeTab || 'home';
    setIsCartOpen(true);
    setActiveTab('cart');
  };

  const closeCart = () => {
    setIsCartOpen(false);
    setIsCartPinned(false);
    if (activeTab === 'cart') setActiveTab(returnTabRef.current || 'home');
  };

  const handlePinToggle = () => {
    if (isCartPinned) {
      closeCart();
    } else {
      setIsCartPinned(true);
      setIsCartOpen(true);
    }
  };

  return (
    <BaseLayout 
      defaultSidebarPinned
      sidebarContent={({ isPinned, setIsPinned, setHeaderAction, isVisible, onToggleVisibility }) => (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isPinned={isPinned}
          setIsPinned={setIsPinned}
          setHeaderAction={setHeaderAction}
          isVisible={isVisible}
          onToggleVisibility={onToggleVisibility}
          categories={categories}
          productFilters={productFilters}
          setProductFilters={setProductFilters}
          brands={brands}
          maxProductPrice={maxProductPrice}
        />
      )}
      headerContent={({ isSidebarVisible, onToggleSidebar }) => (
        <Header
          setActiveTab={setActiveTab}
          activeTab={activeTab}
          toggleCart={toggleCart}
          wishlistCount={wishlistCount}
          onOpenAuth={onOpenAuth}
          handleBack={handleBack}
          isSidebarVisible={isSidebarVisible}
          onToggleSidebar={onToggleSidebar}
        />
      )}
      headerActions={({ isSidebarVisible, onToggleSidebar }) => ({
        onBack: handleBack,
        onGoHome: () => setActiveTab('home'),
        isSidebarVisible,
        onToggleSidebar,
      })}
      footerContent={<Footer />}
      asideContent={(isCartOpen || isCartPinned) && (
        <aside className={`transition-all duration-300 ${isCartPinned ? 'relative w-80 shrink-0 sm:w-96' : 'w-0'}`}>
          <ShoppingCart
            onRequireAuth={onOpenAuth}
            isPinned={isCartPinned}
            onPinToggle={handlePinToggle}
            onClose={closeCart}
          />
        </aside>
      )}
      floatingAction={
        <>
          <CustomerAudioAnnouncement />
          {floatingAction || <CustomerSupportWidget onRequireAuth={onOpenAuth} />}
        </>
      }
    >
      <CustomerAnnouncement />
      {breadcrumbItems.length > 0 && (
        <div className="mb-4">
          <Breadcrumb3D items={breadcrumbItems} />
        </div>
      )}
      {children}
    </BaseLayout>
  );
};

export default MasterLayout;
