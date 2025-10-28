# PI4 - Dashboard de Poluição Sonora

## Requisitos
- Python 3.12
- Node.js 18+
- PostgreSQL com PostGIS (se usar geometria)

## Backend
1. Vá para backend/
2. Copie .env.example para .env e ajuste as credenciais
3. Crie um venv: python -m venv venv
4. Ative e instale:
   venv\Scripts\activate    (Windows)
   pip install -r requirements.txt
5. Rode: python app.py  (API em http://localhost:5000)

## Frontend
1. Vá para frontend/
2. npm install
3. npm start  (vai rodar em http://localhost:3000)

## Observações
- Ajuste DB credentials em backend/.env.example ou usando DATABASE_URL env var.
- Certifique-se que Flask está rodando antes de abrir o frontend.