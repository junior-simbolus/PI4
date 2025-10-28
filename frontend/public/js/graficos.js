// Arquivo: frontend/public/js/graficos.js (VERSÃO ESTRUTURALMENTE CORRETA)

// As variáveis DADOS_MAPA e ESTADO_SELECIONADO são injetadas no index.ejs.

// Helper para obter a cor do marcador (para ser usado no mapa E no gráfico scatter)
function getMarkerColor(noise) {
    if (noise < 55) return 'green';
    if (noise < 70) return 'orange';
    return 'red';
}

function processarDadosParaGraficos(dados) {
    let pleasantnessTotal = 0;
    let pleasantnessCount = 0;

    const ruidoDistribuicao = {
        baixo: 0,   // < 55 dB
        medio: 0,   // 55 dB a 70 dB
        alto: 0     // > 70 dB
    };

    const cidadesParaScatter = [];

    dados.forEach(cidade => {
        let agradabilidade = null;
        let ruido = null;

        // 1. Processa Agradabilidade (Garante flexibilidade de nomeclatura)
        let pleasantnessValue = cidade.agradabilidade_media || cidade.media_agradabilidade;
        if (pleasantnessValue !== null && pleasantnessValue !== undefined && pleasantnessValue !== "") {
            const parsedAgradabilidade = parseFloat(pleasantnessValue);
            if (!isNaN(parsedAgradabilidade)) {
                 agradabilidade = parsedAgradabilidade;
                 pleasantnessTotal += agradabilidade;
                 pleasantnessCount++;
            }
        }

        // 2. Processa Ruído
        if (cidade.media_ruido !== null && cidade.media_ruido !== undefined && cidade.media_ruido !== "") {
            const parsedRuido = parseFloat(cidade.media_ruido);
            if (!isNaN(parsedRuido)) {
                ruido = parsedRuido;
                if (ruido < 55) {
                    ruidoDistribuicao.baixo++;
                } else if (ruido >= 55 && ruido <= 70) {
                    ruidoDistribuicao.medio++;
                } else {
                    ruidoDistribuicao.alto++;
                }
            }
        }

        // Adiciona ao Scatter Plot APENAS se ambos os dados forem válidos
        if (agradabilidade !== null && ruido !== null) {
            cidadesParaScatter.push({
                x: ruido,
                y: agradabilidade,
                municipio: cidade.municipio,
                estado: cidade.estado,
                ruidoNivel: getMarkerColor(ruido)
            });
        }
    });

    console.log(`[Gráfico Scatter] Total de pontos criados: ${cidadesParaScatter.length}`);

    const mediaAgradabilidade = pleasantnessCount > 0
        ? pleasantnessTotal / pleasantnessCount
        : 0;

    return {
        mediaAgradabilidade: mediaAgradabilidade,
        ruidoDistribuicao: ruidoDistribuicao,
        cidadesParaScatter: cidadesParaScatter
    };
}

// ====================================================================
// FUNÇÃO DE RENDERIZAÇÃO PRINCIPAL
// ====================================================================

function renderizarGraficos() {
    const dadosProcessados = processarDadosParaGraficos(DADOS_MAPA);
    const estadoTitulo = ESTADO_SELECIONADO || 'Brasil';

    // ----------------------------------------------------
    // GRÁFICO 1: Distribuição de Ruído (Donut/Pie Chart)
    // ----------------------------------------------------
    const ctxRuido = document.getElementById('ruidoChart').getContext('2d');

    if (window.ruidoChartInstance) {
        window.ruidoChartInstance.destroy();
    }

    window.ruidoChartInstance = new Chart(ctxRuido, {
        type: 'doughnut',
        data: {
            labels: [
                `Baixo Ruído (< 55 dB): ${dadosProcessados.ruidoDistribuicao.baixo}`,
                `Médio Ruído (55-70 dB): ${dadosProcessados.ruidoDistribuicao.medio}`,
                `Alto Ruído (> 70 dB): ${dadosProcessados.ruidoDistribuicao.alto}`
            ],
            datasets: [{
                label: 'Cidades',
                data: [
                    dadosProcessados.ruidoDistribuicao.baixo,
                    dadosProcessados.ruidoDistribuicao.medio,
                    dadosProcessados.ruidoDistribuicao.alto
                ],
                backgroundColor: [
                    'rgba(75, 192, 192, 0.7)',
                    'rgba(255, 159, 64, 0.7)',
                    'rgba(255, 99, 132, 0.7)'
                ],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Distribuição de Cidades por Nível de Ruído'
                }
            }
        }
    });


    // ----------------------------------------------------
    // GRÁFICO 2: Ruído vs. Agradabilidade (Scatter Plot)
    // ----------------------------------------------------
    const ctxPleasantness = document.getElementById('pleasantnessChart').getContext('2d');

    if (window.pleasantnessChartInstance) {
        window.pleasantnessChartInstance.destroy();
    }

    // Preparar os datasets para o scatter plot, filtrando por cor
    const datasets = ['green', 'orange', 'red'].map(nivel => {
        const cor = nivel === 'green' ? 'rgba(75, 192, 192, 0.7)' :
                    nivel === 'orange' ? 'rgba(255, 159, 64, 0.7)' :
                    'rgba(255, 99, 132, 0.7)';
        const label = nivel === 'green' ? '< 55 dB (Baixo Ruído)' :
                      nivel === 'orange' ? '55-70 dB (Médio Ruído)' :
                      '> 70 dB (Alto Ruído)';

        return {
            label: label,
            data: dadosProcessados.cidadesParaScatter.filter(c => c.ruidoNivel === nivel),
            backgroundColor: cor,
            borderColor: cor.replace('0.7', '1'),
            pointRadius: 6,
            pointHoverRadius: 8
        };
    });

    window.pleasantnessChartInstance = new Chart(ctxPleasantness, {
        type: 'scatter',
        data: {
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Ruído vs. Agradabilidade Sonora por Cidade (${estadoTitulo})`
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const cidade = context.raw;
                            return `Cidade: ${cidade.municipio}/${cidade.estado} - Ruído: ${cidade.x.toFixed(1)} dB - Agradabilidade: ${cidade.y.toFixed(1)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: {
                        display: true,
                        text: 'Média de Ruído (dB)'
                    },
                    min: 0,
                    max: 100
                },
                y: {
                    type: 'linear',
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Média de Agradabilidade (1-5)'
                    },
                    min: 0,
                    max: 100
                }
            }
        }
    });
}

// Inicia a renderização dos gráficos ao carregar o DOM
document.addEventListener('DOMContentLoaded', renderizarGraficos);