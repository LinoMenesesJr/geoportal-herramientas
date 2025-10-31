// Inicializar mapa
const map = L.map('map').setView([0, 0], 2);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Capas
const drawnLayerGroup = L.layerGroup().addTo(map);
const tempLayer = L.layerGroup().addTo(map); // trazo en progreso

// Estado
let mode = 'move'; // 'move', 'draw', 'erase'
let currentLine = null;
const drawnHistory = [];

// HTML de controles
const controlsHTML = `
  <div class="control-group">
    <button id="toggleModeBtn" class="btn-primary">Modo: Mover</button>
  </div>
  <div class="control-group">
    <label for="colorPicker">Color</label>
    <input type="color" id="colorPicker" value="#ff0000">
  </div>
  <div class="control-group">
    <label for="weightSlider">Grosor: <span id="weightValue">3</span>px</label>
    <input type="range" id="weightSlider" min="1" max="10" value="3">
  </div>
  <div class="control-group">
    <button id="eraseBtn" class="btn-erase">Modo: Borrar</button>
  </div>
  <div class="control-group">
    <button id="undoBtn" class="btn-secondary">Deshacer último trazo</button>
    <button id="clearBtn">Limpiar todo</button>
  </div>
`;

// Insertar controles
document.getElementById('drawing-controls').innerHTML = controlsHTML;

// Referencias
const toggleBtn = document.getElementById('toggleModeBtn');
const eraseBtn = document.getElementById('eraseBtn');
const clearBtn = document.getElementById('clearBtn');
const undoBtn = document.getElementById('undoBtn');
const colorPicker = document.getElementById('colorPicker');
const weightSlider = document.getElementById('weightSlider');
const weightValue = document.getElementById('weightValue');

// Actualizar grosor
weightSlider.addEventListener('input', () => {
  weightValue.textContent = weightSlider.value;
});

