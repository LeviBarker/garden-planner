# Verdant — Angular Material Garden Planner

A modern, responsive garden planner built with **Angular 22**, **Angular Material (Material 3)**, and **Firebase** (Authentication, Cloud Firestore, and Hosting).

## Features

- **Overview Dashboard**: Live metrics for active beds, planted squares, harvest-ready crops, and tasks due today, plus quick-access bed previews and recent journal notes.
- **Interactive Garden Beds Planner**: Design custom-sized raised beds (up to 12×12 ft), click squares to assign plants, track growth stages (`seedling`, `growing`, `flowering`, `harvest-ready`), and get live **companion planting alerts** for adjacent squares.
- **Plant Catalog**: Browse 16 built-in vegetables, herbs, flowers, and fruits with spacing per sq ft, watering cadence, days to harvest, companion/avoid pairings, search & category filters, and add custom plant varieties.
- **Care Tasks & Schedule**: Filter tasks by Open, Due Today & Overdue, Completed, or All, with priority badges and bed links.
- **Journal & Harvest Log**: Track observations, weather shifts, soil amendments, milestones, and harvest yields.
- **Firebase Sync + Local Demo Mode**: Supports Email/Password, Google Sign-In, and Anonymous guest auth with real-time Cloud Firestore sync (`users/{userId}/...`). Automatically runs in Local Demo Mode (`localStorage`) until Firebase keys are configured.
- **Data Portability**: Export your garden backup to JSON or reset local demo data from Settings.

## Getting Started

```bash
npm install
npm start
```

Open `http://localhost:4200` in your browser. Everything works immediately in **Local Demo Mode** with sample beds, tasks, and journal entries.

## Connecting Firebase

1. Create a Firebase project (or pick an existing one):
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest projects:create my-verdant-garden --display-name "Verdant Garden"
   npx -y firebase-tools@latest use my-verdant-garden
   ```
2. Copy your Web App SDK config into `src/environments/environment.ts`:
   ```bash
   npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID> --project my-verdant-garden
   ```
3. Deploy Firestore rules, indexes, and Auth providers:
   ```bash
   npx -y firebase-tools@latest deploy --only firestore,auth
   ```
4. Build and deploy to Firebase Hosting:
   ```bash
   npm run build
   npx -y firebase-tools@latest deploy --only hosting
   ```

## Security Rules

Owner-isolated rules live in [`firestore.rules`](./firestore.rules), enforcing `request.auth != null && request.auth.uid == userId`, default-deny elsewhere, schema validation (`hasAll`/`hasOnly`), bounds checks, and immutable `createdAt` timestamps.

## GitHub Actions CI/CD

Workflows are configured in `.github/workflows/`:
- **`ci.yml`**: Installs dependencies and runs `npm run build` on every push to `main` and pull request.
- **`firebase-hosting-merge.yml`**: Deploys the production build to Firebase Hosting (`live` channel) on push to `main`.
- **`firebase-hosting-pull-request.yml`**: Deploys PR preview channels for pull requests.

To activate automated Firebase Hosting deploys, add these two repository secrets in **GitHub → Settings → Secrets and variables → Actions**:
- `FIREBASE_PROJECT_ID`: Your Firebase project ID.
- `FIREBASE_SERVICE_ACCOUNT`: Service account JSON key with Firebase Hosting Admin permissions.

(Until both secrets are set, the deploy workflows skip cleanly instead of failing.)

## Build

```bash
npm run build
```
