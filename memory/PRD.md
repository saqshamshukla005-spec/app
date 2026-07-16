# ClassHub – College Management System PRD

## Product
A mobile-first React Native (Expo) college management app with **two panels**: Student and Admin. Blue & White Material Design 3 theme with smooth animations and safe-area aware layouts.

## Tech Stack
- **Frontend:** React Native (Expo SDK 54), expo-router (stack), expo-image, expo-linear-gradient, react-native-qrcode-svg, react-native-webview, expo-notifications
- **Backend:** FastAPI (async), Motor MongoDB, JWT auth via `python-jose`, bcrypt password hashing
- **Auth:** JWT (student: `student_id` + password, admin: `username` + password), tokens stored in expo-secure-store
- **Push:** Emergent-managed relay via `/api/register-push` + backend `send_push()` helper (works after Publish/deploy build)
- **File storage:** PDFs stored as base64 in Mongo

## Student Panel Features
- Student login (Student ID)
- Dashboard: greeting, overall attendance %, quick-access 2x4 grid, latest notices
- Profile with digital ID QR code
- Attendance: overall + per-subject with color-coded bars
- Notes: list + inline PDF viewer (react-native-webview)
- Notices, Events, Timetable (Mon–Sat chips), Assignments, Results
- Logout

## Admin Panel Features
- Secure admin login (username/password)
- Dashboard with 4 stat cards + 2x4 module grid
- Unified `/manage?entity=` screen for: Students, Teachers, Notices, Notes, Events, Timetable, Assignments, Results
- Add / Delete with a bottom sheet form
- Publishing a notice / note / event / assignment triggers push to all students (non-blocking)
- Logout

## Design
- Blue (#0F52BA) & White, Material 3, Plus Jakarta Sans display, generous spacing
- All interactive elements use `Pressable` with `testID`s
- Safe-area aware headers with gradient
- QR code with white backing for readability

## Auth
- Default admin seeded on startup: `admin` / `admin123` (idempotent)
- JWT expiry: 7 days
- All `/api/*` routes protected except login endpoints

## Deployment Notes
- Push notifications require `google-services.json` to be attached by user in Firebase Console, and then Publish → build via Emergent (Expo Go doesn't support push)
- `EMERGENT_PUSH_KEY` in backend `.env` is `placeholder` — auto-replaced by deployer at build time
