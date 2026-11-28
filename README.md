# TrackOil

Plateforme de traçabilité d'huile d'olive (olive → bouteille) : producteurs, parcelles, récoltes, lots, analyses qualité, stocks, expéditions, GPS, ERP, rapports, QR, assistant IA.

## Stack

- Frontend: React + Vite + Tailwind
- Backend local: Node.js (`server/index.mjs`) + SQLite (`node:sqlite`)
- API: `/api/*` (auth, entités CRUD, intégrations, fonctions)

## Démarrage

```bash
npm install
npm run dev
```

- Frontend Vite: http://localhost:5173 (proxy `/api`)
- API locale: http://localhost:3001

Production:
```bash
npm run build
npm run start
```

## IA open source / compatible OpenAI

Le projet supporte un fournisseur IA **OpenAI-compatible** (recommandé: [Ollama](https://ollama.com)) pour remplacer les fonctions IA.

### Avec Ollama (local, open source, gratuit)

Option Docker (gratuit):
```bash
docker compose up -d ollama
docker exec -it $(docker ps -qf name=ollama) ollama pull llama3.2
```

Ou installation locale: https://ollama.com puis `ollama pull llama3.2`.

Configurer `.env` (voir `.env.example`):
```env
AI_BASE_URL=http://localhost:11434/v1
AI_API_KEY=ollama
AI_MODEL=llama3.2
```
Redémarrer le serveur. Sans IA configurée, l’app utilise des fallbacks locaux gratuits (règles/OCR Tesseract.js).

Fonctionnalités IA couvertes:
- **InvokeLLM / Assistant vocal**: commandes structurées + réponses via modèle si configuré, fallback rule-based local.
- **Extraction de documents**: endpoint `/api/integrations/core/extract` utilise le modèle si configuré.
- **OCR client**: `tesseract.js` (open source) utilisé dans le scanner de documents pour OCR local navigateur.

## Variables d'environnement

Voir `.env.example`.

## Déploiement cloud gratuit

### Frontend (Vercel - gratuit)
1. Importer le repo GitHub dans Vercel.
2. Build: `npm run build`, Output: `dist`.
3. Variable env: `VITE_API_BASE_URL=https://<votre-backend>.onrender.com/api`

### Backend (Render - gratuit)
1. Créer un Web Service Render depuis le repo.
2. Render détecte `render.yaml` (ou: Build `npm install`, Start `node server/index.mjs`).
3. Ajouter les variables AI gratuites si besoin (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`).

> Note: le plan gratuit Render met le service en veille après inactivité et le filesystem est éphémère (SQLite local peut être réinitialisé au redéploiement/redémarrage). Pour une persistance 100% cloud gratuite, migrer la DB vers un Postgres gratuit (Neon/Supabase free tier) est la prochaine étape.

## Remarques

- GPS SHAB/ERP nécessitent des endpoints et clés externes.
- Pour une parité 100% avec une instance SaaS externe, configurer les services externes (IA, GPS, ERP, paiement, email/SMS).