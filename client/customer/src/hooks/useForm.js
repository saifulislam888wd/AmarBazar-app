import { useState, useCallback } from 'react';

/**
 * একটি কাস্টম হুক যা ফর্ম স্টেট ম্যানেজমেন্ট সহজ করে।
 * @param {object} initialState - ফর্মের প্রাথমিক স্টেট।
 * @returns {{form: object, handleChange: function, resetForm: function, setForm: function}}
 */
export const useForm = (initialState = {}) => {
  const [form, setForm] = useState(initialState);

  // ইনপুট ফিল্ড পরিবর্তনের জন্য একটি মেমোমাইজড হ্যান্ডলার।
  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }, []);

  return { form, handleChange };
};