"use strict";

const CACHE_NAME = "lifeks-offline-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./app.webmanifest",
  "./css/style.css",
  "./img/logo.svg",
  "./js/storage.js",
  "./js/core.js",
  "./js/dashboard.js",
  "./js/schedule.js",
  "./js/tasks.js",
  "./js/sleep.js",
  "./js/finance.js",
  "./js/workspace.js",
  "./js/challenges.js",
  "./js/records.js",
  "./js/shopping.js",
  "./js/reports.js",
  "./js/settings.js",
  "./js/script.js",
  "./js/offline.js"
];
const OPTIONAL_ASSETS = [
  "https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js",
  "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await Promise.all(OPTIONAL_ASSETS.map(async (url) => {
      const request = new Request(url, { mode: "no-cors" });
      try {
        const response = await fetch(request);
        await cache.put(request, response);
      } catch (error) {
        console.warn("Optional offline resource was not cached:", url, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("lifeks-offline-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith((async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put("./index.html", response.clone());
          }
          return response;
        } catch (error) {
          const cachedPage = await caches.match(request) || await caches.match("./index.html");
          if (cachedPage) return cachedPage;
          throw error;
        }
      })());
      return;
    }

    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }

  if (["unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok || response.type === "opaque") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    })());
  }
});
