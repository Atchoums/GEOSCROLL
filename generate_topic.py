import json
import os
import urllib.request
import urllib.error

# Chemin vers la base de données des sujets
JSON_PATH = "sujets.json"
API_KEY = os.environ.get("GEMINI_API_KEY")

if not API_KEY:
    raise RuntimeError("La variable d'environnement GEMINI_API_KEY est manquante.")

# 1. Charger les sujets existants pour éviter les doublons et incrémenter le jour
with open(JSON_PATH, "r", encoding="utf-8") as f:
    sujets = json.load(f)

next_jour = max((s.get("jour", 0) for s in sujets), default=0) + 1
titres_existants = [s.get("titre", "") for s in sujets]

# 2. Construire le prompt strictement au format de GéoFlash
prompt = f"""
Tu es un expert en géopolitique qui crée des capsules quotidiennes courtes et captivantes en français pour l'application GéoFlash.
Génère UN NOUVEAU sujet géopolitique inédit (différent de cette liste : {json.dumps(titres_existants, ensure_ascii=False)}).

Exemples de thèmes intéressants : câbles sous-marins, canal de Panama, canal de Suez, triangle du lithium, mer de Chine méridionale, espace et satellites Starlink, terres rares en Afrique, détroit d'Ormuz, etc.

Réponds UNIQUEMENT avec un objet JSON valide (sans texte autour, sans balises markdown ```json) respectant exactement cette structure :
{{
  "id": "identifiant-en-kebab-case",
  "jour": {next_jour},
  "categorie": "Économie | Climat | Tech | Ressources | Sécurité | Espace",
  "tempsLecture": "2 min",
  "localisation": "Zone géographique précise",
  "map": {{ "lat": 0.0, "lng": 0.0, "zoom": 5, "label": "Nom court sur la carte" }},
  "titre": "Titre accrocheur et clair",
  "resume": "Une phrase de résumé percutante.",
  "contexte": {{
    "chiffre": "Un chiffre clé (ex: 99%, 12 000, 3x)",
    "legende": "Explication courte du chiffre clé.",
    "details": "Un paragraphe de 2-3 phrases pour bien poser le contexte."
  }},
  "acteurs": [
    {{ "nom": "Acteur 1", "role": "Son rôle et ses intérêts en 1-2 phrases." }},
    {{ "nom": "Acteur 2", "role": "Son rôle et ses intérêts en 1-2 phrases." }},
    {{ "nom": "Acteur 3", "role": "Son rôle et ses intérêts en 1-2 phrases." }}
  ],
  "enjeuDemain": {{
    "titre": "Titre de l'enjeu futur",
    "texte": "Pourquoi ce sujet est crucial pour l'avenir (2-3 phrases)."
  }},
  "pourAllerPlusLoin": [
    {{
      "type": "Vidéo",
      "titre": "Titre de recherche YouTube pertinent",
      "url": "https://www.youtube.com/results?search_query=..."
    }},
    {{
      "type": "Article",
      "titre": "Titre d'article Wikipédia ou de référence",
      "url": "https://fr.wikipedia.org/wiki/..."
    }}
  ],
  "quiz": [
    {{
      "question": "Question 1 ?",
      "options": ["Option A", "Option B", "Option C"],
      "reponse": 0,
      "explication": "Explication concise."
    }},
    {{
      "question": "Question 2 ?",
      "options": ["Option A", "Option B", "Option C"],
      "reponse": 1,
      "explication": "Explication concise."
    }},
    {{
      "question": "Question 3 ?",
      "options": ["Option A", "Option B", "Option C"],
      "reponse": 2,
      "explication": "Explication concise."
    }}
  ]
}}
"""

# 3. Appel à l'API Gemini (aucune dépendance externe requise, uniquement stdlib Python)
url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={API_KEY}"
payload = {
    "contents": [{"parts": [{"text": prompt}]}],
    "generationConfig": {
        "responseMimeType": "application/json",
        "temperature": 0.7
    }
}

req = urllib.request.Request(
    url,
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST"
)

try:
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    raise RuntimeError(f"Erreur API Gemini ({e.code}) : {e.read().decode('utf-8')}")

raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
new_topic = json.loads(raw_text)

# Sécurité : forcer le numéro du jour
new_topic["jour"] = next_jour

# 4. Ajouter le nouveau sujet et sauvegarder
sujets.append(new_topic)
with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump(sujets, f, ensure_ascii=False, indent=2)

print(f"✅ Nouveau sujet ajouté (Jour {next_jour}) : {new_topic['titre']}")
