import BaseLayout from '../../../shared/ui/layouts/BaseLayout/BaseLayout';
import Header from './Header';
import Sidebar from './Sidebar/Sidebar';
import Footer from './Footer';

const MasterLayout = ({
  children,
  activeTab,
  setActiveTab,
  wishlistCount = 0,
  onOpenAuth,
  categories = [],
  handleBack,
  productFilters,
  setProductFilters,
  brands = [],
  floatingAction,
}) => {
  return (
    <BaseLayout
      sidebarContent={({ isPinned, setIsPinned, isVisible, onToggleVisibility }) => (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isPinned={isPinned}
          setIsPinned={setIsPinned}
          isVisible={isVisible}
          onToggleVisibility={onToggleVisibility}
          categories={categories}
          productFilters={productFilters}
          setProductFilters={setProductFilters}
          brands={brands}
        />
      )}
      headerContent={({ isSidebarVisible, onToggleSidebar }) => (
        <Header
          setActiveTab={setActiveTab}
          activeTab={activeTab}
          wishlistCount={wishlistCount}
          onOpenAuth={onOpenAuth}
          handleBack={handleBack}
          isSidebarVisible={isSidebarVisible}
          onToggleSidebar={onToggleSidebar}
        />
      )}
      headerActions={({ isSidebarVisible, onToggleSidebar }) => ({
        onBack: handleBack,
        onGoHome: () => setActiveTab('admin-dashboard'),
        isSidebarVisible,
        onToggleSidebar,
      })}
      footerContent={<Footer />}
      floatingAction={floatingAction}
    >
      {children}
    </BaseLayout>
  );
};

export default MasterLayout;
