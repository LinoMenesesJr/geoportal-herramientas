// js/app.js

// Variables globales para los sidebars (accesibles desde tools.js)
// Declararlas globalmente aquí y asignarles valor para que estén disponibles en tools.js
window.sidebarMainVisible = true;
window.sidebarCapasVisible = false;
window.sidebarHerramientasVisible = false;

// --- LÓGICA DE SIDEBARS ---

// Obtener referencias a elementos DOM
const sidebarMain = document.getElementById('sidebar-main');
const sidebarCapas = document.getElementById('sidebar-capas');
const sidebarHerramientas = document.getElementById('sidebar-herramientas');
const toggleBtn = document.getElementById('sidebar-toggle');
const btnCapas = document.getElementById('btn-capas');
const btnHerramientas = document.getElementById('btn-herramientas'); // <--- Obtener referencia
const btnVolverCapas = document.getElementById('btn-volver-capas');
const btnVolverHerramientas = document.getElementById('btn-volver-herramientas');
const btnMedirDistancia = document.getElementById('btn-medir-distancia');
const btnMedirArea = document.getElementById('btn-medir-area');
const btnCoordenadas = document.getElementById('btn-coordenadas');
const btnDibujoLibre = document.getElementById('btn-dibujo-libre');
const btnVectorizacion = document.getElementById('btn-vectorizacion'); // <--- Obtener referencia
const mapContainer = document.getElementById('map');

// Hacer que btnHerramientas esté disponible globalmente para tools.js
window.btnHerramientas = btnHerramientas;

