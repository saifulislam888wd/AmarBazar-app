export const nestedCategories = [];

export const findCategoryRecursive = (nodes, id) => {
  for (const node of nodes) {
    if (String(node.id) === String(id) || String(node._id) === String(id)) return node;
    if (node.children) {
      const found = findCategoryRecursive(node.children, id);
      if (found) return found;
    }
  }
  return null;
};

export const buildCategoryTree = (categories) => {
  if (categories.some((category) => category.children?.length)) {
    const normalize = (nodes) => nodes.map((category) => ({
      ...category,
      id: category.id || category._id,
      children: normalize(category.children || []),
    }));

    return normalize(categories);
  }

  const nodes = categories.map((category) => ({
    ...category,
    id: category.id || category._id,
    parentId: category.parentId || category.parent_id || null,
    children: [],
  }));
  const categoriesById = new Map(
    nodes.map((category) => [String(category.id), category]),
  );
  const roots = [];

  nodes.forEach((category) => {
    const parentId = category.parentId || category.parent_id;
    const parent = parentId == null
      ? null
      : categoriesById.get(String(parentId));

    if (parent && parent !== category) {
      category.parentId = parent.id;
      parent.children.push(category);
    } else {
      roots.push(category);
    }
  });

  return roots;
};

export const getCategoryIdFromTab = (tab, categories) => {
  if (!tab || ['home', 'popular-products', 'all-products', 'wishlist'].includes(tab) || tab.startsWith('product-details-')) {
    return '';
  }

  const categoryIds = [];
  const collectIds = (nodes) => {
    nodes.forEach((category) => {
      const id = category.id || category._id;
      if (id) categoryIds.push(String(id));
      if (category.children?.length) collectIds(category.children);
    });
  };
  collectIds(categories);

  return categoryIds
    .filter((id) => tab === id || tab.endsWith(`-${id}`))
    .sort((left, right) => right.length - left.length)[0] || '';
};

export const CATEGORY_CACHE_STORAGE_KEY = 'amarBazarCategorySnapshot';

export const readCachedCategoryTree = () => {
  if (typeof window === 'undefined') return [];
  try {
    const cached = JSON.parse(localStorage.getItem(CATEGORY_CACHE_STORAGE_KEY));
    if (Array.isArray(cached?.categories) && cached.categories.length > 0) {
      return cached.categories;
    }
  } catch {
    // Fall through to bundled snapshot.
  }
  return [];
};

export const saveCachedCategoryTree = (categories) => {
  if (typeof window === 'undefined' || !Array.isArray(categories)) return;
  try {
    localStorage.setItem(CATEGORY_CACHE_STORAGE_KEY, JSON.stringify({
      savedAt: Date.now(),
      categories,
    }));
  } catch (error) {
    console.warn('Category snapshot could not be saved:', error);
  }
};




