const express = require('express');
const path = require('path');
const axios = require('axios');

const app = express();
// Define a URL base da API Flask
const FLASK_API_URL = 'http://127.0.0.1:5000/api';

// Configurações do View Engine e arquivos estáticos
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use('/public', express.static(path.join(__dirname, 'public')));

app.get('/', async (req, res) => {
    // Captura o estado selecionado na URL (ex: ?estado=SP). Se não houver, é uma string vazia.
    const estado_selecionado = req.query.estado || '';

    try {
        // 1. Busca o Resumo por Estado (para o seletor de filtros/gráficos de resumo)
        // Isso é feito uma vez, sem filtro.
        const estadosResp = await axios.get(`${FLASK_API_URL}/estados`);
        const resumoEstadosList = estadosResp.data;

        // 2. Constrói o URL de filtro para as estatísticas e o Top 10
        const filtroURL = estado_selecionado ? `?estado=${estado_selecionado}` : '';

        // 3. Busca Estatísticas Agregadas (Cidades) - FILTRADA
        // Usamos a rota /api/estatisticas que já está configurada para aceitar o filtro
        console.log(`Buscando estatisticas com URL: ${FLASK_API_URL}/estatisticas${filtroURL}`);
        const estatisticasResp = await axios.get(`${FLASK_API_URL}/estatisticas${filtroURL}`);
        const estatisticas = estatisticasResp.data;

        // 4. Busca Top 10 Cidades (Ruído) - FILTRADA
        // Usamos a nova rota /api/top10_cidades que já está configurada para aceitar o filtro
        console.log(`Buscando Top 10 com URL: ${FLASK_API_URL}/top10_cidades${filtroURL}`);
        const top10Resp = await axios.get(`${FLASK_API_URL}/top10_cidades${filtroURL}`);
        const top10 = top10Resp.data;

        // Renderiza a página
        res.render('index', {
            estatisticas,
            top10,
            resumoEstadosList,
            estado_selecionado // Passa o estado selecionado para o Front-end EJS
        });

    } catch (err) {
        console.error("Erro ao carregar dados da API Flask:", err.message);
        // Em caso de erro (ex: API Flask inativa), retorna um array vazio para não quebrar o front-end
        res.render('index', {
            estatisticas: [],
            top10: [],
            resumoEstadosList: [],
            estado_selecionado: ''
        });
    }
});

const port = 3000;
app.listen(port, () => console.log(`Frontend rodando em http://localhost:${port}`));