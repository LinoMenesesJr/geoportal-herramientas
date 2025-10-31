// Variables globales (accesibles desde app.js)
let measureAction = null;
let coordsControl = null;
let coordsEventBound = false;
let coordsActive = false;

let drawingActive = false;
let drawMode = 'move';
let currentLine = null;
let drawnLayerGroup = null;
let tempLayer = null;
let drawnHistory = [];
let colorPicker = '#ff0000';
let weightValue = 3;

// Variables para la herramienta de vectorización
let vectorCreatorInstance = null;
let vectorToolActive = false; // <-- Nueva variable para rastrear el estado

// Funciones globales (exponerlas al window)
window.initMeasureDistance = function () {
  if (typeof L === 'undefined' || typeof window.map === 'undefined') {
    console.error('❌ Leaflet o el mapa no están inicializados.');
    return;
  }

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

  disableAllTools();
  if (measureAction) {
    if (measureAction._measurementStarted) measureAction._finishMeasure();
    measureAction.disable();
    measureAction = null;
  }
  measureAction = new L.MeasureAction(window.map, { model: "distance", color: '#FF0080' });
  measureAction.enable();
};

window.initMeasureArea = function () {
  if (typeof L === 'undefined' || typeof window.map === 'undefined') {
    console.error('❌ Leaflet o el mapa no están inicializados.');
    return;
  }

  disableAllTools();
  if (measureAction) {
    if (measureAction._measurementStarted) measureAction._finishMeasure();
    measureAction.disable();
    measureAction = null;
  }
  measureAction = new L.MeasureAction(window.map, { model: "area", color: '#FF0080' });
  measureAction.enable();
};

window.initCoordinates = function () {
  if (typeof L === 'undefined' || typeof window.map === 'undefined') {
    console.error('❌ Leaflet o el mapa no están inicializados.');
    return;
  }

  disableAllTools();
  if (!coordsControl) {
    var customCoordinateOptions = {
      position: 'bottomleft',
      latitudeText: 'lat.',
      longitudeText: 'lon.',
      promptText: 'Presiona Ctrl+C para copiar las coordenadas',
      precision: 4
    };
    coordsControl = new L.Control.Coordinates(customCoordinateOptions).addTo(window.map);
  }
  L.DomUtil.removeClass(coordsControl._container, 'hidden');
  coordsControl.active = true;

  if (!coordsEventBound) {
    window.map.on('click', function(e) { coordsControl.setCoordinates(e); });
  }
  coordsEventBound = true;

  window.map.getContainer().style.cursor = 'crosshair';
  coordsActive = true;
};

window.disableCoordinates = function () {
  if (coordsControl) {
    L.DomUtil.addClass(coordsControl._container, 'hidden');
    coordsControl.active = false;
    if (coordsEventBound) {
      window.map.off('click', coordsControl.setCoordinates, coordsControl);
      coordsEventBound = false;
    }
    window.map.getContainer().style.cursor = '';
    coordsActive = false;
    if (coordsControl._marker) {
      window.map.removeLayer(coordsControl._marker);
      coordsControl._marker = null;
    }
  }
};

