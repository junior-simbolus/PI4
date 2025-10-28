import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

# Carrega variáveis de ambiente
load_dotenv()

# Configurações do Banco de Dados
DB_HOST = os.getenv('DB_HOST', '3.130.239.90')
DB_PORT = os.getenv('DB_PORT', '5432')
DB_NAME = os.getenv('DB_NAME', 'banco')
DB_USER = os.getenv('DB_USER', 'postgres')
DB_PASS = os.getenv('DB_PASS', 'univesppi4')

# Constrói a URL de conexão (usando `postgresql+psycopg2` para garantir o PostGIS)
DATABASE_URL = os.getenv('DATABASE_URL') or f'postgresql+psycopg2://{DB_USER}:{DB_PASS}@{DB_HOST}:{DB_PORT}/{DB_NAME}'

app = Flask(__name__)
CORS(app)

# Cria o objeto de engine do SQLAlchemy
engine = create_engine(DATABASE_URL, future=True)


# ----------------------------------------------------
# Rota 1: Estatísticas Agregadas por Cidade (com filtro por Estado)
# Exemplo de uso: /api/estatisticas?estado=SP
# ----------------------------------------------------
@app.route('/api/estatisticas', methods=['GET'])
def estatisticas():
    # Obtém o parâmetro 'estado' da URL (ex: ?estado=SP). Se não existir, é None.
    estado_filtro = request.args.get('estado', None)

    # Base da consulta SQL
    sql_base = "SELECT municipio, estado, AVG(noise_level::numeric) as media_ruido, " \
               "AVG(pleasantness::numeric) as agradabilidade_media, COUNT(*) as qtd_medicoes, " \
               "AVG(ST_Y(ST_Centroid(geometry))) as lat, AVG(ST_X(ST_Centroid(geometry))) as lon " \
               "FROM rastreamentos WHERE noise_level IS NOT NULL "

    # Cláusula WHERE e parâmetros de ligação
    where_clause = ""
    params = {}

    if estado_filtro:
        # Se um estado for fornecido, adiciona o filtro
        where_clause = " AND estado = :estado_param"
        params['estado_param'] = estado_filtro  # Garante que o estado seja maiúsculo

    sql_final = text(sql_base + where_clause + " GROUP BY municipio, estado ORDER BY estado, municipio")

    with engine.connect() as conn:
        # Executa a query usando o parâmetro de ligação se houver filtro
        result = conn.execute(sql_final, params).all()

    retorno = [
        {
            'municipio': r[0],
            'estado': r[1],
            'media_ruido': float(r[2]) if r[2] is not None else None,
            'agradabilidade_media': float(r[3]) if r[3] is not None else None,
            'qtd_medicoes': int(r[4]),
            'lat': float(r[5]) if r[5] is not None else None,
            'lon': float(r[6]) if r[6] is not None else None
        } for r in result
    ]
    return jsonify(retorno)


# ----------------------------------------------------
# Rota 2: Top 10 Cidades com Mais Ruído (com filtro por Estado)
# Exemplo de uso: /api/top10_cidades?estado=SP
# ----------------------------------------------------
@app.route('/api/top10_cidades', methods=['GET'])
def top10_cidades():
    # Obtém o parâmetro 'estado' da URL
    estado_filtro = request.args.get('estado', None)

    # Base da consulta SQL
    sql_base = "SELECT municipio, estado, AVG(noise_level::numeric) as media_ruido " \
               "FROM rastreamentos WHERE noise_level IS NOT NULL "

    # Cláusula WHERE e parâmetros de ligação
    where_clause = ""
    params = {}

    if estado_filtro:
        # Se um estado for fornecido, adiciona o filtro
        where_clause = " AND estado = :estado_param"
        params['estado_param'] = estado_filtro

    sql_final = text(sql_base + where_clause + " GROUP BY municipio, estado ORDER BY media_ruido DESC LIMIT 10")

    with engine.connect() as conn:
        # Executa a query
        result = conn.execute(sql_final, params).all()

    retorno = [
        {'municipio': r[0], 'estado': r[1], 'media_ruido': float(r[2])} for r in result
    ]
    return jsonify(retorno)


# ----------------------------------------------------
# Rota 3: Resumo por Estado (Inalterada)
# ----------------------------------------------------
@app.route('/api/estados', methods=['GET'])
def resumo_estados():
    sql = text("SELECT estado, AVG(noise_level::numeric) as media_ruido, COUNT(*) as qtd_medicoes FROM rastreamentos " +
               "GROUP BY estado ORDER BY media_ruido DESC")
    with engine.connect() as conn:
        result = conn.execute(sql).all()
    retorno = [
        {
            'estado': r[0],
            'media_ruido': float(r[1]) if r[1] is not None else None,
            'qtd_medicoes': int(r[2])
        } for r in result
    ]
    return jsonify(retorno)


# ----------------------------------------------------
# Rota de Teste (Inalterada)
# ----------------------------------------------------
@app.route('/')
def index():
    return jsonify({'status': 'API OK'})


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)