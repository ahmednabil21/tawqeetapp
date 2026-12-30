(function () {
  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = window.atob(base64);
    var output = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
    return output;
  }

  function bytesToBase64(buffer) {
    var bytes = new Uint8Array(buffer);
    var binary = '';
    for (var i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  window.tawqeetWebPush = {
    isSupported: function () {
      return !!(
        window.Notification &&
        navigator.serviceWorker &&
        window.PushManager
      );
    },
    requestPermission: function () {
      if (!window.Notification) return Promise.resolve('denied');
      if (Notification.permission === 'granted') return Promise.resolve('granted');
      return Notification.requestPermission();
    },
    subscribe: function (publicKey) {
      if (!this.isSupported()) return Promise.resolve(null);
      return navigator.serviceWorker
        .register('/push-worker.js')
        .then(function (registration) {
          return registration.pushManager.getSubscription().then(function (existing) {
            if (existing) return existing;
            return registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(publicKey),
            });
          });
        })
        .then(function (subscription) {
          var json = subscription.toJSON();
          var keys = json.keys || {};
          return {
            endpoint: json.endpoint || subscription.endpoint,
            p256dh: keys.p256dh || bytesToBase64(subscription.getKey('p256dh')),
            auth: keys.auth || bytesToBase64(subscription.getKey('auth')),
            userAgent: navigator.userAgent || '',
          };
        });
    },
    playSound: function () {
      try {
        var audio = new Audio('assets/assets/sounds/notification.wav');
        audio.play().catch(function () {});
      } catch (_) {}
    },
    listen: function (callback) {
      if (!navigator.serviceWorker) return;
      navigator.serviceWorker.addEventListener('message', function (event) {
        if (event.data && event.data.type === 'tawqeet-push') {
          callback(event.data.payload || {});
        }
      });
    },
  };
})();
