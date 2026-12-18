// src/app/Admin/E-commerceSystems/ProductManagement/AddCategory.js

import { useState, useCallback, useEffect } from 'react';
import { 
  FolderPlus, Layers, Plus, Trash2, Edit3, Check, X,
  ChevronRight, Folder, FolderOpen, Search, ChevronsDown, ChevronsUp,
  Tag, Info, CopyPlus, ImagePlus, GripVertical, Copy, Download, Upload, Save
} from 'lucide-react';
import { categoryAPI, uploadAPI } from '../../../services/apiService';
import SwitchButton from '../../../../../shared/ui/components/buttons/SwitchButton';

const NEW_BADGE_DURATION = 7 * 24 * 60 * 60 * 1000; // ডিফল্ট: ৭ দিন

// প্রাথমিক ডাটা স্ট্রাকচার
const INITIAL_CATEGORIES = [
];

const reorderSiblings = (siblings, sourceId, targetId) => {
  const sourceIndex = siblings.findIndex((category) => category.id === sourceId);
  const targetIndex = siblings.findIndex((category) => category.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return null;

  const reordered = [...siblings];
  const [movedCategory] = reordered.splice(sourceIndex, 1);
  reordered.splice(targetIndex, 0, movedCategory);
  return reordered;
};

const replaceSiblingOrder = (nodes, parentId, reorderedSiblings) => {
  if (!parentId) return reorderedSiblings;

  return nodes.map((node) => {
    if (node.id === parentId) return { ...node, children: reorderedSiblings };
    if (node.children?.length) {
      return { ...node, children: replaceSiblingOrder(node.children, parentId, reorderedSiblings) };
    }
    return node;
  });
};

function mapCategoryTree(nodes) {
  const categoriesById = new Map(
    nodes.map((category) => {
      const id = String(category.id || category._id);
      return [id, { ...category, id, isActive: category.is_active !== false, children: [] }];
    })
  );
  const roots = [];

  categoriesById.forEach((category) => {
    const parent = categoriesById.get(String(category.parent_id || ''));
    if (parent) {
      parent.children.push(category);
    } else {
      roots.push(category);
    }
  });

  return roots;
}

const mapCategoryDatabaseJson = (nodes) => nodes.map((category) => ({
  _id: String(category._id || category.id || ''),
  name: category.name,
  description: category.description || null,
  icon: category.icon || null,
  background_image: category.backgroundImage || category.background_image || null,
  parent_id: category.parent_id || null,
  sort_order: Number(category.sort_order || 0),
  is_active: category.isActive !== false,
  subcategories: category.children?.length
    ? mapCategoryDatabaseJson(category.children)
    : [],
}));

const AddCategory = () => {
  const [categories, setCategories] = useState(() => INITIAL_CATEGORIES.slice(0, 0));
  const [isLoading, setIsLoading] = useState(true);
  const [requestError, setRequestError] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [isReordering, setIsReordering] = useState(false);
  const [draggedCategory, setDraggedCategory] = useState(null);
  const [dragOverCategoryId, setDragOverCategoryId] = useState(null);
  const [togglingCategoryId, setTogglingCategoryId] = useState(null);
  const [jsonCopied, setJsonCopied] = useState(false);
  const [categoryJsonDraft, setCategoryJsonDraft] = useState('');
  const [jsonDirty, setJsonDirty] = useState(false);
  const [isSyncingJson, setIsSyncingJson] = useState(false);

  // সকল আইডি বের করার হেলপার
  const getAllIds = useCallback((nodes) => {
    let ids = {};
    const traverse = (items) => {
      items.forEach((item) => {
        ids[item.id] = true;
        if (item.children?.length) traverse(item.children);
      });
    };
    traverse(nodes);
    return ids;
  }, []);

  // Expand / Collapse স্টেট
  const [openFolders, setOpenFolders] = useState({});

  // 🔹 মাল্টিপল "NEW" ব্যাজ ট্রাক করার জন্য অবজেক্ট স্টেট { [id]: true }
  const [newlyAddedIds, setNewlyAddedIds] = useState({});
  
  // 🔹 মাল্টিপল ক্যাটাগরির জন্য ২-সেকেন্ডের ব্যাকগ্রাউন্ড হাইলাইট স্টেট { [id]: true }
  const [highlightActiveIds, setHighlightActiveIds] = useState({});

  // স্ক্রোল করার জন্য লাস্ট এড হওয়া আইডি
  const [lastAddedIdForScroll, setLastAddedIdForScroll] = useState(null);

  // ফর্ম স্টেট
  const [categoryType, setCategoryType] = useState('parent'); // 'parent' | 'sub'
  const [categoryName, setCategoryName] = useState('');
  const [categoryIcon, setCategoryIcon] = useState('');
  const [categoryImageFile, setCategoryImageFile] = useState(null);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [liveSearchOpen, setLiveSearchOpen] = useState(false);
  const [liveSearchTerm, setLiveSearchTerm] = useState('');
  const [dropdownSearchTerm, setDropdownSearchTerm] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      setRequestError('');
      const { data } = await categoryAPI.getAllForAdmin();
      const categoryTree = mapCategoryTree(data || []);
      setCategories(categoryTree);
      setOpenFolders(getAllIds(categoryTree));
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Could not load categories from MongoDB.');
    } finally {
      setIsLoading(false);
    }
  }, [getAllIds]);

  const persistCategoryOrder = async (siblings, sourceId, targetId, parentId) => {
    const reorderedSiblings = reorderSiblings(siblings, sourceId, targetId);
    if (!reorderedSiblings || isReordering) return;

    setCategories((current) => replaceSiblingOrder(current, parentId, reorderedSiblings));
    setIsReordering(true);
    setRequestError('');
    setRequestMessage('');

    try {
      await categoryAPI.reorder(
        reorderedSiblings.map((category) => category.id),
        parentId,
      );
      setRequestMessage('ক্যাটাগরির নতুন ক্রম সংরক্ষণ হয়েছে।');
    } catch (error) {
      const message = error.response?.data?.message || 'ক্যাটাগরির ক্রম সংরক্ষণ করা যায়নি।';
      await loadCategories();
      setRequestError(message);
    } finally {
      setIsReordering(false);
      setDraggedCategory(null);
      setDragOverCategoryId(null);
    }
  };

  useEffect(() => {
    const loadTimer = setTimeout(loadCategories, 0);
    return () => clearTimeout(loadTimer);
  }, [loadCategories]);

  useEffect(() => {
    if (categoryType !== 'sub') {
      setDropdownSearchTerm('');
      setDropdownOpen(false);
    }
  }, [categoryType]);

  // ইন-লাইন এডিট স্টেট
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [editImageFile, setEditImageFile] = useState(null);
  const [removeEditImage, setRemoveEditImage] = useState(false);

  // ফোল্ডার টগল
  const toggleFolder = useCallback((id) => {
    setOpenFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  // সব ফোল্ডার খোলা / বন্ধ করা (পেরেন্ট এবং চাইল্ড এক সাথে)
  const expandAll = useCallback(() => {
    setOpenFolders(getAllIds(categories));
  }, [categories, getAllIds]);

  const collapseAll = useCallback(() => {
    setOpenFolders({});
  }, []);

  const filterDropdownNodes = useCallback((nodes, query) => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return nodes;

    const filterNodes = (items) => items.reduce((acc, node) => {
      const nodeMatches = node.name?.toLowerCase().includes(normalizedQuery);
      const filteredChildren = node.children?.length ? filterNodes(node.children) : [];

      if (nodeMatches || filteredChildren.length > 0) {
        acc.push({ ...node, children: filteredChildren });
      }
      return acc;
    }, []);

    return filterNodes(nodes);
  }, []);

  const filteredCategories = liveSearchTerm
    ? filterDropdownNodes(categories, liveSearchTerm)
    : categories;

  const filteredDropdownCategories = dropdownSearchTerm
    ? filterDropdownNodes(categories, dropdownSearchTerm)
    : categories;

  const dropdownItems = [];
  const collectDropdownItems = (nodes, prefix = '') => {
    nodes.forEach((node) => {
      dropdownItems.push({
        id: node.id,
        label: `${prefix}${node.icon ? `${node.icon} ` : '📁 '}${node.name}`,
      });
      if (node.children?.length) {
        collectDropdownItems(node.children, `${prefix}— `);
      }
    });
  };
  collectDropdownItems(filteredDropdownCategories);

  const selectedCategoryLabel = (() => {
    let label = '';
    const findCategory = (nodes, prefix = '') => {
      for (const node of nodes) {
        if (node.id === selectedParentId) {
          label = `${prefix}${node.icon ? `${node.icon} ` : '📁 '}${node.name}`;
          return true;
        }
        if (node.children?.length && findCategory(node.children, `${prefix}— `)) return true;
      }
      return false;
    };
    findCategory(categories);
    return label;
  })();

  // রিকার্সিভ অ্যাকশনস (Insert, Delete, Update)
  const insertChild = (nodes, parentId, newChild) => {
    return nodes.map((node) => {
      if (node.id === parentId) {
        return { ...node, children: [...(node.children || []), newChild] };
      }
      if (node.children?.length) {
        return { ...node, children: insertChild(node.children, parentId, newChild) };
      }
      return node;
    });
  };

  const deleteNode = (nodes, targetId) => {
    return nodes
      .filter((node) => node.id !== targetId)
      .map((node) => ({
        ...node,
        children: node.children?.length ? deleteNode(node.children, targetId) : []
      }));
  };

  const updateNode = (nodes, targetId, name, icon, backgroundImage) => {
    return nodes.map((node) => {
      if (node.id === targetId) {
        return { ...node, name, icon, ...(backgroundImage !== undefined ? { backgroundImage } : {}) };
      }
      if (node.children?.length) {
        return { ...node, children: updateNode(node.children, targetId, name, icon, backgroundImage) };
      }
      return node;
    });
  };

  const setNodeActive = (nodes, targetId, isActive) => nodes.map((node) => {
    if (node.id === targetId) return { ...node, isActive, is_active: isActive };
    if (node.children?.length) return { ...node, children: setNodeActive(node.children, targetId, isActive) };
    return node;
  });

  const handleToggleActive = async (node) => {
    if (togglingCategoryId === node.id) return;
    const nextStatus = !(node.isActive !== false);
    setTogglingCategoryId(node.id);
    setRequestError('');
    try {
      await categoryAPI.update(node.id, { is_active: nextStatus });
      setCategories((current) => setNodeActive(current, node.id, nextStatus));
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Could not update category visibility.');
    } finally {
      setTogglingCategoryId(null);
    }
  };

  const uploadCategoryImage = async (imageFile) => {
    if (!imageFile) return '';
    const { data } = await uploadAPI.uploadImage(imageFile);
    return data.imageUrl;
  };

  // সাবমিট হ্যান্ডলার
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!categoryName.trim()) return;

    if (categoryType === 'sub' && !selectedParentId) return;

    try {
      setRequestError('');
      const backgroundImage = await uploadCategoryImage(categoryImageFile);
      const { data } = await categoryAPI.create({
        name: categoryName.trim(),
        icon: categoryIcon.trim() || '📁',
        ...(backgroundImage ? { background_image: backgroundImage } : {}),
        parent_id: categoryType === 'sub' ? selectedParentId : null,
        is_active: true,
      });
      const generatedId = data._id || data.id;
      const newCategory = { ...data, id: generatedId, children: [] };

      if (categoryType === 'parent') {
        setCategories((prev) => [...prev, newCategory]);
      } else {
        setCategories((prev) => insertChild(prev, selectedParentId, newCategory));
        setOpenFolders((prev) => ({ ...prev, [selectedParentId]: true }));
      }

      setOpenFolders((prev) => ({ ...prev, [generatedId]: true }));
      setLastAddedIdForScroll(generatedId);

    // 🔹 ১. নতুন আইডিটি 'newlyAddedIds' অবজেক্টে যোগ করা
      setNewlyAddedIds((prev) => ({ ...prev, [generatedId]: true }));

    // 🔹 ২. নতুন আইডিটি ২-সেকেন্ডের ব্যাকগ্রাউন্ড হাইলাইটে যোগ করা
      setHighlightActiveIds((prev) => ({ ...prev, [generatedId]: true }));

    // 🔹 ৩. ২ সেকেন্ড পর শুধুমাত্র এই নির্দিষ্ট ক্যাটাগরির ব্যাকগ্রাউন্ড হাইলাইট বন্ধ হবে
      setTimeout(() => {
      setHighlightActiveIds((prev) => {
        const updated = { ...prev };
        delete updated[generatedId];
        return updated;
      });
      }, 2000);

    // 🔹 ৪. নির্দিষ্ট সময় (NEW_BADGE_DURATION) পর শুধুমাত্র এই নির্দিষ্ট ক্যাটাগরির "NEW" ব্যাজ উঠে যাবে
      setTimeout(() => {
      setNewlyAddedIds((prev) => {
        const updated = { ...prev };
        delete updated[generatedId];
        return updated;
      });
      }, NEW_BADGE_DURATION);

    // ফর্ম ক্লিয়ার
      setCategoryName('');
      setCategoryIcon('');
      setCategoryImageFile(null);
      setSelectedParentId('');
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Could not save the category to MongoDB.');
    }
  };

  // অটো-স্ক্রোল ইফেক্ট
  useEffect(() => {
    if (lastAddedIdForScroll) {
      const scrollTimer = setTimeout(() => {
        const element = document.getElementById(`category-node-${lastAddedIdForScroll}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);

      return () => clearTimeout(scrollTimer);
    }
  }, [lastAddedIdForScroll, categories]);

  // কুইক চাইল্ড যোগ
  // ডিলিট ও এডিট
  const handleDelete = async (id, name) => {
    if (window.confirm(`আপনি কি "${name}" এবং এর ভিতরের সব সাব-ক্যাটাগরি মুছে ফেলতে চান?`)) {
      try {
        setRequestError('');
        await categoryAPI.delete(id);
        setCategories((prev) => deleteNode(prev, id));
      } catch (error) {
        setRequestError(error.response?.data?.message || 'Could not delete the category from MongoDB.');
      }
    }
  };

  const startEditing = (node) => {
    setEditingId(node.id);
    setEditName(node.name);
    setEditIcon(node.icon || '📁');
    setEditImageFile(null);
    setRemoveEditImage(false);
  };

  const saveEdit = async (id) => {
    if (!editName.trim()) return;
    try {
      setRequestError('');
      const backgroundImage = removeEditImage ? '' : (editImageFile ? await uploadCategoryImage(editImageFile) : undefined);
      await categoryAPI.update(id, { name: editName.trim(), icon: editIcon.trim() || '📁', ...(backgroundImage !== undefined ? { backgroundImage } : {}) });
      setCategories((prev) => updateNode(prev, id, editName.trim(), editIcon.trim() || '📁', backgroundImage));
      setEditingId(null);
      setEditImageFile(null);
      setRemoveEditImage(false);
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Could not update the category in MongoDB.');
    }
  };

  const handleDuplicate = async (node, duplicateAsChild = false) => {
    const parentId = duplicateAsChild ? node.id : (node.parent_id || node.parent?.id || node.parent?._id || null);
    const duplicateName = `${node.name} (Copy)`;

    try {
      setRequestError('');
      const { data } = await categoryAPI.create({
        name: duplicateName,
        icon: node.icon || '📁',
        background_image: node.background_image || node.backgroundImage || null,
        parent_id: parentId,
        is_active: true,
      });
      const duplicate = { ...data, id: data._id || data.id, children: [] };

      if (parentId) {
        setCategories((prev) => insertChild(prev, parentId, duplicate));
        setOpenFolders((prev) => ({ ...prev, [parentId]: true, [duplicate.id]: true }));
      } else {
        setCategories((prev) => [...prev, duplicate]);
        setOpenFolders((prev) => ({ ...prev, [duplicate.id]: true }));
      }

      setNewlyAddedIds((prev) => ({ ...prev, [duplicate.id]: true }));
      setHighlightActiveIds((prev) => ({ ...prev, [duplicate.id]: true }));
      setLastAddedIdForScroll(duplicate.id);
      startEditing(duplicate);

      setTimeout(() => {
        setHighlightActiveIds((prev) => {
          const updated = { ...prev };
          delete updated[duplicate.id];
          return updated;
        });
      }, 2000);
      setTimeout(() => {
        setNewlyAddedIds((prev) => {
          const updated = { ...prev };
          delete updated[duplicate.id];
          return updated;
        });
      }, NEW_BADGE_DURATION);
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Could not duplicate the category in MongoDB.');
    }
  };

// রিকার্সিভ ট্রি ভিউ রেন্ডারার
const renderTree = (nodes, level = 0, parentId = null) => {
  return (
    <div
      className={
        level > 0
          ? "ml-3 pl-3 border-l-2 border-dashed border-slate-200 dark:border-slate-800 space-y-1 mt-1"
          : "space-y-1"
      }
    >
      {nodes.map((node) => {
        const hasChildren = Boolean(node.children && node.children.length > 0);
        const isOpen = openFolders[node.id] !== false || Boolean(liveSearchTerm.trim());
        const isEditing = editingId === node.id;
        const canReorder = !isReordering;
        const isDragTarget = dragOverCategoryId === node.id;

        // ডিফল্টভাবে Active ধরা হয়েছে (node.isActive === false হলে Inactive/Hidden)
        const isActive = node.isActive !== false;

        // 🔹 চেকিং: এই ক্যাটাগরিটি কি "NEW" তালিকায় আছে?
        const isNewlyAdded = Boolean(newlyAddedIds[node.id]);

        // 🔹 চেকিং: এর কি এখন ২-সেকেন্ডের ব্যাকগ্রাউন্ড হাইলাইট পাওয়ার কথা?
        const isHighlighted = Boolean(highlightActiveIds[node.id]);

        return (
          <div
            key={node.id}
            id={`category-node-${node.id}`}
            className="group/item transition-all duration-500"
          >
            <div
              onDragOver={(event) => {
                if (
                  !canReorder
                  || !draggedCategory
                  || draggedCategory.parentId !== parentId
                  || draggedCategory.id === node.id
                ) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setDragOverCategoryId(node.id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const sourceId = event.dataTransfer.getData('text/plain') || draggedCategory?.id;
                if (sourceId && draggedCategory?.parentId === parentId) {
                  persistCategoryOrder(nodes, sourceId, node.id, parentId);
                }
              }}
              className={`flex items-center justify-between py-1.5 px-2 rounded-xl transition-all duration-500 border ${
                isHighlighted
                  ? "bg-amber-100/90 dark:bg-amber-950/80 border-amber-400 dark:border-amber-600 ring-2 ring-amber-400/50 shadow-md scale-[1.01]"
                  : !isActive
                  ? "border-slate-200/70 dark:border-slate-800 opacity-75 hover:opacity-100"
                  : "border-transparent hover:border-slate-200/60 dark:hover:border-slate-700/50"
              } ${isDragTarget ? 'border-indigo-500 ring-2 ring-indigo-400/40' : ''}`}
            >
              {isEditing ? (
                <div className="flex items-center gap-2 flex-1 mr-2">
                  <input
                    type="text"
                    value={editIcon}
                    onChange={(e) => setEditIcon(e.target.value)}
                    aria-label="Category emoji"
                    placeholder="📁"
                    className="w-12 px-2 py-1 text-center text-sm border rounded-lg bg-transparent dark:border-slate-700 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-3 py-1 text-xs border rounded-lg bg-transparent dark:border-slate-700 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 font-medium"
                    autoFocus
                  />
                  <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    <ImagePlus size={13} />
                    <span>Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        setEditImageFile(e.target.files?.[0] || null);
                        setRemoveEditImage(false);
                      }}
                      className="hidden"
                    />
                  </label>
                  {node.backgroundImage && (
                    <label className="flex cursor-pointer items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                      <input
                        type="checkbox"
                        checked={removeEditImage}
                        onChange={(e) => setRemoveEditImage(e.target.checked)}
                      />{" "}
                      Remove
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => saveEdit(node.id)}
                    className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="p-1.5 bg-slate-200 text-slate-600 rounded-lg dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-300"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => hasChildren && toggleFolder(node.id)}
                  className={`flex items-center gap-2 flex-1 min-w-0 ${
                    hasChildren ? "cursor-pointer" : "cursor-default"
                  }`}
                >
                  {/* অ্যারো আইকন */}
                  <span className="w-4 h-4 flex items-center justify-center shrink-0">
                    {hasChildren ? (
                      <ChevronRight
                        size={15}
                        className={`text-slate-400 transition-transform duration-200 ${
                          isOpen ? "rotate-90 text-indigo-500" : ""
                        }`}
                      />
                    ) : null}
                  </span>

                  {/* আইকন / ফোল্ডার ভিজ্যুয়াল */}
                  <span className="h-7 w-7 shrink-0 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                    {node.backgroundImage ? (
                      <img
                        src={node.backgroundImage}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-sm">
                        {node.icon || (hasChildren ? "📁" : "📄")}
                      </span>
                    )}
                  </span>

                  {/* ক্যাটাগরি নাম */}
                  <span
                    className={`font-semibold text-xs sm:text-sm truncate ${
                      isActive
                        ? "text-slate-700 dark:text-slate-200"
                        : "text-slate-400 dark:text-slate-500 line-through decoration-slate-400/60"
                    }`}
                  >
                    {node.name}
                  </span>

                  {/* Hidden/Inactive ক্যাটাগরি ব্যাজ */}
                  {!isActive && (
                    <span className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded">
                      Hidden
                    </span>
                  )}

                  {/* চাইল্ড কাউন্টার ব্যাজ */}
                  {hasChildren && (
                    <span className="ml-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-100 dark:border-indigo-900/50">
                      {node.children.length}
                    </span>
                  )}

                  {/* 🏷️ NEW ব্যাজ */}
                  {isNewlyAdded && (
                    <span className="ml-2 bg-amber-500 text-white text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-sm">
                      NEW
                    </span>
                  )}
                </div>
              )}

              {/* অ্যাকশন বাটনসমূহ */}
              {!isEditing && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover/item:opacity-100 focus-within:opacity-100 transition-opacity"
                >
                  <button
                    type="button"
                    draggable={canReorder}
                    disabled={!canReorder}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', node.id);
                      setDraggedCategory({ id: node.id, parentId });
                      setRequestMessage('');
                    }}
                    onDragEnd={() => {
                      setDraggedCategory(null);
                      setDragOverCategoryId(null);
                    }}
                    className="touch-none cursor-grab active:cursor-grabbing p-1 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 rounded-md disabled:cursor-not-allowed disabled:opacity-40"
                    title="ধরে টেনে category সাজান"
                    aria-label={`${node.name} category টেনে সাজান`}
                  >
                    <GripVertical size={14} />
                  </button>
                  {/* 🔹 ব্র্যান্ডের মতো Active / Hide টগল সুইচ */}
                  <SwitchButton
                    checked={isActive}
                    disabled={togglingCategoryId === node.id}
                    onChange={() => handleToggleActive(node)}
                    label={`Toggle visibility for ${node.name}`}
                    title={
                      isActive
                        ? "Active আছে — ক্লিক করলে Hide হবে"
                        : "Hidden আছে — ক্লিক করলে Active হবে"
                    }
                    size="sm"
                    color="indigo"
                    className="mr-1"
                  />

                  <button
                    type="button"
                    onClick={() => handleDuplicate(node)}
                    className="p-1 text-sky-600 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/50 rounded-md transition-colors"
                    title="Duplicate at this level"
                  >
                    <CopyPlus size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(node, true)}
                    className="p-1 text-violet-600 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-950/50 rounded-md transition-colors"
                    title="Duplicate as a sub-category"
                  >
                    <CopyPlus size={13} />
                    <Plus size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditing(node)}
                    className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-md transition-colors"
                    title="এডিট"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(node.id, node.name)}
                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors"
                    title="মুছুন"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>

            {/* রিকার্সিভ সাব-ট্রি */}
            {hasChildren && isOpen && renderTree(node.children, level + 1, node.id)}
          </div>
        );
      })}
    </div>
  );
};

  const categoryDatabaseJson = JSON.stringify(mapCategoryDatabaseJson(categories), null, 2);

  const copyCategoryJson = async () => {
    try {
      await navigator.clipboard.writeText(categoryJsonDraft);
      setJsonCopied(true);
      window.setTimeout(() => setJsonCopied(false), 2000);
    } catch {
      setRequestError('ক্যাটাগরি JSON কপি করা যায়নি।');
    }
  };

  const downloadCategoryJson = () => {
    const blob = new Blob([categoryJsonDraft], { type: 'application/json;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = 'live-category-structure.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
  };

  useEffect(() => {
    setCategoryJsonDraft(JSON.stringify(mapCategoryDatabaseJson(categories), null, 2));
    setJsonDirty(false);
  }, [categories]);

  const importCategoryJsonFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('JSON root must be an array.');
        setCategoryJsonDraft(JSON.stringify(parsed, null, 2));
        setJsonDirty(true);
        setRequestError('');
        setRequestMessage('JSON file loaded. Save changes to update the database.');
      } catch (error) {
        setRequestError(error.message || 'Invalid category JSON file.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const saveCategoryJson = async () => {
    let categoriesPayload;
    try {
      categoriesPayload = JSON.parse(categoryJsonDraft);
      if (!Array.isArray(categoriesPayload)) throw new Error('JSON root must be an array.');
    } catch (error) {
      setRequestError(error.message || 'Invalid category JSON.');
      return;
    }

    setIsSyncingJson(true);
    setRequestError('');
    setRequestMessage('');
    try {
      await categoryAPI.sync(categoriesPayload);
      await loadCategories();
      setJsonDirty(false);
      setRequestMessage('ক্যাটাগরি JSON database-এর সাথে sync হয়েছে।');
    } catch (error) {
      const validationErrors = Object.values(error.response?.data?.errors || {})
        .flat()
        .join(' ');
      setRequestError(
        validationErrors
        || error.response?.data?.message
        || (error.code === 'ERR_NETWORK' ? 'Server-এ সংযোগ করা যায়নি। Laravel server চালু আছে কি নিশ্চিত করুন।' : 'ক্যাটাগরি JSON database-এ save করা যায়নি।')
      );
    } finally {
      setIsSyncingJson(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-200 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* হেডার */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="text-indigo-600 dark:text-indigo-400" size={26} />
              ক্যাটাগরি আর্কিটেকচার ম্যানেজমেন্ট
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              ডাইনামিক নেস্টেড ট্রি ভিউ এবং কাস্টম ক্যাটাগরি কনফিগারেশন
            </p>
          </div>
        </div>

        {requestError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {requestError}
          </div>
        )}
        {requestMessage && (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {requestMessage}
          </div>
        )}

        {/* ড্যাশবোর্ড গ্রিড (২-কলাম লেআউট) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* বাম পাশ: ফর্ম কলাম (lg:sticky top-[80px]) */}
          <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 space-y-5 lg:sticky lg:top-[80px] z-10 transition-all">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <FolderPlus size={18} className="text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Create a new category
              </h2>
            </div>

            {/* টাইপ সিলেকশন ট্যাব */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setCategoryType('parent')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  categoryType === 'parent'
                    ? 'bg-transparent text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Folder size={14} />
                <span>Parent Category</span>
              </button>
              <button
                type="button"
                onClick={() => setCategoryType('sub')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  categoryType === 'sub'
                    ? 'bg-transparent text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Tag size={14} />
                <span>Sub-Category</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 ">
              {categoryType === 'sub' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    Select a category:
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((open) => !open)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-left text-xs transition-all hover:border-indigo-300 focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:text-slate-100"
                      aria-haspopup="listbox"
                      aria-expanded={dropdownOpen}
                    >
                      <span className="truncate">{selectedCategoryLabel || '--Select a category'}</span>
                      <ChevronRight size={14} className={`shrink-0 text-slate-400 transition-transform ${dropdownOpen ? '-rotate-90' : 'rotate-90'}`} />
                    </button>

                    {dropdownOpen && (
                      <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-slate-200 bg-slate-700 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        <div className="border-b border-slate-100 p-2 dark:border-slate-800">
                          <div className="relative">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={dropdownSearchTerm}
                              onChange={(event) => setDropdownSearchTerm(event.target.value)}
                              placeholder="ক্যাটাগরি সার্চ করুন..."
                              className="w-full rounded-lg border border-slate-200 bg-transparent py-2 pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:text-slate-100"
                              autoFocus
                            />
                          </div>
                        </div>
                        <div role="listbox" className="max-h-56 overflow-y-auto p-1.5">
                          {dropdownItems.length > 0 ? dropdownItems.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={selectedParentId === item.id}
                              onClick={() => {
                                setSelectedParentId(item.id);
                                setDropdownOpen(false);
                              }}
                              className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                                selectedParentId === item.id
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              {item.label}
                            </button>
                          )) : (
                            <p className="py-6 text-center text-xs text-slate-400">কোনো ক্যাটাগরি পাওয়া যায়নি।</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {categoryType === 'parent' ? 'Sub-category name:' : 'Sub-category name:'}
                </label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder={categoryType === 'parent' ? 'Enter the sub-category name:' : 'Enter the sub-category name:'}
                  className="w-full px-3.5 py-2 bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-xs transition-all dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label htmlFor="category-emoji" className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Category emoji
                </label>
                <input
                  id="category-emoji"
                  type="text"
                  value={categoryIcon}
                  onChange={(e) => setCategoryIcon(e.target.value)}
                  placeholder="📁"
                  className="w-20 px-3 py-2 bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-center text-lg transition-all dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <ImagePlus size={15} /> Category card background image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCategoryImageFile(e.target.files?.[0] || null)}
                  className="block w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-200 dark:border-slate-700 dark:text-slate-300"
                />
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">This image will appear as the customer category card background.</p>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-semibold py-2.5 px-4 rounded-xl shadow-md shadow-indigo-500/20 transition-all text-xs"
              >
                <Plus size={16} />
                <span>{categoryType === 'parent' ? 'প্যারেন্ট ক্যাটাগরি যোগ করুন' : 'সাব-ক্যাটাগরি যুক্ত করুন'}</span>
              </button>
            </form>

            <div className="bg-indigo-50/50 dark:bg-indigo-950/20 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900/30 flex items-start gap-2.5">
              <Info size={16} className="text-indigo-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-indigo-700 dark:text-indigo-300 leading-relaxed">
                একাধিক ক্যাটাগরি যোগ করলেও প্রতিটি ক্যাটাগরিতেই "NEW" ব্যাজটি থেকে যাবে এবং নির্দিষ্ট মেয়াদ শেষে আলাদা আলাদাভাবে স্বয়ংক্রিয়ভাবে মুছে যাবে।
              </p>
            </div>
          </div>

          {/* ডান পাশ: লাইভ ট্রি ভিউ কলাম */}
          <div className="lg:col-span-7 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800">
            
            {/* ১. স্টিকি হেডার ও সার্চ অংশ (lg:sticky top-[80px]) */}
            <div className="relative lg:sticky lg:top-[80px] z-10 p-5 sm:p-6 pb-4 rounded-t-2xl border-b border-slate-100 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FolderOpen size={18} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    লাইভ ক্যাটাগরি স্ট্রাকচার
                  </h3>
                </div>

                {/* অ্যাকশন বাটনস */}
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setLiveSearchOpen((open) => !open)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-transparent text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
                    title="ক্যাটাগরি সার্চ"
                    aria-label="ক্যাটাগরি সার্চ"
                  >
                    <Search size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={expandAll}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-transparent hover:bg-slate-100/50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300 rounded-lg border border-slate-200/80 dark:border-slate-700 transition-colors font-medium"
                    title="সব খুলুন"
                  >
                    <ChevronsDown size={14} />
                    <span>সব খুলুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={collapseAll}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-transparent hover:bg-slate-100/50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300 rounded-lg border border-slate-200/80 dark:border-slate-700 transition-colors font-medium"
                    title="সব গুটিয়ে নিন"
                  >
                    <ChevronsUp size={14} />
                    <span>গুটিয়ে নিন</span>
                  </button>
                </div>
              </div>

              {liveSearchOpen && (
                <div className="absolute right-5 top-[58px] z-30 w-[min(320px,calc(100%-40px))] rounded-xl border border-slate-200/80 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={liveSearchTerm}
                      onChange={(e) => setLiveSearchTerm(e.target.value)}
                      placeholder="ক্যাটাগরি সার্চ করুন..."
                      className="w-full rounded-lg border border-slate-200 bg-transparent py-2 pl-9 pr-8 text-xs outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:text-slate-100"
                      autoFocus
                    />
                    {liveSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setLiveSearchTerm('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        title="সার্চ মুছুন"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                একই স্তরের category-র drag handle ধরে টেনে সাজান।
              </p>
            </div>

            {/* ২. স্ক্রোলেবল ট্রি কন্টেন্ট অংশ */}
            <div className="p-5 sm:p-6 pt-3 max-h-[calc(100vh-280px)] overflow-y-auto custom-scrollbar">
              {isLoading ? (
                <div className="text-center py-12 text-sm text-slate-400">Loading categories from MongoDB...</div>
              ) : filteredCategories.length > 0 ? (
                <div className="py-2 overflow-x-auto">
                  {renderTree(filteredCategories)}
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl">
                  <Folder className="mx-auto text-slate-300 dark:text-slate-700 mb-2" size={32} />
                  <p className="text-xs text-slate-400">কোনো ক্যাটাগরি পাওয়া যায়নি।</p>
                </div>
              )}
            </div>

            {/* Database-driven category JSON */}
            <section className="border-t border-slate-100 p-5 sm:p-6 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">ক্যাটাগরি JSON</h4>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    ডাটাবেজে থাকা ক্যাটাগরি ও sub-category structure
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={copyCategoryJson}
                    disabled={isLoading}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Copy size={13} />
                    {jsonCopied ? 'Copied' : ''}
                  </button>
                  <button
                    type="button"
                    onClick={downloadCategoryJson}
                    disabled={isLoading}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Download size={13} />
                  </button>
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300">
                    <Upload size={13} />
                    <input type="file" accept=".json,application/json" onChange={importCategoryJsonFile} className="hidden" />
                  </label>
                </div>
              </div>
              <textarea
                value={categoryJsonDraft}
                onChange={(event) => {
                  setCategoryJsonDraft(event.target.value);
                  setJsonDirty(true);
                }}
                spellCheck="false"
                aria-label="Category database JSON"
                className="h-96 w-full resize-y rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-[11px] leading-5 text-emerald-300 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  JSON থেকে add/edit/delete/reorder করা যাবে। `subcategories` দিয়ে nested structure দিন।
                  Save করলে JSON না থাকা existing category database থেকে delete হবে।
                </p>
                <button
                  type="button"
                  onClick={saveCategoryJson}
                  disabled={isLoading || isSyncingJson || !jsonDirty}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={14} />
                  {isSyncingJson ? 'Saving...' : 'Save to Database'}
                </button>
              </div>
            </section>

          </div>

        </div>

      </div>
    </div>
  );
};

export default AddCategory;
