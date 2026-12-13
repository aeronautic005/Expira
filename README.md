# Expira — Expiration Date Management System

A cozy, offline-first mobile inventory app built with **React Native & Expo (100% pure JavaScript, zero TypeScript)** to organize products by storage location, scan barcodes, automate expiration reminders, and track consumption vs. waste.

## Features

- **Storage Zones:** Pre-seeded with *Pantry*, *Fridge*, *Freezer*, *Cellar*, and *Other*, plus custom storage zones with icons.
- **Dynamic Expiration Engine:** Automatic status badges (*Expired*, *Expiring Soon*, *Valid*), configurable alert thresholds, inline `- / +` quantity steppers, and quick-select expiry chips (`+3d` to `+6m`).
- **Offline-First Barcode Scanner:** Live camera EAN/UPC scanning (`expo-camera`) with instant local `products` caching + **Open Food Facts API** auto-fill, plus manual photo uploads (`expo-image-picker`).
- **Product Details:** Edit item metadata, upload/change photos, move batches between storage zones, or resolve as **Consumed** / **Discarded** with optional unit price.
- **Smart Expiration Reminders:** Scheduled local notifications (`expo-notifications`) with **Daily Digest** (prevents notification fatigue) or **Per-Item Alerts**, configurable reminder hour, and a live test alert trigger.
- **Reports & Exports:** Interactive SVG **Consumed vs. Discarded Donut Chart**, **6-Month Activity Trend Bar Chart**, filterable 7/30-day upcoming expirations, financial impact tracking, and **CSV / PDF** report exports.
- **Cozy Light & Dark Mode:** Warm cream & dusty/powder blue palette with harmonized terracotta, honey, and sage status badges.
- **Account Login & Cloud Sync (Supabase):** Works offline immediately; plug in Supabase credentials anytime to sync across devices.

---

## Quick Start

```bash
npm install
```

### Preview in VS Code / Browser (Phone-Sized Frame)
```bash
npm run web
```
Open the printed `http://localhost:8081` URL in your browser or VS Code **Simple Browser** (`Ctrl+Shift+P` → *Simple Browser: Show*). Desktop viewports automatically frame the app in a 390×844 phone shell.

### Run on iOS or Android (Expo Go)
```bash
npm start
```
Scan the QR code with the **Expo Go** app on your phone.

### Run Automated Tests
```bash
npm test
```

---

## Optional: Enable Cloud Sync with Supabase

Expira works offline out of the box. To enable multi-device Account Login & Cloud Sync:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run the entire [`supabase/schema.sql`](./supabase/schema.sql) script.
3. Copy `.env.example` to `.env` and fill in your project URL and anon key:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Restart the Expo server (`npm run web` or `npm start`) and sign up from the Welcome screen.
