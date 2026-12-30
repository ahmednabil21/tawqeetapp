(function () {
  function reloadFresh() {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('_v', String(Date.now()));
      window.location.replace(url.toString());
    } catch (error) {
      window.location.reload();
    }
  }

  function clearCaches() {
    if (!window.caches || !caches.keys) return Promise.resolve();
    return caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          return caches.delete(key);
        })
      );
    });
  }

  function unregisterWorkers() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistrations) {
      return Promise.resolve();
    }
    return navigator.serviceWorker.getRegistrations().then(function (registrations) {
      return Promise.all(
        registrations.map(function (registration) {
          var script = (registration.active && registration.active.scriptURL) ||
            (registration.waiting && registration.waiting.scriptURL) ||
            (registration.installing && registration.installing.scriptURL) ||
            '';
          if (script.indexOf('push-worker.js') >= 0) return Promise.resolve(false);
          return registration.unregister();
        })
      );
    });
  }

  function refreshAsset(path) {
    var separator = path.indexOf('?') >= 0 ? '&' : '?';
    return fetch(path + separator + '_=' + Date.now(), {
      cache: 'reload',
      credentials: 'same-origin',
    }).catch(function () {});
  }

  window.tawqeetCacheReload = {
    clearAndReload: function () {
      var assets = [
        '/',
        '/index.html',
        '/flutter_bootstrap.js',
        '/flutter.js',
        '/main.dart.js',
        '/flutter_service_worker.js',
        '/version.json',
        '/manifest.json',
      ];
      Promise.all(
        [clearCaches(), unregisterWorkers()].concat(assets.map(refreshAsset))
      )
        .then(reloadFresh)
        .catch(reloadFresh);
    },
  };
})();
