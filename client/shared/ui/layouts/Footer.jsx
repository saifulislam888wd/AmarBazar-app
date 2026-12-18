export default function FooterLayout({ children }) {
  return (
    <footer className="mt-auto w-full border-t border-slate-800 bg-slate-900 py-6 text-center text-xs text-gray-400">
      {children}
    </footer>
  );
}
