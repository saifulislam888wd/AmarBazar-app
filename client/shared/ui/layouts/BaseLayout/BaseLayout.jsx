
// client\shared\ui\layouts\BaseLayout\BaseLayout.jsx

import { useState } from 'react';
import HeaderLayout from '../Header';
import SidebarLayout from '../Sidebar';
import FooterLayout from '../Footer';

export default function BaseLayout({
  children,
  headerContent,
  sidebarContent,
  footerContent,
  floatingAction,
  asideContent,
  headerActions,
  defaultSidebarPinned = false,
}) {
  const [isSidebarPinned, setIsSidebarPinned] = useState(defaultSidebarPinned);
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [sidebarHeaderAction, setSidebarHeaderAction] = useState(null);
  const isSidebarExpanded = isSidebarPinned || isSidebarHovered;
  const sidebarWidth = !isSidebarVisible ? '0rem' : isSidebarPinned ? '16rem' : '3.5rem';
  const setSidebarPinned = (pinned) => {
    setIsSidebarPinned(pinned);
    if (!pinned) setIsSidebarHovered(false);
  };
  const toggleSidebar = () => {
    setIsSidebarVisible((visible) => {
      const nextVisible = !visible;
      if (!nextVisible) setIsSidebarHovered(false);
      return nextVisible;
    });
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-black/15 text-slate-200">
      <SidebarLayout
        isExpanded={isSidebarExpanded}
        isVisible={isSidebarVisible}
        isPinned={isSidebarPinned}
        setIsPinned={setSidebarPinned}
        headerAction={sidebarHeaderAction}
        onToggleVisibility={toggleSidebar}
        onMouseEnter={() => { if (isSidebarVisible) setIsSidebarHovered(true); }}
        onMouseLeave={() => setIsSidebarHovered(false)}
      >
        {typeof sidebarContent === 'function'
          ? sidebarContent({
              isPinned: isSidebarPinned,
              setIsPinned: setSidebarPinned,
              setHeaderAction: setSidebarHeaderAction,
              isVisible: isSidebarVisible,
              onToggleVisibility: toggleSidebar,
            })
          : sidebarContent}
      </SidebarLayout>

      <div className="relative flex min-h-screen min-w-0 flex-1 flex-col transition-[margin-left] duration-300" style={{ marginLeft: sidebarWidth }}>
        <HeaderLayout
          {...(typeof headerActions === 'function'
            ? headerActions({ isSidebarVisible, onToggleSidebar: toggleSidebar })
            : headerActions)}
          isSidebarVisible={isSidebarVisible}
          onToggleSidebar={toggleSidebar}
        >
          {typeof headerContent === 'function'
            ? headerContent({ isSidebarVisible, onToggleSidebar: toggleSidebar })
            : headerContent}
        </HeaderLayout>

        <div className="relative flex w-full flex-1 pt-16">
          <main className="min-w-0 flex-1 transition-all duration-300">
            <div className="w-full p-4 sm:p-6">
              {children}
            </div>
          </main>
          {asideContent}
        </div>

        <FooterLayout>{footerContent}</FooterLayout>
      </div>

      {floatingAction}
    </div>
  );
}