// === FUNCIÓN PARA FORZAR EL CURSOR (clave para evitar que se pierda) ===
function forceCursor() {
  const container = map.getContainer();
  if (mode === 'move') {
    container.style.cursor = 'grab';
  } else if (mode === 'draw') {
    container.style.cursor = 'crosshair';
  } else if (mode === 'erase') {
    // SVG inline del borrador (escapado correctamente)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
      <path d="M3 12 L6 15 L13 8 L10 5 Z" fill="#333" stroke="#000" stroke-width="0.8"/>
      <path d="M10 5 L11 6 L8 9 L7 8 Z" fill="#555"/>
    </svg>`;
    const url = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    container.style.cursor = `url("${url}") 3 12, pointer`;
  }
}

// Actualizar botones y forzar cursor
function updateModeButtons() {
  toggleBtn.className = mode === 'draw' ? 'btn-secondary' : 'btn-primary';
  toggleBtn.textContent = mode === 'draw' ? 'Modo: Dibujar' : 'Modo: Mover';
  
  eraseBtn.className = mode === 'erase' ? 'btn-erase active' : 'btn-erase';
  eraseBtn.textContent = mode === 'erase' ? 'Modo: Borrar (activo)' : 'Modo: Borrar';

  // Quitar clases anteriores
  const container = map.getContainer();
  container.classList.remove('move-cursor', 'draw-cursor', 'erase-cursor');
  if (mode === 'move') container.classList.add('move-cursor');
  else if (mode === 'draw') container.classList.add('draw-cursor');
  else if (mode === 'erase') container.classList.add('erase-cursor');

  // Forzar cursor inmediatamente
  forceCursor();
}

// Interacciones del mapa
function enableMapInteractions() {
  map.dragging.enable();
  map.touchZoom.enable();
  map.doubleClickZoom.enable();
  map.scrollWheelZoom.enable();
}

function disableMapInteractions() {
  map.dragging.disable();
  map.touchZoom.disable();
  map.doubleClickZoom.disable();
  map.scrollWheelZoom.disable();
}

// Modo Dibujar
toggleBtn.addEventListener('click', () => {
  if (mode === 'draw') {
    mode = 'move';
    enableMapInteractions();
    if (currentLine) {
      tempLayer.clearLayers();
      drawnLayerGroup.addLayer(currentLine);
      drawnHistory.push(currentLine);
      currentLine = null;
    }
  } else {
    mode = 'draw';
    disableMapInteractions();
    if (currentLine) {
      tempLayer.clearLayers();
      drawnLayerGroup.addLayer(currentLine);
      drawnHistory.push(currentLine);
      currentLine = null;
    }
  }
  updateModeButtons();
});

// Modo Borrar
eraseBtn.addEventListener('click', () => {
  if (mode === 'erase') {
    mode = 'move';
    enableMapInteractions();
  } else {
    mode = 'erase';
    disableMapInteractions();
    if (currentLine) {
      tempLayer.clearLayers();
      drawnLayerGroup.addLayer(currentLine);
      drawnHistory.push(currentLine);
      currentLine = null;
    }
  }
  updateModeButtons();
});

// Limpiar
clearBtn.addEventListener('click', () => {
  drawnLayerGroup.clearLayers();
  tempLayer.clearLayers();
  drawnHistory.length = 0;
  currentLine = null;
  updateModeButtons(); // asegurar cursor
});

// Deshacer
undoBtn.addEventListener('click', () => {
  if (drawnHistory.length === 0) return;
  const last = drawnHistory.pop();
  drawnLayerGroup.removeLayer(last);
  updateModeButtons(); // mantener cursor
});

// Eventos de dibujo
map.on('mousedown', (e) => {
  if (mode === 'draw') {
    currentLine = L.polyline([e.latlng], {
      color: colorPicker.value,
      weight: parseInt(weightSlider.value),
      smoothFactor: 1
    });
    tempLayer.addLayer(currentLine);
  } else if (mode === 'erase') {
    const layers = drawnLayerGroup.getLayers();
    const point = map.latLngToContainerPoint(e.latlng);
    const tolerance = 10;

    for (const layer of layers) {
      if (!(layer instanceof L.Polyline)) continue;
      const latlngs = layer.getLatLngs();
      if (latlngs.length < 2) continue;

      for (let i = 0; i < latlngs.length - 1; i++) {
        const p1 = map.latLngToContainerPoint(latlngs[i]);
        const p2 = map.latLngToContainerPoint(latlngs[i + 1]);
        const dist = distanceToSegment(point, p1, p2);
        if (dist <= tolerance) {
          drawnLayerGroup.removeLayer(layer);
          const idx = drawnHistory.indexOf(layer);
          if (idx !== -1) drawnHistory.splice(idx, 1);
          return;
        }
      }
    }
  }
});

map.on('mousemove', (e) => {
  if (mode === 'draw' && currentLine) {
    const latlngs = currentLine.getLatLngs();
    latlngs.push(e.latlng);
    currentLine.setLatLngs(latlngs);
  }
});

map.on('mouseup', () => {
  if (mode === 'draw' && currentLine) {
    tempLayer.clearLayers();
    drawnLayerGroup.addLayer(currentLine);
    drawnHistory.push(currentLine);
    currentLine = null;
    // ¡Importante! Mantener el cursor
    forceCursor();
  }
});

map.on('mouseout', () => {
  if (mode === 'draw' && currentLine) {
    tempLayer.clearLayers();
    drawnLayerGroup.addLayer(currentLine);
    drawnHistory.push(currentLine);
    currentLine = null;
    forceCursor();
  }
});

// Prevenir arrastre y selección
map.getContainer().addEventListener('dragstart', (e) => {
  if (mode === 'draw' || mode === 'erase') {
    e.preventDefault();
  }
});

// Función auxiliar: distancia punto-segmento
function distanceToSegment(p, v, w) {
  const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  const proj = { x: v.x + t * (w.x - v.x), y: v.y + t * (w.y - v.y) };
  return Math.hypot(p.x - proj.x, p.y - proj.y);
}

// Inicializar
updateModeButtons();