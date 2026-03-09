# Alibaba ICBU SaaS MVP

FastAPI backend + Vite React frontend integrating Alibaba OAuth, product sync, and deployment guides.

## Features
- Alibaba OAuth 2.0 (code flow)
- Product sync (alibaba.icbu.product.list.get)
- Mock mode for local development
- HTTPS dev setup
- BaoTa (宝塔) deployment guide + Nginx reverse proxy

## Getting Started (Local Dev)
1. Backend
   - Copy `backend/.env.example` to `backend/.env` and fill keys
   - `cd backend` and `pip install -r requirements.txt`
   - `python -m uvicorn app.main:app --host 0.0.0.0 --port 8000`
2. Frontend
   - `cd frontend` and `npm i`
   - `npm run dev` then open `https://127.0.0.1:3000`

## Deployment
- See [docs/deploy/baota.md](docs/deploy/baota.md)

## Security Notes
- Do not commit secrets: `backend/.env` is gitignored
- Configure Alibaba App IP Whitelist with your server's public IPv4

