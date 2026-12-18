// path: src/components/Admin/AddProductModal.jsx

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { categoryAPI, productAPI } from '../../services/apiService';

const AddProductModal = ({ onClose, onProductAdded }) => {
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      setIsLoadingCategories(true);
      const { data } = await categoryAPI.getAll();
      setCategories(data || []);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Could not load categories from MongoDB.');
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    const loadTimer = setTimeout(loadCategories, 0);
    return () => clearTimeout(loadTimer);
  }, [loadCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!productName.trim() || !productPrice) {
      setErrorMessage('প্রোডাক্টের নাম এবং মূল্য অবশ্যই দিতে হবে।');
      return;
    }

    if (!selectedCategory) {
      setErrorMessage('অনুগ্রহ করে একটি ক্যাটাগরি নির্বাচন করুন।');
      return;
    }

    setIsSubmitting(true);

    try {
      const newProductPayload = {
        name: productName.trim(),
        price: Number(productPrice),
        category_id: selectedCategory,
        description: productDescription.trim(),
        images: [],
        stock: 10,
      };

      const response = await productAPI.create(newProductPayload);
      const createdProduct = response.data;

      setSuccessMessage(`"${createdProduct.name}" সফলভাবে MongoDB-এ সংরক্ষিত হয়েছে।`);
      setProductName('');
      setProductPrice('');
      setSelectedCategory('');
      setProductDescription('');

      if (typeof onProductAdded === 'function') {
        onProductAdded(createdProduct);
      }

      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (error) {
      console.error('Product create error:', error);
      setErrorMessage(error.response?.data?.message || 'প্রোডাক্ট যোগ করতে ব্যর্থ হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderCategoryOptions = (nodes, prefix = '') => {
    let options = [];
    nodes.forEach((node) => {
      options.push(
        <option key={node._id || node.id} value={node._id || node.id}>
          {prefix} {node.icon ? `${node.icon} ` : '📁 '}{node.name}
        </option>
      );
      if (node.children?.length) {
        options = options.concat(renderCategoryOptions(node.children, prefix + '— '));
      }
    });
    return options;
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 max-w-3xl mx-auto">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="text-orange-500" size={22} />
            নতুন প্রোডাক্ট যুক্ত করুন
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            আপনার ই-কমার্স স্টোরের জন্য নতুন পণ্য যোগ করুন
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-600">
            {successMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              প্রোডাক্টের নাম *
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="যেমন: প্রিমিয়াম কটন শার্ট"
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-orange-500 text-xs dark:text-slate-100"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              মূল্য (৳) *
            </label>
            <input
              type="number"
              value={productPrice}
              onChange={(e) => setProductPrice(e.target.value)}
              placeholder="যেমন: ১২০০"
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-orange-500 text-xs dark:text-slate-100"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            ক্যাটাগরি নির্বাচন করুন *
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            onFocus={loadCategories}
            disabled={isLoadingCategories}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-orange-500 text-xs dark:text-slate-100"
            required
          >
            <option value="">-- ক্যাটাগরি বেছে নিন --</option>
            {categories && renderCategoryOptions(categories)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            প্রোডাক্টের বিবরণ
          </label>
          <textarea
            rows="4"
            value={productDescription}
            onChange={(e) => setProductDescription(e.target.value)}
            placeholder="প্রোডাক্ট সম্পর্কে বিস্তারিত লিখুন..."
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-orange-500 text-xs dark:text-slate-100"
          ></textarea>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md transition cursor-pointer"
          >
            {isSubmitting ? 'সেভ হচ্ছে...' : 'প্রোডাক্ট সেভ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProductModal;
