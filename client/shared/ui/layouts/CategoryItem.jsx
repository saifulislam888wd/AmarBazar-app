// path: src/components/CategoryItem.jsx

import React, { useCallback, useMemo } from 'react';

const CategoryItem = React.memo(({ 
  item, 
  level = 1, 
  isExpanded, 
  setIsPinned, 
  activeTab, 
  setActiveTab, 
  openStates, 
  toggleState, 
  isTabActive,
  isOfficeControlItem = false,
  isOfficeControlUnlocked = false,
  onRequestOfficeControlAccess,
}) => {
  const itemId = item.id || item._id;
  const isGiftOffer = /^gift\\s*offers?$/i.test(String(item.name || '').trim());
  const isOpen = !!openStates[level]?.[itemId];
  const isDirectActive = isGiftOffer ? activeTab === 'offers' : isTabActive(level === 1 ? 'main' : level === 2 ? 'sub' : 'deep', itemId);

  const hasActiveChild = useMemo(() => {
    if (!item.children || item.children.length === 0) return false;
    return item.children.some(child => {
      const childId = child.id || child._id;
      return isTabActive(level === 1 ? 'sub' : level === 2 ? 'deep' : 'prod', childId) ||
        child.children?.some(subChild => isTabActive('prod', subChild.id || subChild._id));
    });
  }, [item.children, level, isTabActive]);

  const shouldShowDot = (level === 2 || level === 3) && (isDirectActive || hasActiveChild);
  const isVisualActive = isDirectActive || isOpen;
  const hasChildren = item.children && item.children.length > 0;
  const isProtectedOfficeItem = isOfficeControlItem || itemId === 'AdminStaff';

  const handleClick = useCallback((e) => {
    e.stopPropagation();

    if (isProtectedOfficeItem && !isOfficeControlUnlocked) {
      onRequestOfficeControlAccess?.();
      return;
    }
    
    if (isGiftOffer) {
      setActiveTab('offers');
      return;
    }

    if (level === 1 && !isExpanded && setIsPinned) {
      setIsPinned(true);
      toggleState(1, itemId, true);
      if (itemId === 'AdminStaff') setActiveTab('AdminStaffOverview');
      return;
    }

    if (itemId === 'AdminStaff') {
      if (hasChildren) toggleState(level, itemId);
      setActiveTab('AdminStaffOverview');
      return;
    }
    
    if (hasChildren) {
      toggleState(level, itemId);
    }
    
    // à¦¯à¦¦à¦¿ à¦†à¦‡à¦Ÿà§‡à¦®à§‡à¦° à¦†à¦‡à¦¡à¦¿ à¦¸à¦°à¦¾à¦¸à¦°à¦¿ 'Product Add' à¦¬à¦¾ 'CategoryAdd' à¦¹à¦¯à¦¼, à¦¤à¦¬à§‡ à¦¸à§‡à¦Ÿà¦¿ à¦¹à§à¦¬à¦¹à§ à¦ªà¦¾à¦¸ à¦¹à¦¬à§‡
    if (itemId === 'ProductsAdd') {
      setActiveTab('Product Add');
    } else if (itemId === 'Product Add' || itemId === 'CategoryAdd' || itemId === 'BrandAdd' || itemId === 'AdminProducts' || itemId === 'AdminCustomers' || itemId === 'CustomerAudioAnnouncement' || itemId === 'AdminHeroSlides' || itemId === 'AdminGifts' || itemId === 'AdminCustomerView' || itemId === 'AdminDashboard' || itemId === 'LiveTraffic' || itemId === 'SalesReport' || itemId === 'AdminEmployeeManagement' || itemId === 'AdminEmployees' || itemId === 'AdminAccountEmployees' || itemId === 'AdminEmployeePositions' || itemId === 'AdminEmployeeApplications' || itemId === 'Adminapprovalrequest' || itemId === 'AdminAddEmployee' || itemId === 'AdminCircularApplication' || itemId === 'AdminAllApplicants' || itemId === 'Rank' || itemId === 'AdminOfficeLevels' || itemId === 'AdminAccountSession' || itemId === 'AdminOrderAssignments' || itemId === 'AdminProductAssignments' || itemId === 'AdminStaffAssignments') {
      setActiveTab(itemId === 'AdminStaff' ? 'AdminStaffOverview' : itemId);
    } else if (itemId === 'AdminOrders') {
      setActiveTab('admin-orders');
    } else if (itemId === 'AdminChallans') {
      setActiveTab('admin-challans');
    } else if (itemId === 'AdminChat' || itemId === 'LiveChat') {
      setActiveTab('admin-chat');
    } else if (itemId === 'FinancialTransaction' || itemId === 'Financial') {
      setActiveTab('Financial');
    } else if (itemId === 'Product') {
      setActiveTab('Product');
    } else if (itemId === 'Order') {
      setActiveTab('Order');
    } else if (level === 1) {
      setActiveTab(`main-${itemId}`);
    } else if (level === 2) {
      setActiveTab(`sub-${item.parentId || 'main'}-${itemId}`);
    } else if (level === 3) {
      setActiveTab(hasChildren ? `deep-${itemId}` : itemId);
    }
  }, [level, isExpanded, setIsPinned, hasChildren, toggleState, item, itemId, isGiftOffer, setActiveTab, isProtectedOfficeItem, isOfficeControlUnlocked, onRequestOfficeControlAccess]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e);
    }
  }, [handleClick]);

  const levelClasses = useMemo(() => ({
    1: `flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all duration-200 text-sm mb-1 relative ${isVisualActive ? 'bg-slate-800/60 border-l-2 border-r-2 border-orange-500 text-white font-semibold' : 'hover:bg-slate-800/50 hover:text-white'} ${activeTab === itemId || isDirectActive ? 'text-orange-400 font-bold' : ''}`,
    2: `flex items-center justify-between p-1.5 pl-2 rounded-md hover:bg-slate-800/30 cursor-pointer text-[13px] transition-all duration-150 pr-2 relative group ${shouldShowDot ? 'text-orange-400 font-bold' : isVisualActive ? 'text-orange-400/80 font-semibold' : 'text-slate-400 hover:text-slate-200'}`,
    3: `flex items-center justify-between p-1.5 pl-2 rounded text-[12px] cursor-pointer transition-all duration-150 pr-2 relative ${activeTab === itemId || isDirectActive || isTabActive('prod', itemId) ? 'text-amber-400 font-bold bg-slate-800/30' : isVisualActive ? 'text-amber-400/80 font-semibold bg-slate-800/10' : 'text-slate-400 hover:text-slate-200'}`
  }), [isVisualActive, isDirectActive, shouldShowDot, isTabActive, itemId, activeTab]);

  return (
    <div className={level === 1 ? 'mb-1 relative' : 'relative'}>
      {shouldShowDot && level === 2 && <div className="absolute -left-2.5 top-2.5 w-1.5 h-1.5 rounded-full bg-orange-500 ring-2 ring-slate-900 z-10" />}
      {(activeTab === itemId || isDirectActive || isTabActive('prod', itemId)) && level === 3 && <div className="absolute -left-2.25 top-2.25 w-1.5 h-1.5 rounded-full bg-amber-400 ring-2 ring-slate-900 z-10" />}

      <div 
        role="button" 
        tabIndex={0} 
        onClick={handleClick} 
        onKeyDown={handleKeyDown}
        className={levelClasses[level] || ''}
      >
        <div className="flex items-center gap-3 truncate pl-1">
          {item.icon && <span className="text-lg filter drop-shadow-sm shrink-0">{item.icon}</span>}
          {(level === 1 ? isExpanded : true) && <span className="tracking-wide truncate">{item.name}</span>}
        </div>
        {(level === 1 ? isExpanded : true) && hasChildren && (
          <span className={`text-[9px] text-slate-500 transition-transform duration-200 ml-auto shrink-0 ${isOpen ? 'rotate-180 text-orange-400' : ''}`}>â–¼</span>
        )}
      </div>

      {hasChildren && (!isProtectedOfficeItem || isOfficeControlUnlocked) && (
        <div className={`grid transition-all duration-300 ease-in-out ${(level === 1 ? isExpanded : true) && isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 overflow-hidden'}`}>
          <div className="overflow-hidden">
            {level === 3 ? (
              <div className="relative pl-2 ml-2 mt-0.5 border-l border-slate-800/60 space-y-0.5 bg-slate-950/20 rounded-r-md py-1">
                {item.children.map((deepSub) => {
                  const deepSubId = deepSub.id || deepSub._id;
                  return (
                    <div key={deepSubId} className="relative">
                      {(activeTab === deepSubId || isTabActive('prod', deepSubId)) && <div className="absolute -left-2.5 top-2 w-1 h-1 rounded-full bg-orange-400 ring-1 ring-slate-900 z-10" />}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => { e.stopPropagation(); if (isProtectedOfficeItem && !isOfficeControlUnlocked) { onRequestOfficeControlAccess?.(); return; } setActiveTab(deepSubId); }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            if (isProtectedOfficeItem && !isOfficeControlUnlocked) { onRequestOfficeControlAccess?.(); return; }
                            setActiveTab(deepSubId);
                          }
                        }}
                        className={`p-1 pl-2 text-[11px] block rounded hover:bg-slate-800/40 cursor-pointer transition-all duration-150 ${activeTab === deepSubId || isTabActive('prod', deepSubId) ? 'text-orange-400 font-bold bg-slate-800/50' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        {deepSub.name}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={`relative mt-1 border-l border-slate-800/80 space-y-1 ${level === 1 ? 'pl-1.5 ml-4' : 'pl-1.5 ml-2'}`}>
                {item.children.map((child) => {
                  const childId = child.id || child._id;
                  return (
                    <CategoryItem
                      key={childId}
                      item={{ ...child, id: childId, parentId: itemId }}
                      level={level + 1}
                      isExpanded={isExpanded}
                      setIsPinned={setIsPinned}
                      activeTab={activeTab}
                      setActiveTab={setActiveTab}
                      openStates={openStates}
                      toggleState={toggleState}
                      isTabActive={isTabActive}
                      isOfficeControlItem={isProtectedOfficeItem}
                      isOfficeControlUnlocked={isOfficeControlUnlocked}
                      onRequestOfficeControlAccess={onRequestOfficeControlAccess}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

CategoryItem.displayName = 'CategoryItem';

export default CategoryItem;