document.addEventListener('DOMContentLoaded', () => {

// Añadir capas iniciales desde data.js
if (typeof puntoMerida !== 'undefined') puntoMerida.addTo(map);
if (typeof lineaMeridaEjido !== 'undefined') lineaMeridaEjido.addTo(map);
if (typeof poligonoSierraNevada !== 'undefined') poligonoSierraNevada.addTo(map);

// --- CREAR PANEL DE CAPAS MANUALMENTE ---

const capasContent = document.getElementById('capas-content');

if (!capasContent) {
  console.error("❌ No se encontró el contenedor para las capas en el sidebar.");
} else {

  // Función para crear un elemento de capa
  function createLayerItem(name, layer) {
    const div = document.createElement('div');
    div.className = 'layer-item';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = 'layer-' + name.toLowerCase().replace(/\s+/g, '-');
    input.checked = map.hasLayer(layer);

    const label = document.createElement('label');
    label.htmlFor = input.id;
    label.textContent = name;

    div.appendChild(input);
    div.appendChild(label);

    input.addEventListener('change', () => {
      if (input.checked) {
        layer.addTo(map);
      } else {
        map.removeLayer(layer);
      }
    });

    return div;
  }

  // Añadir capas superpuestas
  if (typeof overlayMaps !== 'undefined') {
    for (const name in overlayMaps) {
      capasContent.appendChild(createLayerItem(name, overlayMaps[name]));
    }
  }

  // Añadir capas base
  if (typeof baseMaps !== 'undefined') {
    // Crear un separador
    const separator = document.createElement('hr');
    separator.className = 'layer-separator';
    capasContent.appendChild(separator);

    // Añadir título
    const baseTitle = document.createElement('h4');
    baseTitle.textContent = 'Capas Base';
    capasContent.appendChild(baseTitle);

    for (const name in baseMaps) {
      capasContent.appendChild(createLayerItem(name, baseMaps[name]));
    }
  }
}

// --- FIN DEL PANEL DE CAPAS ---


// Validar que todos los elementos necesarios existan
if (!sidebarMain || !sidebarCapas || !sidebarHerramientas || !toggleBtn ||
    !btnCapas || !btnHerramientas || !btnVolverCapas || !btnVolverHerramientas ||
    !btnMedirDistancia || !btnMedirArea || !btnCoordenadas ||
    !btnDibujoLibre || !btnVectorizacion || !mapContainer) {
  console.error("❌ No se encontraron los elementos del sidebar.");
} else {

  // Función para actualizar la visibilidad del mapa
  function updateMapMargin() {
    if (window.sidebarCapasVisible) { // <--- Usar variable global
      mapContainer.classList.add('sidebar-capas-open');
      mapContainer.classList.remove('sidebar-open', 'sidebar-herramientas-open');
    } else if (window.sidebarHerramientasVisible) { // <--- Usar variable global
      mapContainer.classList.add('sidebar-herramientas-open');
      mapContainer.classList.remove('sidebar-open', 'sidebar-capas-open');
    } else if (window.sidebarMainVisible) { // <--- Usar variable global
      mapContainer.classList.add('sidebar-open');
      mapContainer.classList.remove('sidebar-capas-open', 'sidebar-herramientas-open');
    } else {
      mapContainer.classList.remove('sidebar-open', 'sidebar-capas-open', 'sidebar-herramientas-open');
    }
  }

  // Evento para el botón del sidebar principal
  toggleBtn.addEventListener('click', () => {
    sidebarMain.classList.toggle('hidden');
    window.sidebarMainVisible = !window.sidebarMainVisible; // <--- Actualizar variable global
    updateMapMargin();
  });

  // Evento para el botón "Capas"
  btnCapas.addEventListener('click', () => {
    sidebarMain.classList.add('hidden');
    sidebarCapas.classList.add('active');
    sidebarHerramientas.classList.remove('active');
    window.sidebarMainVisible = false; // <--- Actualizar variable global
    window.sidebarCapasVisible = true; // <--- Actualizar variable global
    window.sidebarHerramientasVisible = false; // <--- Actualizar variable global
    if (typeof window.disableAllTools === 'function') window.disableAllTools();
    updateMapMargin();
  });

  // Evento para el botón "Herramientas"
  btnHerramientas.addEventListener('click', () => { // <--- Asegurarse que btnHerramientas esté disponible
    sidebarMain.classList.add('hidden');
    sidebarHerramientas.classList.add('active');
    sidebarCapas.classList.remove('active');
    window.sidebarMainVisible = false; // <--- Actualizar variable global
    window.sidebarCapasVisible = false; // <--- Actualizar variable global
    window.sidebarHerramientasVisible = true; // <--- Actualizar variable global
    updateMapMargin();
  });

  // Evento para el botón "Volver" en el sidebar de capas
  btnVolverCapas.addEventListener('click', () => {
    sidebarCapas.classList.remove('active');
    sidebarMain.classList.remove('hidden');
    window.sidebarCapasVisible = false; // <--- Actualizar variable global
    window.sidebarMainVisible = true; // <--- Actualizar variable global
    if (typeof window.disableAllTools === 'function') window.disableAllTools();
    updateMapMargin();
  });

  // Evento para el botón "Volver" en el sidebar de herramientas
  btnVolverHerramientas.addEventListener('click', () => {
    sidebarHerramientas.classList.remove('active');
    sidebarMain.classList.remove('hidden');
    window.sidebarHerramientasVisible = false; // <--- Actualizar variable global
    window.sidebarMainVisible = true; // <--- Actualizar variable global
    if (typeof window.disableAllTools === 'function') window.disableAllTools();
    updateMapMargin();
  });

  // Evento para el botón "Medir Distancia"
  btnMedirDistancia.addEventListener('click', () => {
    if (typeof window.initMeasureDistance === 'function') {
      window.initMeasureDistance();
    } else {
      console.error('❌ initMeasureDistance no está definida.');
    }
  });

  // Evento para el botón "Medir Área"
  btnMedirArea.addEventListener('click', () => {
    if (typeof window.initMeasureArea === 'function') {
      window.initMeasureArea();
    } else {
      console.error('❌ initMeasureArea no está definida.');
    }
  });

  // Evento para el botón "Mostrar/Ocultar Coordenadas"
  btnCoordenadas.addEventListener('click', () => {
    if (typeof window.initCoordinates === 'function' && typeof window.disableCoordinates === 'function') {
      if (btnCoordenadas.textContent === '📍 Mostrar Coordenadas') {
        window.initCoordinates();
        btnCoordenadas.textContent = '❌ Ocultar Coordenadas';
      } else {
        window.disableCoordinates();
        btnCoordenadas.textContent = '📍 Mostrar Coordenadas';
      }
    } else {
      console.error('❌ initCoordinates o disableCoordinates no están definidas.');
    }
  });

  // Evento para el botón "Dibujo Libre"
  btnDibujoLibre.addEventListener('click', () => {
    if (typeof window.initDrawingTools === 'function') {
      window.initDrawingTools();
    } else {
      console.error('❌ initDrawingTools no está definida.');
    }
  });

  // Evento para el botón "Vectorización"
  btnVectorizacion.addEventListener('click', () => { // <--- Asegurarse que btnVectorizacion esté disponible
    if (typeof window.initVectorTool === 'function') {
      window.initVectorTool();
    } else {
      console.error('❌ initVectorTool no está definida.');
    }
  });

  // Inicialmente, el sidebar principal está abierto
  updateMapMargin();

  console.log("✅ Sidebar principal, de capas y de herramientas funcionales.");
}

});