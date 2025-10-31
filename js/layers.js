// js/layers.js
// ===========================
// Capas base y superpuestas
// ===========================

// Capas base
const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
});

const esriSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19,
  attribution: 'Tiles &copy; Esri'
});

const cartoLight = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; CartoDB'
});

// Capas superpuestas (de data.js)
const overlayMaps = {
  "Punto de interés": puntoMerida,
  "Línea Mérida - Ejido": lineaMeridaEjido,
  "Área de prueba (Sierra Nevada)": poligonoSierraNevada
};

// Objeto con capas base
const baseMaps = {
  "OpenStreetMap": osm,
  "Satellite (Esri)": esriSat,
  "Carto Light": cartoLight
};