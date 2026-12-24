"use strict";

if (!window.isSecureContext || !("serviceWorker" in navigator)) {
  showToast("Offline support needs HTTPS or localhost. Open this site from its hosted address or a local web server.", true);
} else {
  navigator.serviceWorker.register("./service-worker.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => showToast("LifeKS is ready to use offline on this device."))
    .catch((error) => {
      console.error("Offline support could not be enabled.", error);
      showToast("Could not enable offline support. Check browser storage and reload while online.", true);
    });
}
