export const nestedCategories = [
  {
    id: 'fashion', name: 'fashion', icon: '👕',
    children: [
      {
        id: 'male', name: 'male',
        children: [
          { id: 'shirt', name: 'shirt', children: [{ id: 'formal-shirt', name: 'formal shirt' }, { id: 'casual-shirt', name: 'casual shirt' }] },
          { id: 'pant', name: 'pant', children: [{ id: 'denim-pant', name: 'denim pant' }] }
        ]
      },
      {
        id: 'female', name: 'female',
        children: [
          { id: 'hijab', name: 'hijab', children: [{ id: 'silk-hijab', name: 'silk hijab' }] },
          { id: 'skirt', name: 'skirt', children: [] },
          { id: 'borka', name: 'borka', children: [] }
        ]
      }
    ]
  },
  {
    id: 'electronics', name: 'electronics', icon: '💻',
    children: [{ id: 'mobile', name: 'mobile', children: [{ id: 'smartphone', name: 'smartphone', children: [{ id: '5g-phone', name: '5G phone' }] }, { id: 'featurephone', name: 'feature phone', children: [] }] }]
  },
  {
    id: 'foods', name: 'foods', icon: '🍏',
    children: [{ id: 'cooking', name: 'cooking', children: [{ id: 'oil', name: 'oil', children: [{ id: 'mustard-oil', name: 'mustard oil' }] }, { id: 'spice', name: 'spice', children: [] }] }]
  }
];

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
