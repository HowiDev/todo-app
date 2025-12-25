# 📝 Todo App met E-mail Notificaties

Een persoonlijke todo lijst app die elke ochtend om 8:00 een overzicht stuurt via e-mail.

## 🚀 Features

- ✅ Taken toevoegen met onderwerp en vervaldatum
- 📧 Automatische dagelijkse e-mail notificaties om 8:00
- 🎯 Taken sorteren: Achterstallig, Vandaag, Binnenkort
- ✔️ Taken afvinken en verwijderen.
- 💾 Opslag in geheugen (upgrade naar database .mogelijk)

## 🛠️ Technologie

- Backend: Node.js + Express
- E-mail: Nodemailer + Gmail SMTP
- Frontend: HTML + Tailwind CSS

## 📦 Installatie Lokaal

```bash
npm install
```

Maak een `.env` bestand:
```env
GMAIL_USER=jouwemail@gmail.com
GMAIL_APP_PASSWORD=jouw16cijferigewachtwoord
PORT=3000
```

Start de server:
```bash
npm start
```

## 🌐 Deployment

Deze app is gedeployed op Render.com voor 24/7 beschikbaarheid.

## 👤 Auteur

Wim Hoornaert