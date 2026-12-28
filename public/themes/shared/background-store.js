window.HymnBackground = async (file, key) => {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('himnario-backgrounds', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('images', file ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('images');
      const request = file ? store.put(file, key) : store.get(key);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
};
