// lib/buffer.js

// Verificación inicial para asegurar que L y Turf están disponibles
if (typeof L === 'undefined' || typeof turf === 'undefined') {
    console.error("buffer: Error crítico. Leaflet o Turf.js no están cargados correctamente.");
    console.error("Asegúrate de que 'leaflet.js' y '@turf/turf.min.js' se carguen ANTES de este script.");
    throw new Error("Leaflet o Turf.js no disponibles.");
}

// Definir la clase principal (NO extiende L.Control)
L.BufferTool = L.Class.extend({

    options: {
        title: 'Buffer Tool',
        bufferColor: '#ff7800',
        bufferWeight: 2,
        bufferOpacity: 0.4,
        bufferFillColor: '#ff7800'
    },

    // initialize ahora recibe el mapa directamente
    initialize: function (map, options) {
        L.Util.setOptions(this, options);
        this._map = map; // <-- Recibimos el mapa aquí
        this._bufferLayer = null; // <-- Capa del buffer actual
        this._uiContainer = null; // <-- Contenedor del UI para el sidebar
    },

    // Método para crear el panel de UI (HTML) del sidebar
    createUI: function () {
        if (this._uiContainer) {
            // Si ya existe, devolverlo
            return this._uiContainer;
        }

        const container = L.DomUtil.create('div', 'buffer-panel');
        container.innerHTML = `
            <h4>${this.options.title}</h4>
            <div class="buffer-actions">
                <label for="buffer-radius-input">Radio (km):</label>
                <input type="number" id="buffer-radius-input" value="1" min="0.1" step="0.1">
                <button class="btn btn-sm" id="buffer-apply-btn">Aplicar Buffer</button>
                <button class="btn btn-sm" id="buffer-clear-btn">Limpiar Buffer</button>
                <button class="btn btn-sm" id="buffer-export-btn">Exportar Buffer</button>
            </div>
            <div id="buffer-status">Ningún buffer aplicado.</div>
        `;

        this._uiContainer = container;
        this._initUIEvents(container); // Inicializar eventos del UI
        return container;
    },

    // Inicializar eventos del UI del sidebar (botones, sliders)
    _initUIEvents: function (container) {
        const self = this;

        // Aplicar Buffer
        container.querySelector('#buffer-apply-btn').addEventListener('click', function () {
            const radiusInput = container.querySelector('#buffer-radius-input').value;
            const radius = parseFloat(radiusInput);
            if (isNaN(radius) || radius <= 0) {
                alert("Por favor, introduce un número válido mayor a 0.");
                return;
            }
            // Asegurarse de que this._map exista antes de aplicar el buffer
            if (!self._map) {
                console.error("❌ BufferTool: El mapa no está disponible.");
                alert("El mapa no está listo. Intenta nuevamente.");
                return;
            }
            self._applyBuffer(radius);
        });

        // Limpiar Buffer
        container.querySelector('#buffer-clear-btn').addEventListener('click', function () {
            self._clearBuffer();
        });

        // Exportar Buffer
        container.querySelector('#buffer-export-btn').addEventListener('click', function () {
            self._exportBuffer();
        });
    },

    // Método para aplicar buffer a las capas seleccionadas o activas
    _applyBuffer: function (radius) {
        console.log("Aplicando buffer con radio:", radius);

        // Asegurarse de que this._map exista
        if (!this._map) {
            console.error("❌ BufferTool: El mapa no está disponible para aplicar el buffer.");
            return;
        }

        // Obtener capas a las que aplicar buffer
        // Prioridad: Capas seleccionadas en vectorización
        let layersToBuffer = [];
        if (window.vectorCreatorInstance && window.vectorCreatorInstance._selectedLayers && window.vectorCreatorInstance._selectedLayers.size > 0) {
            console.log("Usando capas seleccionadas de vectorización.");
            layersToBuffer = Array.from(window.vectorCreatorInstance._selectedLayers);
        }
        // Luego: Todas las capas de vectorización
        else if (window.vectorCreatorInstance && window.vectorCreatorInstance._drawnItems) {
            console.log("Usando todas las capas de vectorización.");
            layersToBuffer = window.vectorCreatorInstance._drawnItems.getLayers();
        }
        // Luego: Capas dibujadas libremente
        else if (window.drawnLayerGroup && window.drawnLayerGroup.getLayers().length > 0) {
            console.log("Usando capas dibujadas libremente.");
            layersToBuffer = window.drawnLayerGroup.getLayers();
        }
        // Si no hay capas, error
        else {
            console.warn("No hay capas disponibles para aplicar buffer.");
            alert("No hay capas seleccionadas ni dibujadas para aplicar buffer.");
            return;
        }

        // Procesar las capas y crear buffer
        const featuresToBuffer = [];
        layersToBuffer.forEach(layer => {
            if (layer.toGeoJSON) {
                const feature = layer.toGeoJSON();
                featuresToBuffer.push(feature);
            }
        });

        let geojsonData;
        if (featuresToBuffer.length === 1) {
            geojsonData = featuresToBuffer[0];
        } else {
            geojsonData = {
                type: "FeatureCollection",
                features: featuresToBuffer
            };
        }

        this._createBuffer(geojsonData, radius);
    },

    // Método interno para crear y mostrar el buffer
    _createBuffer: function (geojsonData, radius) {
        // Asegurarse de que this._map exista
        if (!this._map) {
            console.error("❌ BufferTool: El mapa no está disponible para crear el buffer.");
            return;
        }

        // Remover buffer anterior si existe
        this._clearBuffer();

        let buffered;

        // Si es un FeatureCollection
        if (geojsonData.type === 'FeatureCollection') {
            const bufferedFeatures = geojsonData.features
                .map(feature => {
                    try {
                        return turf.buffer(feature, radius, { units: 'kilometers' });
                    } catch (e) {
                        console.warn("No se pudo aplicar buffer a una feature:", e);
                        return null;
                    }
                })
                .filter(feature => feature !== null);

            buffered = {
                type: 'FeatureCollection',
                features: bufferedFeatures
            };
        } else {
            // Si es un solo feature
            try {
                buffered = turf.buffer(geojsonData, radius, { units: 'kilometers' });
            } catch (e) {
                console.error("Error al aplicar buffer:", e);
                alert("No se pudo aplicar el buffer a la geometría seleccionada.");
                return;
            }
        }

        // Añadir buffer al mapa
        this._bufferLayer = L.geoJSON(buffered, {
            style: {
                fillColor: this.options.bufferFillColor,
                weight: this.options.bufferWeight,
                opacity: 1,
                color: this.options.bufferColor,
                fillOpacity: this.options.bufferOpacity
            }
        }).addTo(this._map);

        // Ajustar vista al buffer
        if (this._bufferLayer.getBounds && this._map.fitBounds) {
            this._map.fitBounds(this._bufferLayer.getBounds());
        }

        // Actualizar estado
        const statusEl = this._uiContainer ? this._uiContainer.querySelector('#buffer-status') : null;
        if (statusEl) {
            statusEl.textContent = `Buffer de ${radius} km aplicado.`;
        }

        console.log("Buffer aplicado y añadido al mapa.");
    },

    // Método para limpiar el buffer actual
    _clearBuffer: function () {
        if (this._bufferLayer && this._map) { // Verificar que _map también exista
            this._map.removeLayer(this._bufferLayer);
            this._bufferLayer = null;
            console.log("Buffer removido del mapa.");

            // Actualizar estado
            const statusEl = this._uiContainer ? this._uiContainer.querySelector('#buffer-status') : null;
            if (statusEl) {
                statusEl.textContent = "Ningún buffer aplicado.";
            }
        }
    },

    // Método para exportar el buffer como GeoJSON
    _exportBuffer: function () {
        if (!this._bufferLayer) {
            alert("No hay un buffer activo para exportar.");
            return;
        }

        const geojson = this._bufferLayer.toGeoJSON();
        geojson.metadata = {
            exported_at: new Date().toISOString(),
            source: "Leaflet-Demo-App-Buffer"
        };

        const dataStr = JSON.stringify(geojson, null, 2);
        const dataUri = 'application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        const exportName = 'buffer_exportado_' + new Date().toISOString().slice(0, 10) + '.geojson';

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', '' + dataUri);
        linkElement.setAttribute('download', exportName);
        linkElement.click();

        console.log("Buffer exportado como GeoJSON.");
    }

});

// --- DEFINICIÓN DEL FACTORY FUNCTION ---
// Como el UMD wrapper ha sido eliminado, definimos L.bufferTool directamente
// en el ámbito global, asumiendo que L ya está disponible.
if (typeof L !== 'undefined' && L.Class && L.BufferTool) {
    L.bufferTool = function (map, options) { // Ahora se pasa el mapa aquí
        return new L.BufferTool(map, options);
    };
    console.log("✅ L.bufferTool ha sido definido correctamente (como L.Class).");
} else {
    console.error("❌ L.bufferTool NO se pudo definir (como L.Class). Verifique que L.BufferTool existe.");
}