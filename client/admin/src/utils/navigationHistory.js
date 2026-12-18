export const getDefaultTabForRole = () => 'admin-dashboard';

export const getNextHistory = (history = [], tab) => {
  if (!tab) return history;

  const safeHistory = Array.isArray(history) && history.length > 0 ? history : ['home'];
  const lastEntry = safeHistory[safeHistory.length - 1];

  if (lastEntry === tab) {
    return safeHistory;
  }

  return [...safeHistory, tab];
};

export const getPreviousHistory = (history = [], fallbackTab = 'home') => {
  const safeHistory = Array.isArray(history) && history.length > 0 ? history : [fallbackTab || 'home'];

  if (safeHistory.length <= 1) {
    return [fallbackTab || 'home'];
  }

  return safeHistory.slice(0, -1);
};
