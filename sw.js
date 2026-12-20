const DB_NOME = 'mhc_push';

function guardarPedido(pedido){
  return new Promise(resolve => {
    const req = indexedDB.open(DB_NOME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('pedidos', {keyPath:'numero'});
    req.onerror = () => resolve();
    req.onsuccess = () => {
      const tx = req.result.transaction('pedidos', 'readwrite');
      tx.objectStore('pedidos').put(pedido);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    };
  });
}

self.addEventListener('push', (event) => {
  let dados = {};
  try { dados = event.data ? event.data.json() : {}; } catch (e) {}
  const tarefas = [
    self.registration.showNotification(dados.titulo || 'Pedido aprovado', {
      body: dados.corpo || '',
      tag: dados.numero || 'pedido',
      renotify: true
    })
  ];
  if (dados.pedido) tarefas.push(guardarPedido(dados.pedido));
  event.waitUntil(Promise.all(tarefas));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});
