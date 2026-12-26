import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

export default function UpDownButton({ embedded = false }) {
  const [scrollDirection, setScrollDirection] = useState('down');
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let lastScrollTop = window.scrollY || document.documentElement.scrollTop;

    const updateScrollState = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 100);

      if (maxScroll <= 300 || scrollTop <= 300) {
        setScrollDirection('down');
      } else if (scrollTop >= maxScroll - 300) {
        setScrollDirection('up');
      } else if (scrollTop > lastScrollTop) {
        setScrollDirection('down');
      } else if (scrollTop < lastScrollTop) {
        setScrollDirection('up');
      }

      lastScrollTop = scrollTop;
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);

    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, []);

  const handleScroll = () => {
    window.scrollTo({
      top: scrollDirection === 'down' ? document.documentElement.scrollHeight : 0,
      behavior: 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={handleScroll}
      className={`${embedded ? 'relative z-10' : 'fixed bottom-24 right-5 z-[70]'} flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-orange-300 shadow-lg transition hover:scale-105 hover:bg-slate-800 hover:text-orange-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400`}
      title={scrollDirection === 'down' ? 'পেজের নিচে যান' : 'পেজের উপরে যান'}
      aria-label={scrollDirection === 'down' ? 'পেজের নিচে যান' : 'পেজের উপরে যান'}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-12 w-12 -rotate-90"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="21" fill="none" stroke="#475569" strokeWidth="0" />
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke="#eeff00"
          strokeWidth="6"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - scrollProgress}
        />
      </svg>
      <span className="relative z-10 bold ">
        {scrollDirection === 'down' ? <ArrowDown size={30} /> : <ArrowUp size={30} />}
      </span>
    </button>
  );
}
