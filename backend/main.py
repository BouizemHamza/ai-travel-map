import subprocess
import os
import json
import shutil
from fastapi import FastAPI, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

app = FastAPI()

# CORS-Middleware für die React-Anwendung hinzufügen
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Maps-Verzeichnis erstellen
maps_dir = os.path.join(os.path.dirname(__file__), "maps")
os.makedirs(maps_dir, exist_ok=True)

CATEGORY_TRANSLATION = {
  "Essen & Trinken": "Food & Drink",
  "Kultur & Geschichte": "Culture & Heritage",
  "Natur & Aussichtspunkte": "Nature & Viewpoints",
  "Shopping & Märkte": "Shopping & Markets",
  "Unterkünfte": "Accommodation",
  "Erlebnisse & Aktivitäten": "Experiences & Activities"
}

@app.post("/generate")
async def generate(
    city: str = Form(...),
    country: str = Form(...),
    categories: str = Form(...), # JSON-String der Kategorien
    limit: int = Form(...)
):
    try:
        # Debug-Prints
        print("--- ANFRAGE ERHALTEN ---")
        print(f"Stadt: {city}, Land: {country}")
        print(f"Kategorien (JSON-String): {categories}")
        print(f"Limit: {limit}")

        german_categories = json.loads(categories)
        english_categories = [CATEGORY_TRANSLATION[cat] for cat in german_categories if cat in CATEGORY_TRANSLATION]

        if not english_categories:
            raise HTTPException(status_code=400, detail={"error": "Bitte wählen Sie mindestens eine gültige Kategorie."})

        script_path = "ai_travel_map_mvp.py" # Skript im selben Verzeichnis
        backend_dir = os.path.dirname(__file__)

        cmd = [
            "python",
            script_path,
            "--city", city,
            "--country", country,
            "--categories", *english_categories,
            "--limit", str(limit)
        ]

        print("\n--- FÜHRE SKRIPT AUS ---")
        print(f"Befehl: {' '.join(cmd)}")
        print(f"Arbeitsverzeichnis: {backend_dir}")

        process = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            check=True,
            cwd=backend_dir, # Skript im Kontext des Backend-Verzeichnisses ausführen
            encoding='utf-8' # UTF-8 für stdout/stderr sicherstellen
        )
        print("\n--- SKRIPT BEENDET ---")
        print(f"STDOUT: {process.stdout}")
        print(f"STDERR: {process.stderr}")


        # Dateinamen basierend auf Stadt und Land
        base_filename = f"{city.replace(' ', '_')}_{country.replace(' ', '_')}_map"
        csv_filename = f"{base_filename}.csv"
        kml_filename = f"{base_filename}.kml"

        # Pfade im ursprünglichen CWD (backend_dir)
        source_csv_path = os.path.join(backend_dir, csv_filename)
        source_kml_path = os.path.join(backend_dir, kml_filename)

        # Zielpfade im 'maps'-Verzeichnis
        dest_csv_path = os.path.join(maps_dir, csv_filename)
        dest_kml_path = os.path.join(maps_dir, kml_filename)

        # Prüfen, ob Dateien erstellt wurden und verschieben
        if not os.path.exists(source_csv_path) or not os.path.exists(source_kml_path):
            raise HTTPException(status_code=500, detail={"error": "Skript hat die erwarteten Dateien nicht erstellt."})

        shutil.move(source_csv_path, dest_csv_path)
        shutil.move(source_kml_path, dest_kml_path)
        print(f"\nDateien nach '{maps_dir}' verschoben.")

        return {
            "csv": csv_filename,
            "kml": kml_filename,
            "message": "✅ Ihre Karte wurde erfolgreich erstellt!"
        }

    except FileNotFoundError:
        print("FEHLER: Das Skript 'ai_travel_map_mvp.py' wurde nicht gefunden.")
        raise HTTPException(status_code=500, detail={"error": "Die Server-Konfiguration ist fehlerhaft. Das Ausführungsskript fehlt."})
    except subprocess.CalledProcessError as e:
        print(f"FEHLER bei der Skriptausführung: {e.stderr}")
        # Return the actual error from the script to the frontend for debugging
        raise HTTPException(status_code=500, detail={"error": f"Fehler bei der Kartenerstellung: {e.stderr}"})
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail={"error": "Ungültiges Format für Kategorien. Bitte überprüfen Sie Ihre Eingabe."})
    except HTTPException as e:
        # Re-raise HTTPExceptions to avoid being caught by the generic one
        raise e
    except Exception as e:
        print(f"Ein unerwarteter interner Fehler ist aufgetreten: {e}")
        # Generic error for the user to not expose implementation details
        raise HTTPException(status_code=500, detail={"error": "Ein unerwarteter interner Fehler ist aufgetreten. Bitte versuchen Sie es später erneut."})

@app.get("/map/{filename}")
async def get_map_file(filename: str):
    file_path = os.path.join(maps_dir, filename)
    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "File not found"}

@app.get("/")
def read_root():
    return {"Nachricht": "Willkommen beim AI Travel Map Generator"}
