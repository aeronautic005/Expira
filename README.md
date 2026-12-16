# Expira — Expiration Date Management System

![Expira — Mindful Pantry Tracking](screenshots/hero_banner.png)

A mobile-first, offline-capable expiration date and pantry inventory manager built with **React Native & Expo SDK 52 (100% pure JavaScript, zero TypeScript)** and **Supabase**. Expira helps households organize food by storage zone, scan product barcodes, receive timely expiration alerts, and visualize consumption vs. waste savings.

---

## Description

*Expira* transforms everyday kitchen and pantry tracking into a calm, editorial mobile experience. Designed around an organic warm oat-sand and deep forest-olive palette with bundled studio photography and full Dark Mode support, the app tracks individual product batches across customizable storage zones (*Pantry*, *Fridge*, *Freezer*, *Cellar*, *Other*, and user-created zones). It works completely offline from the first tap and optionally connects to **Supabase** for real email authentication and two-way cloud synchronization across devices.

## Problem Being Addressed

- **Preventable Household Food Waste:** Perishable groceries often get pushed to the back of refrigerators and pantries until they expire unnoticed.
- **Hidden Financial Loss:** Without tracking unit prices and discard history, households rarely see how much money is lost to spoilage each month.
- **High-Friction Inventory Logging:** Complex spreadsheet or desktop trackers are too slow to use right after a grocery trip, causing users to abandon tracking.

## Objectives

1. Provide a fast, low-friction mobile workflow for logging groceries with barcode scanning, quick-select expiry chips, and one-tap restocking.
2. Build an **offline-first** dual-persistence architecture (`expo-sqlite` on iOS/Android and mirrored `AsyncStorage` on Web) with seamless two-way **Supabase** cloud sync.
3. Deliver clear, actionable freshness visibility through urgency timelines, a 7-day expiry calendar strip, local reminder notifications, and exportable **CSV / PDF** waste analytics.

## Target Users

- Everyday households, students, and home cooks looking to cut grocery waste and save money.
- Anyone managing multi-zone kitchen storage (pantry shelves, fridge, freezer, cellar) who wants an installable iOS/Android **PWA** or standalone **Android APK**.

## Main Features

- **Splash Screen, Editorial Onboarding & Account Authentication (`SplashScreen`, `OnboardingScreen`, `WelcomeAuthScreen`):** Animated forest-olive launch screen with the custom Pantry Jar emblem, 3-slide interactive intro with top-right `Skip →` shortcut, real **Supabase Email Sign In / Sign Up** (with password visibility toggle), plus instant **Guest Offline Mode**.

| Launch Splash Screen | Onboarding Intro | Welcome & Account Auth |
| :---: | :---: | :---: |
| ![Splash Screen](screenshots/highlights/splash.png) | ![Onboarding Intro](screenshots/highlights/onboarding.png) | ![Welcome Auth](screenshots/highlights/auth.png) |

- **Editorial Home Dashboard & Adaptive Dark Mode (`DashboardScreen`, `ThemeContext`):** Personalized time-of-day greeting, full-bleed freshness check hero card, circular photographic **Storage Zones** (`View All` / `Show Less` grid + custom zone creator with Studio Photo, Gallery Photo, or Minimal Icon covers), **7-Day Expiry Calendar Strip**, global shelf search, **Use Soon** priority shelf, **Quick Restock** shortcuts, and one-tap Light/Dark mode switching.

| Home Dashboard (Light Mode) | Home Dashboard (Dark Mode) |
| :---: | :---: |
| ![Home Dashboard](screenshots/highlights/home_dashboard.png) | ![Home Dark Mode](screenshots/highlights/dark_mode.png) |

