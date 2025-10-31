// js/data.js
// ===========================
// Definición de capas
// ===========================

const puntoMerida = L.geoJSON({
  type: "Feature",
  geometry: {
    type: "Point",
    coordinates: [-71.1449, 8.5953],
  },
  properties: {
    nombre: "Ciudad de Mérida",
    descripcion: "Capital del estado Mérida",
  },
}, {
  pointToLayer: function (feature, latlng) {
    return L.marker(latlng).bindPopup(`<b>${feature.properties.nombre}</b><br>${feature.properties.descripcion}`);
  }
});

const lineaMeridaEjido = L.geoJSON({
  type: "Feature",
  geometry: {
    type: "LineString",
    coordinates: [
      [-71.1449, 8.5953], // Mérida
      [-71.2322, 8.5462], // Ejido
    ]
  },
  properties: {
    nombre: "Tramo Mérida - Ejido"
  }
}, {
  style: {
    color: "blue",
    weight: 3
  },
  onEachFeature: function (feature, layer) {
    layer.bindPopup(`<b>${feature.properties.nombre}</b>`);
  }
});

const poligonoSierraNevada = L.geoJSON({
  type: "Feature",
  geometry: {
    type: "Polygon",
    coordinates: [[
      [-71.15, 8.7],
      [-71.0, 8.7],
      [-71.0, 8.55],
      [-71.15, 8.55],
      [-71.15, 8.7]
    ]]
  },
  properties: {
    nombre: "Área de prueba - Sierra Nevada"
  }
}, {
  style: {
    color: "green",
    weight: 2,
    fillColor: "lightgreen",
    fillOpacity: 0.4
  },
  onEachFeature: function (feature, layer) {
    layer.bindPopup(`<b>${feature.properties.nombre}</b>`);
  }
});