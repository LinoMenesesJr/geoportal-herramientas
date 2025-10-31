// js/map.js
// ===========================
// Inicialización del mapa
// ===========================

// Configurar idioma del plugin
L.Measure = {
  linearMeasurement: "Medición de distancia",
  areaMeasurement: "Medición de área",
  start: "Iniciar",
  meter: "m",
  meterDecimals: 0,
  kilometer: "km",
  kilometerDecimals: 2,
  squareMeter: "m²",
  squareMeterDecimals: 0,
  squareKilometers: "km²",
  squareKilometersDecimals: 2
};

// --- Inicializar mapa ---
const map = L.map('map', {
  center: [8.589, -71.14],
  zoom: 12,
  minZoom: 3,
  maxZoom: 19,
  zoomControl: true,
  attributionControl: true
});

// Añadir capa base
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Centrar mapa
map.setView([8.59, -71.16], 11);

// Escala en bottomright
L.control.scale({ metric: true, position: 'bottomright' }).addTo(map);

// ✅ Exportar el mapa globalmente para que otros scripts lo usen
window.map = map;
console.log("✅ Mapa inicializado y asignado a window.map.");

// ===========================