- **Priority Watchlist, Rescue Hub & Quick-Add Flow (`LocationDetailScreen`, `QuickAddModal`, `ProductDetailScreen`):** Live **Value at Risk** banner with one-tap expired cleanup, filter pills (`All`, `Expired`, `Soon`, `Fresh`), `Soonest` / `Value` sorting, urgency timeline grouping, one-tap `Consumed` / `Discard` resolution, and an organized **Add to Pantry** sheet featuring camera barcode scanning (`expo-camera` + Open Food Facts API), photo capture, visual zone pills, alert lead-time chips, and inline quantity steppers.

| Expiring Watchlist & Value at Risk | Add to Pantry Modal |
| :---: | :---: |
| ![Expiring Watchlist](screenshots/highlights/watchlist.png) | ![Add to Pantry Modal](screenshots/highlights/quick_add.png) |

- **Waste Analytics, Export Studio & Native Settings (`ReportsScreen`, `SettingsScreen`):** **Efficiency Score** card comparing consumed vs. discarded value, interactive **6-Month Activity** trend chart (tap any month to focus, tap again for the full 6-month overview), **Inventory by Zone** breakdown, **CSV / PDF** export studio (`expo-print` + `expo-sharing`), and a grouped native mobile Settings screen (editable profile name, appearance, currency, date format, alert lead window, default zone, Daily Digest / Per-Item notifications, two-way Cloud Sync, and local data controls).

| Reports & 6-Month Analytics | Profile & Native Settings |
| :---: | :---: |
| ![Reports Analytics](screenshots/highlights/reports.png) | ![Profile and Settings](screenshots/highlights/settings.png) |

## Technologies Used

Built with **100% pure JavaScript** on **React Native & Expo SDK 52**:

- **Core Framework:** `react`, `react-native`, `expo` (managed workflow), `react-native-web`, `react-native-safe-area-context`.
- **Offline Persistence & Cloud Sync:** `expo-sqlite` (native SQLite), `@react-native-async-storage/async-storage` (web & session persistence), `@supabase/supabase-js` (PostgreSQL + Row Level Security + Email Auth).
- **Camera, Media & Barcode Lookup:** `expo-camera` (EAN/UPC scanning), `expo-image-picker`, and **Open Food Facts v2 API** with local product caching.
- **Notifications, Charts & Exports:** `expo-notifications`, `react-native-svg` (custom charts & brand emblem), `expo-print`, `expo-sharing`, and `@expo/vector-icons` (`Ionicons`).
- **Deployment & Distribution:** Installable **PWA** (`public/manifest.json`, `public/sw.js`, `vercel.json`, `netlify.toml`) and **Expo EAS Build** (`eas.json`) for standalone Android `.apk` / `.aab` binaries.

## Architecture & Engineering Highlights

- **Unified Offline-First Repository (`src/services/database.js`):** Abstracts native `expo-sqlite` and web `AsyncStorage` behind one consistent async API so every screen works identically offline on iOS, Android, and Web.
- **Two-Way Cloud Sync (`src/services/sync.js` & `supabase/schema.sql`):** Pushes local pending mutations and pulls remote snapshots with last-write-wins merging, protected by per-user Supabase **Row Level Security (RLS)** policies so data survives app reinstalls and syncs across devices.
- **Timezone-Safe Batch Lifecycle (`src/utils/expiry.js`):** Strict `YYYY-MM-DD` calendar validation (`isValidDateString`) and local-midnight parsing (`parseLocalDate`) prevent UTC off-by-one-day bugs, while separate inventory batches with the same barcode track independent expiry dates.
- **Responsive Cross-Platform Shell (`PhoneFrame`, `AppModal`, `FloatingNavBar`):** Automatically frames desktop browser previews in a `390×844` mobile shell while rendering edge-to-edge full-screen on physical phones and standalone iOS/Android PWAs.
- **Automated Unit Testing (`tests/expira.test.mjs`):** Built-in Node test runner (`node --test`) verifying date validation, timezone safety, expiry status boundaries, countdown formatting, and multi-batch independence.

## Instructions for Running the App

Requires **Node.js 18+** and **npm**.

### 1. Install Dependencies
```bash
npm install
```

