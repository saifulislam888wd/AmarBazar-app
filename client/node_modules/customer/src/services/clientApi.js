import { categoryAPI, orderAPI, productAPI } from './apiService';

export const fetchCategories = () => categoryAPI.getAll();
export const fetchMyOrders = () => orderAPI.getMyOrders();

export const fetchProducts = (categorySlug = '', search = '') => {
    return productAPI.getAll(search, categorySlug);
};

export const fetchProductDetails = (id) => productAPI.getById(id);
export const placeOrder = (orderData) => orderAPI.create(orderData);
export const fetchAllOrdersAdmin = () => orderAPI.getAllForAdmin();