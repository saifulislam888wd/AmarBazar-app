// path: src/components/CategoryItem.jsx

import React, { useCallback, useMemo } from 'react';

const getCategoryImage = (item) => {
  const candidates = [
    item.backgroundImage,
    item.background_image,
    item.image,
    item.imageUrl,
    item.image_url,
  ];
  return candidates.find((value) => typeof value === 'string' && /^https?:\/\/|^\/|^data:image\//i.test(value.trim())) || '';
};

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
}) => {
  const itemId = item.id || item._id;
  const isGiftOffer = /^gift\s*offers?$/i.test(String(item.name || '').trim());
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
  const categoryImage = getCategoryImage(item);

  const handleClick = useCallback((e) => {
    e.stopPropagation();

    if (isGiftOffer) {
      setActiveTab('offers');
      return;
    }

    if (level === 1 && setIsPinned) {
      setIsPinned(true);
    }

    if (level === 1) {
      setActiveTab(`main-${itemId}`);
    } else if (level === 2) {
      setActiveTab(`sub-${item.parentId || 'main'}-${itemId}`);
    } else if (level === 3) {
      setActiveTab(hasChildren ? `deep-${itemId}` : itemId);
    }

    if (hasChildren) {
      toggleState(level, itemId);
    }
  }, [level, isExpanded, setIsPinned, hasChildren, toggleState, item, itemId, isGiftOffer, setActiveTab]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e);
    }
  }, [handleClick]);

  const levelClasses = useMemo(() => ({
    1: `flex items-center justify-between px-1 py-1 rounded-lg cursor-pointer transition-all duration-200 text-sm mb-1 relative ${isVisualActive ? 'bg-slate-800/60 text-white font-semibold' : 'hover:bg-slate-800/50 hover:text-white'} ${activeTab === itemId || isDirectActive ? 'text-orange-400 font-bold' : ''}`,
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
        <div className="flex min-w-0 items-center gap-1 truncate pl-1">
          {level === 1 && (
            categoryImage ? (
              <img
                src={categoryImage}
                alt=""
                aria-hidden="true"
                className="h-8 w-8 shrink-0 self-center rounded-md border-2 border-slate-600/80 object-cover object-center shadow-sm"
              />
            ) : (
              <span className="h-8 w-8 shrink-0 self-center rounded-md border-2 border-slate-600/80 bg-slate-800/70" aria-hidden="true" />
            )
          )}
          <span className={`tracking-wide truncate ${level === 1 ? 'block w-full' : ''}`}>{item.name}</span>
        </div>
        {(level === 1 ? isExpanded : true) && hasChildren && (
          <span className={`text-[9px] text-slate-500 transition-transform duration-200 ml-auto shrink-0 ${isOpen ? 'rotate-180 text-orange-400' : ''}`}>â–¼</span>
        )}
      </div>

      {hasChildren && (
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
                        onClick={(e) => { e.stopPropagation(); setActiveTab(deepSubId); }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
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
