import axios from 'axios';

// আপনার ব্যাকএন্ডের বেস ইউআরএল (প্রয়োজন অনুযায়ী পরিবর্তন করুন)
const API_BASE_URL = 'http://localhost:5000/api/v1'; 

// সব ক্যাটাগরি একসাথে (ট্রি আকারে) নিয়ে আসার জন্য
export const fetchCategories = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/categories`);
        return response.data;
    } catch (error) {
        console.error("Error in fetchCategories service:", error);
        throw error;
    }
};

// নতুন ক্যাটাগরি তৈরি করার জন্য (প্যারেন্ট আইডি সহ বা ছাড়া)
export const createCategory = async (categoryData) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/categories`, categoryData);
        return response.data;
    } catch (error) {
        console.error("Error in createCategory service:", error);
        throw error;
    }
};