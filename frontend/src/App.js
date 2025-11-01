import React, { useState, useMemo } from 'react';
import axios from 'axios';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { motion, AnimatePresence } from 'framer-motion';
import usePlacesAutocomplete, {
  getGeocode,
  getLatLng,
} from "use-places-autocomplete";

// --- KONSTANTEN ---
const API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://127.0.0.1:8000';

const CATEGORIES = [
  "Essen & Trinken",
  "Kultur & Geschichte",
  "Natur & Aussichtspunkte",
  "Shopping & Märkte",
  "Unterkünfte",
  "Erlebnisse & Aktivitäten"
];

const CATEGORY_COLORS = {
  "Essen & Trinken": "red",
  "Kultur & Geschichte": "blue",
  "Natur & Aussichtspunkte": "green",
  "Shopping & Märkte": "yellow",
  "Unterkünfte": "purple",
  "Erlebnisse & Aktivitäten": "orange"
};

const MAP_LIBRARIES = ['places'];

const animationVariants = {
  hidden: { opacity: 0, y: -20 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 }
};

// --- Hauptkomponente ---
function App() {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: MAP_LIBRARIES,
  });

  if (loadError) {
    return <div className="text-red-500 text-center mt-10 p-4">Fehler beim Laden der Google Maps API. Bitte überprüfen Sie Ihren API-Schlüssel und die Internetverbindung.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-4 sm:p-10">
      {isLoaded ? <TravelMap /> : <div>Lade Karte...</div>}
    </div>
  );
}

