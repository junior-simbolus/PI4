-- listar tabelas
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- colunas de pontos_medicoes
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'pontos_medicoes'
ORDER BY ordinal_position;