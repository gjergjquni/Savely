import React from 'react';

const { useEffect, useState } = React;

export function useStoreRevision(store) {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const sync = () => setRevision(value => value + 1);
    store.addEventListener('change', sync);
    return () => store.removeEventListener('change', sync);
  }, [store]);
  return revision;
}