### 2. Preview Locally in Browser (Desktop Phone Frame or Mobile Web)
```bash
npm run web
```
Open the printed `http://localhost:8081` URL in your browser or VS Code **Simple Browser** (`Ctrl+Shift+P` → *Simple Browser: Show*).

### 3. Run on iOS or Android via Expo Go
```bash
npm start
```
Scan the QR code with the **Expo Go** app on your phone.

### 4. Run Automated Tests
```bash
npm test
```

### 5. Optional: Enable Live Auth & Cloud Sync (Supabase)
Expira works completely offline out of the box. To enable multi-device accounts and cloud backup:
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
4. Restart the server (`npx expo start --web --clear`) and create an account from the Welcome screen.

### 6. Install as a Phone App (PWA or Android APK)
- **iOS & Android Home-Screen PWA (Vercel / Netlify):** Connect this repository (build settings are auto-detected via [`vercel.json`](./vercel.json) and [`netlify.toml`](./netlify.toml)), add the two `EXPO_PUBLIC_SUPABASE_*` environment variables, deploy, then open the live URL on your phone → **Safari Share → Add to Home Screen** (iOS) or **Chrome `⋮` → Install app** (Android).
- **Standalone Android APK (Expo EAS):**
  ```bash
  npx eas-cli login
  npx eas-cli build:configure
  npx eas-cli build -p android --profile preview
  ```

## Project Structure

```text
App.js                  Root app shell, splash/onboarding/auth flow, tab & modal routing
app.json                Expo app metadata, icons, splash screen, permissions & PWA config
eas.json                Expo EAS Build profiles (preview APK & production AAB)
vercel.json             Vercel static web deploy configuration
netlify.toml            Netlify static web deploy configuration
assets/
  icon.png              1024x1024 forest-olive Pantry Jar app icon
  images/               Bundled warm-linen studio photography for hero, zones, and items
public/
  index.html            Standalone PWA HTML shell with iOS/Android safe-area handling
  manifest.json         Web App Manifest for Home-Screen installation
  sw.js                 Pass-through Service Worker enabling native PWA install prompts
  icon.png              PWA & Apple Touch Icon
screenshots/
  hero_banner.png       README 3-phone iPhone 15 hero showcase
  highlights/           Individual iPhone 15 framed feature screenshots
src/
  assets/media.js       Static photo registry & storage zone cover resolver
  components/           BrandHeader, FloatingNavBar, PhoneFrame, AppModal, SplashScreen,
                        ReportCharts, BarcodeScannerModal, AddLocationModal, DepleteModal, StatusBadge
  context/              AuthContext, InventoryContext, SettingsContext
  screens/              OnboardingScreen, WelcomeAuthScreen, DashboardScreen,
                        LocationDetailScreen, ProductDetailScreen, QuickAddModal,
                        ReportsScreen, SettingsScreen
  services/             database.js, supabase.js, sync.js, barcodeLookup.js,
                        notifications.js, reportExport.js
  theme/                colors.js (Light & Dark palettes), typography.js, ThemeContext.js
  utils/                expiry.js, id.js, photoPicker.js
supabase/
  schema.sql            PostgreSQL schema & Row Level Security policies
tests/
  expira.test.mjs       Unit test suite for expiry engine & batch logic
```

## Known Limitations & Future Improvements

- **Web vs. Native Capabilities:** Live camera barcode scanning (`expo-camera`) and scheduled background push reminders (`expo-notifications`) run natively in Expo Go and EAS APK builds; on Web/PWA, barcode entry falls back gracefully to manual lookup and in-app alert previews.
- **Product Database Coverage:** Barcode auto-fill relies on the community-maintained Open Food Facts API; niche local items can be saved once and are cached locally for instant future scans.
- **Planned Enhancements:** Shared household/family workspaces, receipt OCR scanning, smart recipe suggestions for expiring ingredients, and full offline asset caching via Workbox.