window.initDrawingTools = function () {
  if (typeof L === 'undefined' || typeof window.map === 'undefined') {
    console.error('❌ Leaflet o el mapa no están inicializados.');
    return;
  }

  if (drawingActive) return;

  // Crear capas si no existen
  if (!drawnLayerGroup) {
    drawnLayerGroup = L.layerGroup().addTo(window.map);
    tempLayer = L.layerGroup().addTo(window.map);
    drawnHistory = [];
  }

  // Renderizar controles en la sidebar
  const toolsPanel = document.getElementById('herramientas-content');
  if (!toolsPanel) {
    console.error('❌ No se encontró el contenedor de herramientas.');
    return;
  }

  // Evitar duplicados
  if (document.getElementById('drawing-controls')) {
    document.getElementById('drawing-controls').remove();
  }

  const controlsHTML = `
    <div id="drawing-controls">
      <div class="control-group">
        <button id="toggleDrawModeBtn" class="btn-primary">Modo: Dibujar</button>
      </div>
      <div class="control-group">
        <label for="drawColor">Color</label>
        <input type="color" id="drawColor" value="${colorPicker}">
      </div>
      <div class="control-group">
        <label for="drawWeight">Grosor: <span id="drawWeightValue">${weightValue}</span>px</label>
        <input type="range" id="drawWeight" min="1" max="10" value="${weightValue}">
      </div>
      <div class="control-group">
        <button id="toggleEraseModeBtn" class="btn-erase">Modo: Borrar</button>
      </div>
      <div class="control-group">
        <button id="undoDrawBtn" class="btn-secondary">Deshacer</button>
        <button id="clearDrawBtn">Limpiar todo</button>
      </div>
    </div>
  `;

  const div = document.createElement('div');
  div.innerHTML = controlsHTML;
  toolsPanel.appendChild(div.firstElementChild);

  // Asignar referencias
  const toggleDrawBtn = document.getElementById('toggleDrawModeBtn');
  const toggleEraseBtn = document.getElementById('toggleEraseModeBtn');
  const clearBtn = document.getElementById('clearDrawBtn');
  const undoBtn = document.getElementById('undoDrawBtn');
  const colorInput = document.getElementById('drawColor');
  const weightSlider = document.getElementById('drawWeight');
  const weightValueSpan = document.getElementById('drawWeightValue');

  // Actualizar valores desde estado
  colorInput.value = colorPicker;
  weightSlider.value = weightValue;
  weightValueSpan.textContent = weightValue;

  // Eventos
  weightSlider.addEventListener('input', () => {
    weightValue = parseInt(weightSlider.value);
    weightValueSpan.textContent = weightValue;
  });

  colorInput.addEventListener('input', () => {
    colorPicker = colorInput.value;
  });

  toggleDrawBtn.addEventListener('click', () => {
    if (drawMode === 'draw') {
      setDrawMode('move');
    } else {
      setDrawMode('draw');
    }
  });

  toggleEraseBtn.addEventListener('click', () => {
    if (drawMode === 'erase') {
      setDrawMode('move');
    } else {
      setDrawMode('erase');
    }
  });

  clearBtn.addEventListener('click', () => {
    drawnLayerGroup.clearLayers();
    tempLayer.clearLayers();
    drawnHistory = [];
    currentLine = null;
    updateDrawButtons();
  });

  undoBtn.addEventListener('click', () => {
    if (drawnHistory.length > 0) {
      const last = drawnHistory.pop();
      drawnLayerGroup.removeLayer(last);
    }
  });

  // Activar eventos del mapa
  window.map.on('mousedown', handleDrawMouseDown);
  window.map.on('mousemove', handleDrawMouseMove);
  window.map.on('mouseup', handleDrawMouseUp);
  window.map.on('mouseout', handleDrawMouseOut);

  // Desactivar interacciones del mapa en modo dibujo/borrar
  drawingActive = true;
  setDrawMode('draw'); // Iniciar en modo dibujo
};

