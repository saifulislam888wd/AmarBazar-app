import React, { useCallback, useMemo } from 'react';
import CategoryItem from '../CategoryItem';
import { ChevronsDown, ChevronsUp } from 'lucide-react';
import adminMenu from '../../data/sidebar/AdminSidebar.json';

// Collect every expandable menu item with its depth level
const getMenuLevels = (items = [], level = 1) => {
  const result = [];

  items.forEach((item) => {
    if (Array.isArray(item.children) && item.children.length > 0) {
      result.push({ level, id: item.id });
      result.push(...getMenuLevels(item.children, level + 1));
    }
  });

  return result;
};

const AdminSidebar = ({
  isExpanded,
  setIsPinned,
  activeTab,
  setActiveTab,
  openStates,
  toggleState,
  isTabActive,
  isOfficeControlUnlocked,
  onRequestOfficeControlAccess,
}) => {
  // All expandable menus from adminMenu JSON
  const expandableMenus = useMemo(() => getMenuLevels(adminMenu), []);

  // Check whether all expandable menus are open
  const areAllAdminMenusOpen = useMemo(() => {
    return (
      expandableMenus.length > 0 &&
      expandableMenus.every(({ level, id }) => Boolean(openStates?.[level]?.[id]))
    );
  }, [expandableMenus, openStates]);

  // Expand all menus
  const handleExpandAll = useCallback(() => {
    expandableMenus.forEach(({ level, id }) => {
      toggleState(level, id, true);
    });
  }, [expandableMenus, toggleState]);

  // Collapse all menus
  const handleCollapseAll = useCallback(() => {
    expandableMenus.forEach(({ level, id }) => {
      toggleState(level, id, false);
    });
  }, [expandableMenus, toggleState]);

  // Toggle all menus
  const toggleAllAdminMenus = useCallback(() => {
    if (areAllAdminMenusOpen) {
      handleCollapseAll();
    } else {
      handleExpandAll();
    }
  }, [areAllAdminMenusOpen, handleExpandAll, handleCollapseAll]);

  return (
    <div className="pt-1 border-t border-slate-800/60 px-1">
      {/* Sidebar Header */}
      {isExpanded && (
        <div className="flex items-center justify-between pl-3 mb-1">
          <p className="text-[15px] text-slate-500 font-extrabold uppercase tracking-widest">
            Admin Panelbar
          </p>

          {/* Expand / Collapse All */}
          <button
            type="button"
            onClick={toggleAllAdminMenus}
            aria-label={
              areAllAdminMenusOpen ? 'Collapse all admin menus' : 'Expand all admin menus'
            }
            title={areAllAdminMenusOpen ? 'Collapse All' : 'Expand All'}
            className=" flex items-center justify-center w-8 h-5
              bg-slate-500 dark:bg-slate-800
              hover:bg-slate-200 dark:hover:bg-slate-700
              text-slate-600 dark:text-slate-300 rounded-lg
              transition-all duration-200 active:scale-95
            "
          >
            {areAllAdminMenusOpen ? (
              <ChevronsUp size={16} />
            ) : (
              <ChevronsDown size={16} />
            )}
          </button>
        </div>
      )}

      {/* Admin Menu Items */}
      <div className="space-y-1">
        {adminMenu.map((item) => (
          <CategoryItem
            key={item.id}
            item={item}
            level={1}
            isExpanded={isExpanded}
            setIsPinned={setIsPinned}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            openStates={openStates}
            toggleState={toggleState}
            isTabActive={isTabActive}
            isOfficeControlItem={item.id === 'AdminStaff'}
            isOfficeControlUnlocked={isOfficeControlUnlocked}
            onRequestOfficeControlAccess={onRequestOfficeControlAccess}
          />
        ))}
      </div>
    </div>
  );
};

export default React.memo(AdminSidebar);
