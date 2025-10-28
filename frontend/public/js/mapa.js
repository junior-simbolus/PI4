// Arquivo: frontend/public/js/mapa.js (VERSÃO FINAL COM CLUSTERING E DEBUG)

// VARIÁVEIS GLOBAIS: DADOS_MAPA, ESTADO_SELECIONADO

const DEFAULT_CENTER = [-14.235, -51.925]; // Centro do Brasil
const DEFAULT_ZOOM = 4;
const ESTADO_ZOOM = 6;

function getMarkerColor(noise) {
    if (noise < 55) return 'green';
    if (noise < 70) return 'orange';
    return 'red';
}

function inicializarMapa() {
    const mapElementId = 'map';
    const mapElement = document.getElementById(mapElementId);

    if (!mapElement) return;

    // 1. GARANTIA DE LIMPEZA
    // Destrói a instância anterior do mapa, se existir.
    if (mapElement._leaflet_id) {
        L.map(mapElementId).remove();
    }

    let centro = DEFAULT_CENTER;
    let zoom = DEFAULT_ZOOM;

    // 2. AJUSTE DO CENTRO
    const isGlobalView = !ESTADO_SELECIONADO || ESTADO_SELECIONADO === '';

    if (!isGlobalView && DADOS_MAPA.length > 0) {
        const estadoData = DADOS_MAPA.find(d => d.lat && d.lon);
        if (estadoData) {
            centro = [estadoData.lat, estadoData.lon];
            zoom = ESTADO_ZOOM;
        }
    }

    // 3. INICIALIZA O NOVO MAPA
    try {
        const map = L.map(mapElementId).setView(centro, zoom);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        // 4. PREPARAÇÃO DO GRUPO DE MARCADORES
        let markerLayer;

        if (isGlobalView) {
            // Tenta usar clustering (Alto volume de dados)
            if (typeof L.markerClusterGroup === 'function') {
                markerLayer = L.markerClusterGroup();
                console.log("Modo BRASIL: Usando Marker Clustering.");
            } else {
                // FALLBACK: Se o clustering falhar, usa LayerGroup simples para que o mapa não quebre.
                markerLayer = L.layerGroup();
                console.warn("Marker Cluster não carregado! Usando LayerGroup simples.");
            }
        } else {
            // Modo ESTADO: Usa LayerGroup padrão (baixo volume de dados)
            markerLayer = L.layerGroup();
            console.log("Modo ESTADO: Usando LayerGroup simples.");
        }

        // 5. ADICIONA MARCADORES
        DADOS_MAPA.forEach(cidade => {
            if (cidade.lat && cidade.lon && cidade.media_ruido) {
                const color = getMarkerColor(cidade.media_ruido);

                // Usa L.Marker com CircleMarker para melhor compatibilidade com clustering
                const marker = L.circleMarker([cidade.lat, cidade.lon], {
                    radius: 8,
                    color: color,
                    fillColor: color,
                    fillOpacity: 0.6,
                    weight: 1
                })
                .bindPopup(`
                    <strong>${cidade.municipio} / ${cidade.estado}</strong><br/>
                    Média de ruído: ${cidade.media_ruido.toFixed(1)} dB<br/>
                    Agradabilidade: ${cidade.agradabilidade_media ? cidade.agradabilidade_media.toFixed(1) : 'N/A'}<br/>
                    Medições: ${cidade.qtd_medicoes}
                `);

                markerLayer.addLayer(marker);
            }
        });

        // Adiciona a camada (Cluster ou LayerGroup) ao mapa
        map.addLayer(markerLayer);

        // 6. ADICIONA A LEGENDA
        adicionarLegenda(map);

    } catch (e) {
        // Loga qualquer erro de inicialização Leaflet que possa ser fatal
        console.error("ERRO FATAL DE RENDERIZAÇÃO DO MAPA. Verifique o console do navegador:", e);
    }
}

function adicionarLegenda(mapa) {
    // Código da função de legenda (mantenha o que você já tem)
    const legenda = L.control({ position: 'bottomright' });
    legenda.onAdd = function (map) {
        const div = L.DomUtil.create('div', 'info legend p-2');
        const niveis = [
            { threshold: 70, cor: 'red', label: '> 70 dB (Alto Risco)' },
            { threshold: 55, cor: 'orange', label: '55 - 70 dB (Acima OMS)' },
            { threshold: 0, cor: 'green', label: '< 55 dB (Aceitável OMS)' }
        ];

        div.innerHTML += '<strong>Nível Médio de Ruído</strong><br>';
        niveis.forEach(item => {
            // Nota: O estilo 'border-radius: 50%' faz o quadrado virar um círculo
            div.innerHTML +=
                `<i style="background:${item.cor}; width: 15px; height: 15px; float: left; margin-right: 8px; opacity: 0.8; border-radius: 50%;"></i> ${item.label}<br>`;
        });
        return div;
    };
    legenda.addTo(mapa);
}

document.addEventListener('DOMContentLoaded', inicializarMapa);