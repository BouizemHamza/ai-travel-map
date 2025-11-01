# AI Travel Map Generator

Dieses Projekt ist eine Webanwendung, die mit künstlicher Intelligenz personalisierte Reisekarten erstellt. Benutzer können eine Stadt und Reisekategorien auswählen, und die Anwendung generiert eine interaktive Google Map mit vorgeschlagenen Orten, die als CSV- und KML-Dateien heruntergeladen werden können.

## ✨ Features

- **Interaktive Kartenerstellung:** Generiert eine Google Map basierend auf Benutzereingaben.
- **Orts-Vorschläge:** Nutzt ein Python-Skript, um relevante Orte zu finden.
- **Kategorie-Filter:** Ermöglicht die Auswahl von Kategorien wie "Essen & Trinken", "Kultur" etc.
- **Daten-Export:** Bietet Download-Links für CSV- und KML-Dateien.
- **Moderne UI:** Eine saubere, responsive Benutzeroberfläche, die mit React und Tailwind CSS erstellt wurde.

## 🛠️ Tech Stack

- **Backend:** FastAPI (Python)
- **Frontend:** React (Create React App)
- **Karten:** @react-google-maps/api & use-places-autocomplete
- **HTTP-Client:** Axios
- **Styling:** Tailwind CSS
- **Entwicklung:** `concurrently` zum gleichzeitigen Ausführen von Front- und Backend.

---

## 🚀 Lokale Ausführung

### 1. Einrichtung (einmalig)

**a. Klonen & Installieren:**
   - Klonen Sie das Repository.
   - Installieren Sie die Backend- und Frontend-Abhängigkeiten:
     ```bash
     # Backend-Abhängigkeiten installieren
     cd backend
     python -m venv venv
     # Windows: .\venv\Scripts\activate | macOS/Linux: source venv/bin/activate
     pip install -r requirements.txt
     
     # Frontend-Abhängigkeiten installieren
     cd ../frontend
     npm install
     ```

**b. Umgebungsvariablen:**
   - Erstellen Sie eine Datei namens `.env` im `frontend`-Verzeichnis.
   - Fügen Sie Ihren Google Maps API-Schlüssel hinzu. Die Datei sollte so aussehen:
     ```
     REACT_APP_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY
     REACT_APP_BACKEND_URL=http://127.0.0.1:8000
     ```
   - **WICHTIG:** Ersetzen Sie `YOUR_GOOGLE_MAPS_API_KEY` durch Ihren tatsächlichen Schlüssel.

### 2. Projekt starten

1.  Öffnen Sie ein Terminal im `frontend`-Verzeichnis.
2.  Führen Sie den `dev`-Befehl aus:
    ```bash
    npm run dev
    ```
3.  Die React-App startet auf **http://localhost:3000**.
4.  Das FastAPI-Backend läuft auf **http://127.0.0.1:8000**.
5.  Generieren Sie eine Karte, indem Sie das Formular ausfüllen und auf „Karte erstellen 🌍“ klicken.

---

## ☁️ Deployment

### Backend (auf Render / Railway)

- **Typ:** Web Service (Python)
- **Build-Befehl:** `pip install -r requirements.txt`
- **Start-Befehl:** `uvicorn main:app --host 0.0.0.0 --port $PORT`

### Frontend (auf Vercel / Netlify)

- **Typ:** Static Site
- **Build-Befehl:** `npm install && npm run build`
- **Publish-Verzeichnis:** `frontend/build`
- **Umgebungsvariablen:**
  - `REACT_APP_GOOGLE_MAPS_API_KEY`: Ihr Google Maps API-Schlüssel.
  - `REACT_APP_BACKEND_URL`: Die URL Ihres bereitgestellten Backends (z.B. `https://your-backend.onrender.com`).

---

## 💡 Einbetten in WordPress

Sobald das Frontend bereitgestellt ist, können Sie es mit diesem `iframe`-Code auf einer WordPress-Seite einbetten. Passen Sie die `src`-URL an Ihre Frontend-URL an.

```html
<iframe 
  src="https://your-frontend-app.onrender.com" 
  width="100%" 
  height="900" 
  style="border:none;">
</iframe>
```