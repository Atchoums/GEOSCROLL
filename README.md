# GeoFlash

Capsules géopolitiques quotidiennes, quiz, progression, boutique et synchronisation
Google/Firestore. L'interface est séparée entre `index.html`, `css/styles.css` et
les modules `js/` ; `icons/` contient les emblèmes PNG et SVG des monuments et `sujets.json`
le catalogue.

Pour lancer localement, servez le dossier en HTTP avec `python -m http.server 8000`,
puis ouvrez `http://localhost:8000`. Les modules ES ne fonctionnent pas en
ouvrant directement le fichier `index.html`.

La génération quotidienne utilise `.github/workflows/daily-topic.yml` et le secret
GitHub `GEMINI_API_KEY`. Consultez `README.txt` pour le détail de la structure.