function setDrawMode(mode) {
  // Finalizar trazo actual si es necesario
  if (currentLine && drawMode === 'draw') {
    finalizeCurrentLine();
  }

  drawMode = mode;

  // Actualizar interacciones del mapa
  if (mode === 'move') {
    window.map.dragging.enable();
    window.map.touchZoom.enable();
    window.map.doubleClickZoom.enable();
    window.map.scrollWheelZoom.enable();
    window.map.getContainer().style.cursor = 'grab';
  } else {
    window.map.dragging.disable();
    window.map.touchZoom.disable();
    window.map.doubleClickZoom.disable();
    window.map.scrollWheelZoom.disable();
    if (mode === 'draw') {
      window.map.getContainer().style.cursor = 'crosshair';
    } else if (mode === 'erase') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
        <path d="M3 12 L6 15 L13 8 L10 5 Z" fill="#333" stroke="#000" stroke-width="0.8"/>
        <path d="M10 5 L11 6 L8 9 L7 8 Z" fill="#555"/>
      </svg>`;
      const url = 'image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
      window.map.getContainer().style.cursor = `url("${url}") 3 12, pointer`;
    }
  }

  updateDrawButtons();
}

function updateDrawButtons() {
  const drawBtn = document.getElementById('toggleDrawModeBtn');
  const eraseBtn = document.getElementById('toggleEraseModeBtn');

  if (drawBtn) {
    drawBtn.className = drawMode === 'draw' ? 'btn-secondary' : 'btn-primary';
    drawBtn.textContent = drawMode === 'draw' ? 'Modo: Dibujar (activo)' : 'Modo: Dibujar';
  }

  if (eraseBtn) {
    eraseBtn.className = drawMode === 'erase' ? 'btn-erase active' : 'btn-erase';
    eraseBtn.textContent = drawMode === 'erase' ? 'Modo: Borrar (activo)' : 'Modo: Borrar';
  }
}

function finalizeCurrentLine() {
  if (currentLine) {
    tempLayer.clearLayers();
    drawnLayerGroup.addLayer(currentLine);
    drawnHistory.push(currentLine);
    currentLine = null;
  }
}

function handleDrawMouseDown(e) {
  if (drawMode === 'draw') {
    currentLine = L.polyline([e.latlng], {
      color: colorPicker,
      weight: weightValue,
      smoothFactor: 1
    });
    tempLayer.addLayer(currentLine);
  } else if (drawMode === 'erase') {
    const layers = drawnLayerGroup.getLayers();
    const point = window.map.latLngToContainerPoint(e.latlng);
    const tolerance = 10;

    for (const layer of layers) {
      if (!(layer instanceof L.Polyline)) continue;
      const latlngs = layer.getLatLngs();
      if (latlngs.length < 2) continue;

      for (let i = 0; i < latlngs.length - 1; i++) {
        const p1 = window.map.latLngToContainerPoint(latlngs[i]);
        const p2 = window.map.latLngToContainerPoint(latlngs[i + 1]);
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
}

function handleDrawMouseMove(e) {
  if (drawMode === 'draw' && currentLine) {
    const latlngs = currentLine.getLatLngs();
    latlngs.push(e.latlng);
    currentLine.setLatLngs(latlngs);
  }
}

function handleDrawMouseUp() {
  if (drawMode === 'draw' && currentLine) {
    finalizeCurrentLine();
  }
}

function handleDrawMouseOut() {
  if (drawMode === 'draw' && currentLine) {
    finalizeCurrentLine();
  }
}

function distanceToSegment(p, v, w) {
  const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  const proj = { x: v.x + t * (w.x - v.x), y: v.y + t * (w.y - v.y) };
  return Math.hypot(p.x - proj.x, p.y - proj.y);
}

function disableDrawingTools() {
  if (!drawingActive) return;

  // Finalizar trazo actual
  if (currentLine && drawMode === 'draw') {
    finalizeCurrentLine();
  }

  // Remover eventos
  window.map.off('mousedown', handleDrawMouseDown);
  window.map.off('mousemove', handleDrawMouseMove);
  window.map.off('mouseup', handleDrawMouseUp);
  window.map.off('mouseout', handleDrawMouseOut);

  // Restaurar interacciones del mapa
  window.map.dragging.enable();
  window.map.touchZoom.enable();
  window.map.doubleClickZoom.enable();
  window.map.scrollWheelZoom.enable();
  window.map.getContainer().style.cursor = '';

  // Ocultar controles
  const controls = document.getElementById('drawing-controls');
  if (controls) controls.remove();

  // Reset estado
  drawingActive = false;
  drawMode = 'move';
}

window.disableDrawingTools = disableDrawingTools;

window.initVectorTool = function () {
  console.log("initVectorTool llamada");

  if (typeof L === 'undefined') {
    console.error('❌ initVectorTool: Leaflet no está definido.');
    return;
  }
  if (typeof window.map === 'undefined') {
    console.error('❌ initVectorTool: El objeto "map" no está definido en el alcance global.');
    return;
  }

  console.log("initVectorTool: L y map están disponibles");

  // --- LÓGICA DE TOGGLE AQUÍ ---
  if (vectorToolActive) {
      // La herramienta ya está activa, así que la desactivamos
      console.log("initVectorTool: Vectorización ya activa, desactivando...");
      disableVectorTool(); // Llama a la función para limpiar
      // Abrir el sidebar de herramientas si no está abierto (puede ser deseable o no)
      if (typeof window.sidebarHerramientasVisible !== 'undefined' && window.sidebarHerramientasVisible !== true) {
          if (typeof window.btnHerramientas !== 'undefined') {
              window.btnHerramientas.click();
          } else {
              console.log("btnHerramientas no está disponible globalmente");
          }
      }
      return; // Salir después de desactivar
  }

  // Si llegamos aquí, la herramienta NO está activa, así que la activamos
  disableAllTools(); // Desactivar otras herramientas *antes* de activar esta
  console.log("initVectorTool: disableAllTools llamado");

  // Crear la instancia de L.VectorCreator, pasándole el mapa
  console.log("initVectorTool: Creando nueva instancia de L.VectorCreator con el mapa");
  vectorCreatorInstance = L.vectorCreator(window.map, {
    title: 'Vectorización'
  });

  // Crear el UI del sidebar
  console.log("initVectorTool: Creando UI del sidebar");
  const uiElement = vectorCreatorInstance.createUI();

  // Añadir el UI al contenedor del sidebar de herramientas
  const toolsPanel = document.getElementById('herramientas-content');
  if (toolsPanel) {
      console.log("initVectorTool: Añadiendo UI al sidebar");
      toolsPanel.appendChild(uiElement);
  } else {
      console.error("❌ No se encontró el contenedor #herramientas-content para añadir la UI de vectorización.");
  }

  // Activar la funcionalidad de dibujo en el mapa
  console.log("initVectorTool: Activando funcionalidad de dibujo en el mapa");
  vectorCreatorInstance.enableDrawing();

  // Marcar la herramienta como activa
  vectorToolActive = true;
  console.log("initVectorTool: Vectorización activada, estado marcado como activo");
};

window.disableVectorTool = function () {
  console.log("disableVectorTool llamada");

  if (vectorCreatorInstance) {
    // Desactivar la funcionalidad de dibujo en el mapa
    console.log("disableVectorTool: Desactivando funcionalidad de dibujo en el mapa");
    vectorCreatorInstance.disableDrawing();

    // Remover el UI del sidebar
    console.log("disableVectorTool: Removiendo UI del sidebar");
    if (vectorCreatorInstance._uiContainer && vectorCreatorInstance._uiContainer.parentNode) {
        vectorCreatorInstance._uiContainer.parentNode.removeChild(vectorCreatorInstance._uiContainer);
        vectorCreatorInstance._uiContainer = null; // Limpiar referencia
    }

    // Limpiar la instancia
    vectorCreatorInstance = null;
    vectorToolActive = false; // Marcar la herramienta como inactiva
    console.log("disableVectorTool: Instancia limpiada, estado marcado como inactivo");
  } else {
      console.log("disableVectorTool: No había instancia para desactivar");
      vectorToolActive = false; // Asegurar que el estado sea falso si no había instancia
  }
};

window.disableMeasureTool = function () {
  if (measureAction) {
    if (measureAction._measurementStarted) measureAction._finishMeasure();
    measureAction.disable();
    measureAction = null;
  }
};

function disableAllTools() {
  disableMeasureTool();
  disableCoordinates();
  disableDrawingTools();
  disableVectorTool(); // <-- Asegura que disableVectorTool se llame aquí también
}

// --- NUEVA FUNCIÓN: Exportar Capas como GeoJSON ---
window.exportActiveLayersAsGeoJSON = function () {
  const geojson = {
    type: "FeatureCollection",
    features: [],
    // Añadir metadatos globales
    meta: {
      exported_at: new Date().toISOString(),
      source: "Leaflet-Demo-App"
    }
  };

  // 1. Añadir capas superpuestas activas (de overlayMaps)
  if (typeof overlayMaps !== 'undefined') {
    for (const name in overlayMaps) {
      const layer = overlayMaps[name];
      if (window.map.hasLayer(layer)) {
        const geojsonData = layer.toGeoJSON();
        if (geojsonData.type === 'FeatureCollection') {
          geojson.features.push(...geojsonData.features.map(f => {
            if (!f.properties) f.properties = {};
            f.properties.source = "overlay_predefinido";
            f.properties.layer_name = name;
            return f;
          }));
        } else {
          if (!geojsonData.properties) geojsonData.properties = {};
          geojsonData.properties.source = "overlay_predefinido";
          geojsonData.properties.layer_name = name;
          geojson.features.push(geojsonData);
        }
      }
    }
  }

  // 2. Añadir capas dibujadas manualmente (dibujo libre)
  if (window.drawnLayerGroup && window.drawnLayerGroup.getLayers().length > 0) {
    window.drawnLayerGroup.eachLayer(function(layer) {
      if (layer.toGeoJSON) {
        const feature = layer.toGeoJSON();
        if (!feature.properties) feature.properties = {};
        feature.properties.source = "dibujo_libre";
        feature.properties.layer_name = "Dibujo Libre";
        feature.properties.style = layer.options; // Guardar estilo si es relevante
        geojson.features.push(feature);
      }
    });
  }

  // 3. Añadir capas vectorizadas (de la herramienta de vectorización)
  if (window.vectorCreatorInstance && window.vectorCreatorInstance._drawnItems) {
    // --- CAMBIO CLAVE AQUÍ ---
    // Si la herramienta de vectorización está activa, usar _selectedLayers
    // Si no está activa, usar todas las capas en _drawnItems
    let layersToExport;
    if (window.vectorToolActive && window.vectorCreatorInstance._selectedLayers && window.vectorCreatorInstance._selectedLayers.size > 0) {
      console.log("Exportando capas seleccionadas de la herramienta de vectorización.");
      layersToExport = Array.from(window.vectorCreatorInstance._selectedLayers);
    } else {
      console.log("Exportando todas las capas de la herramienta de vectorización.");
      layersToExport = window.vectorCreatorInstance._drawnItems.getLayers();
    }
    // ---
    layersToExport.forEach(function(layer) {
      if (layer.toGeoJSON) {
        const feature = layer.toGeoJSON();
        if (!feature.properties) feature.properties = {};
        feature.properties.source = "vectorizacion";
        feature.properties.layer_name = "Vectorización";
        feature.properties.style = layer.options; // Guardar estilo si es relevante
        geojson.features.push(feature);
      }
    });
  }

  // 4. Añadir marcadores de coordenadas si están activos
  if (window.coordsControl && window.coordsControl._marker && window.coordsControl.active) {
    const marker = window.coordsControl._marker;
    const latlng = marker.getLatLng();
    const markerFeature = {
      type: "Feature",
      properties: {
        source: "coordenadas_click",
        layer_name: "Marcador de Coordenadas",
        clicked_at: new Date().toISOString()
      },
      geometry: {
        type: "Point",
        coordinates: [latlng.lng, latlng.lat]
      }
    };
    geojson.features.push(markerFeature);
  }

  // 5. Validar y exportar
  if (geojson.features.length === 0) {
    alert("⚠️ No hay capas visibles o activas para exportar.");
    return;
  }

  const dataStr = JSON.stringify(geojson, null, 2);
  const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
  const exportName = 'capas_exportadas_' + new Date().toISOString().slice(0, 10) + '.geojson';

  const linkElement = document.createElement('a');
  linkElement.setAttribute('href', 'data:' + dataUri);
  linkElement.setAttribute('download', exportName);
  linkElement.click();

  console.log(`✅ Exportado ${geojson.features.length} features como GeoJSON.`);
};
