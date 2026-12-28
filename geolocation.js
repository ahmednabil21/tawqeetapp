(function () {
  window.tawqeetGeolocation = {
    getCurrentPosition: function (onSuccess, onError) {
      if (!navigator.geolocation) {
        onError(0, 'unsupported');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (position) {
          onSuccess(
            position.coords.latitude,
            position.coords.longitude,
            position.coords.accuracy || 1,
            position.timestamp || Date.now()
          );
        },
        function (error) {
          onError(error && error.code ? error.code : 0, (error && error.message) || '');
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    },
  };
})();
