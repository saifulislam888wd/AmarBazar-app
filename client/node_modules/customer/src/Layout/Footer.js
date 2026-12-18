// src/components/Layout/Footer.jsx

const Footer = () => {
  return (
    <div>
      <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <p>© {new Date().getFullYear()} <span className="text-orange-500 font-bold">AmarBazar</span>. সর্বস্বত্ব সংরক্ষিত।</p>
        <div className="flex gap-4">
          <a href="#about" className="hover:text-white transition">আমাদের সম্পর্কে</a>
          <a href="#privacy" className="hover:text-white transition">প্রাইভেসি পলিসি</a>
          <a href="#terms" className="hover:text-white transition">শর্তাবলী</a>
        </div>
      </div>
    </div>
  );
};

export default Footer;