// --- Unterkomponente für die Karte und Logik ---
function TravelMap() {
  // --- STATE ---
  const [country, setCountry] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [limit, setLimit] = useState(10);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  
  const [mapCenter, setMapCenter] = useState({ lat: 51.1657, lng: 10.4515 });
  const [mapZoom, setMapZoom] = useState(5);
  const [markers, setMarkers] = useState([]);

  const { 
    ready,
    value,
    suggestions: { status, data },
    setValue,
    clearSuggestions 
  } = usePlacesAutocomplete({
    requestOptions: { types: ["(cities)"] },
    debounce: 300,
  });

  // --- HANDLER ---
  const handleInput = (e) => {
    setValue(e.target.value);
  };

  const handleSelect = ({ description }) => () => {
    setValue(description, false);
    clearSuggestions();

    getGeocode({ address: description })
      .then((results) => {
        const { lat, lng } = getLatLng(results[0]);
        setMapCenter({ lat, lng });
        setMapZoom(12);

        const cityComponent = results[0].address_components.find(c => c.types.includes('locality'));
        const countryComponent = results[0].address_components.find(c => c.types.includes('country'));
        
        setValue(cityComponent ? cityComponent.long_name : description, false);
        setCountry(countryComponent ? countryComponent.long_name : '');
      });
  };

  const handleCategoryChange = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const parseCSV = (csvText) => {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim());
    const locations = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      const location = {};
      headers.forEach((header, index) => {
        location[header] = values[index] ? values[index].trim() : '';
      });
      locations.push(location);
    }
    return locations;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!value || selectedCategories.length === 0) {
      setError('Bitte geben Sie eine Stadt an und wählen Sie mindestens eine Kategorie.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);
    setMarkers([]);

    const formData = new FormData();
    formData.append('city', value);
    formData.append('country', country);
    formData.append('categories', JSON.stringify(selectedCategories));
    formData.append('limit', limit);

    try {
      const response = await axios.post(`${BACKEND_URL}/generate`, formData);
      const { csv, kml, message } = response.data;

      const csvResponse = await axios.get(`${BACKEND_URL}/maps/${csv}`);
      const parsedMarkers = parseCSV(csvResponse.data);
      
      const newMarkers = parsedMarkers
        .filter(m => m.Latitude && m.Longitude)
        .map(m => {
            const category = Object.keys(CATEGORY_COLORS).find(c => m.Name.startsWith(c));
            return {
                lat: parseFloat(m.Latitude),
                lng: parseFloat(m.Longitude),
                name: m.Name,
                category: category,
            }
        });

      setMarkers(newMarkers);
      setSuccess({ message, csv, kml });

      if (newMarkers.length > 0) {
          setMapCenter({ lat: newMarkers[0].lat, lng: newMarkers[0].lng });
          setMapZoom(13);
      }

    } catch (err) {
      const errorMessage = err.response?.data?.detail?.error || 'Ein unerwarteter Fehler ist aufgetreten.';
      setError(errorMessage);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl bg-white rounded-lg shadow-2xl p-6 sm:p-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-2">AI Travel Map Generator</h1>
      <p className="text-center text-gray-500 mb-6 sm:mb-8">Erstellen Sie Ihre persönliche Reisekarte</p>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="space-y-4">
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700">🏙️ Stadt</label>
            <input 
              type="text" 
              value={value}
              onChange={handleInput}
              disabled={!ready}
              placeholder="z.B. Berlin"
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
            {status === 'OK' && 
              <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 shadow-lg">
                {data.map((suggestion) => (
                  <div 
                    key={suggestion.place_id} 
                    onClick={handleSelect(suggestion)} 
                    className="p-2 hover:bg-gray-100 cursor-pointer"
                  >
                    {suggestion.description}
                  </div>
                ))}
              </div>
            }
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">🌍 Land</label>
            <input type="text" value={country} readOnly placeholder="Wird automatisch ausgefüllt" className="mt-1 block w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md shadow-sm"/>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">🔢 Anzahl der Orte</label>
            <input type="number" value={limit} onChange={(e) => setLimit(e.target.value)} min="1" max="50" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"/>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">🗂️ Kategorien</label>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map(cat => (
              <label key={cat} className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-50 cursor-pointer">
                <input type="checkbox" checked={selectedCategories.includes(cat)} onChange={() => handleCategoryChange(cat)} className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"/>
                <span className="text-sm text-gray-600">{cat}</span>
              </label>
            ))}
          </div>
        </div>
        
        <div className="md:col-span-2">
          <button type="submit" disabled={loading || !ready} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base sm:text-lg font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-300 disabled:cursor-not-allowed">
            {loading ? '🧭 Wir bereiten Ihre Reise vor...' : (ready ? 'Karte erstellen 🌍' : 'Lade Karten-API...')}
          </button>
        </div>
      </form>

      <AnimatePresence>
        {error && (
          <motion.div initial="hidden" animate="visible" exit="exit" variants={animationVariants} className="text-center p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg">{error}</motion.div>
        )}
        {success && (
          <motion.div initial="hidden" animate="visible" exit="exit" variants={animationVariants} className="text-center p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg">
            {success.message}
            <div className="mt-2 font-semibold">
              <a href={`${BACKEND_URL}/maps/${success.csv}`} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">📄 CSV herunterladen</a>
              <span className="mx-2">|</span>
              <a href={`${BACKEND_URL}/maps/${success.kml}`} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">🗺️ KML herunterladen</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
      {markers.length > 0 && (
        <motion.div initial="hidden" animate="visible" exit="exit" variants={animationVariants} className="space-y-4">
          <div className="h-96 sm:h-[500px] w-full bg-gray-200 rounded-lg overflow-hidden relative">
            <GoogleMap mapContainerClassName="w-full h-full" center={mapCenter} zoom={mapZoom}>
              {markers.map((marker, index) => (
                <Marker 
                  key={index} 
                  position={{ lat: marker.lat, lng: marker.lng }}
                  title={marker.name}
                  icon={{ url: `http://maps.google.com/mapfiles/ms/icons/${CATEGORY_COLORS[marker.category]}-dot.png` }}
                />
              ))}
            </GoogleMap>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
              <h3 className="text-lg font-medium text-center mb-2">Legende</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs sm:text-sm">
                  {Object.entries(CATEGORY_COLORS).map(([category, color]) => (
                      <div key={category} className="flex items-center space-x-2">
                          <img src={`http://maps.google.com/mapfiles/ms/icons/${color}-dot.png`} alt={color} className="h-4 w-4"/>
                          <span>{category.replace('&', '&')}</span>
                      </div>
                  ))}
              </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

export default App;
