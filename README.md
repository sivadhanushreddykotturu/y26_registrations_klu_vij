# KLEF Y26 B.Tech Course Registration Assistant 🎓

A responsive, mobile-first **Progressive Web App (PWA)** designed for KLEF (KL University) first-year B.Tech students (Y26 batch). 

This app allows students to filter their branch registration option forms, select and rank **multiple backup faculty priorities** for each course, and generate an offline registration ticket sheet before ERP course registration.

---

## 🌟 Key Features

- **8 Branch/Category Option Forms**: Supports CSE Dayscholars, CSE Hostelers, CSE IoT, Civil, Electrical, Mechanical, and Trimester options.
- **Multi-Priority Ranking (P1, P2, P3...)**: Tap faculty options in order of preference to set backup choices if a section is full during registration.
- **Mobile-First Step-by-Step Wizard**: Smooth, non-overwhelming step-by-step guidance through each required course with horizontal navigation tabs.
- **100% Offline PWA Support**: Installable directly to home screens on iOS & Android via Service Worker (`sw.js`). Works offline without internet.
- **Persistent LocalStorage**: Auto-saves selections locally so choices persist across page refreshes or browser restarts.
- **Registration Ticket Export**:
  - 📸 **Download PNG Image Ticket**: Render high-DPI canvas ticket for photo galleries.
  - 📋 **Copy Summary Text**: Quick text output for WhatsApp/Notes.

---

## 🛠️ Technology Stack

- **Frontend**: HTML5, Vanilla CSS3 (Obsidian Dark UI), JavaScript (ES6+)
- **Storage & PWA**: Service Worker (`sw.js`), Web App Manifest (`manifest.json`), `localStorage` API
- **Data Layer**: Pre-parsed registration option dataset (`data.js`)

---

## 📱 Installation & Usage

1. Clone or download the repository.
2. Open `index.html` in any web browser, or serve using a static server:
   ```bash
   python -m http.server 8080
   ```
3. Open `http://localhost:8080` on your mobile device or browser.
4. **PWA Install**: Tap **Add to Home Screen** / **Install App** in Safari or Chrome.

---

## 📄 License

MIT License. Designed for KLEF Y26 B.Tech Registrations.
