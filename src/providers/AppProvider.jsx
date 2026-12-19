import React from 'react';
const AppContext = React.createContext(null);

export function AppProvider({ user, store, money, children }) {
  return <AppContext.Provider value={{ user, store, money }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = React.useContext(AppContext);
  if (!value) throw new Error('AppProvider is missing');
  return value;
}
