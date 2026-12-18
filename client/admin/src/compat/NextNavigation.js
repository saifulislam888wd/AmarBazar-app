const router = {
  push(path) {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  },
  replace(path) {
    window.history.replaceState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  },
  back() {
    window.history.back();
  },
};

export function useRouter() {
  return router;
}

export function notFound() {
  throw new Error('The requested page was not found.');
}
