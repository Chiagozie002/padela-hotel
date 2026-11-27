# Padela Hotel (frontend phase)

Frontend only, running on demo data. No PHP or database yet.

## Run it
Open `index.html` in a browser (or serve the folder with XAMPP / `php -S localhost:8000`). Internet is needed for Bootstrap, Font Awesome 7, Google Fonts and the stand-in photos.

## Where things are
- `index.html` : single-page homepage
- `room-details.html?id=executive-suite` : room details page
- `reservation.html?room=executive-suite` : booking form with live price summary
- `booking-success.html?ref=...` : animated check mark, confetti and floating particles
- `check-reservation.html` : status tracking (demo: `PD-DEMOAPPR01` + `demo@padela.test`)
- `404.html`
- `cpanel/login.html`, `forgot-password.html`, `reset-password.html` : glassmorphism admin authentication
- `cpanel/dashboard.html` : live stats, charts, recent reservations and activity
- `cpanel/reservations.html` : search, filters, pagination, approve + assign room, reject, cancel, check-in/out, trash/restore
- `cpanel/rooms.html` (physical rooms + edit modal), `add-room.html`, `categories.html` (categories and room types), `customers.html`, `messages.html`, `trash.html`, `settings.html`, `profile.html`
- `assets/css/style.css` : design tokens (CSS variables), light/dark themes and all components
- `assets/js/demo-data.js` : ALL demo content (rooms, categories, facilities, gallery, settings)
- `assets/js/api-demo.js` : fake endpoints. Each function maps to a real PHP endpoint later
- `assets/js/layout.js` : shared navbar, offcanvas and footer (become PHP includes)
- `effects.js` : confetti + particles (off when reduced motion is on)
- `reservation.js`, `success.js`, `track.js`
- Admin: `admin-data.js` (rooms, categories, customers, messages, trash, settings, profile demo layer), `admin-images.js` (upload previews + checks), `admin-ui.js`, `admin-session.js`, `admin-demo.js` (demo data + room-allocation rules), `admin-layout.js`, `confirmation.js`, `auth.js`, `dashboard.js`, `reservations.js`
- `theme.js`, `toast.js`, `lightbox.js`, `common.js`, `rooms.js`, `home.js`, `room-details.js`

## Not built yet
The PHP/MySQL backend, PHPMailer emails, the expiry cron job and `database/padela_hotel.sql`. All frontend pages are finished.

## Backend later
Delete `demo-data.js`, rewrite the bodies of `api-demo.js` as `fetch()` calls, and turn the `.html` pages into `.php`.


Demo bookings are saved in your browser's localStorage, so they disappear if you clear site data.

## Admin demo login
Email `admin@padela.test`, password `Padela@2026` (demo only, never reuse). Open `cpanel/login.html`. Use the avatar menu > Reset demo data to restore the sample reservations.

Note: admin changes are saved only in the admin's browser (demo store). The public pages still read `demo-data.js`, so a room added in the admin does not appear on the public site until the backend connects both.

## Naming note
`assets/js/rooms.js` is the PUBLIC room-card builder. The admin Room Management page uses `assets/js/admin-rooms.js`.
