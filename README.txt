GéoFlash — application web installable

STRUCTURE
- index.html : structure HTML de l'application
- css/styles.css : styles personnalisés, animations et carte Leaflet
- js/app.js : interface, cartes, quiz, boutique et profil
- js/quiz.js : sélection aléatoire du quiz XP et calcul des gains
- js/firebase.js : authentification Google et synchronisation Firestore
- js/data.js : sujets, grades, emblèmes et constantes
- js/storage.js : progression et données locales
- icons/ : emblèmes SVG distincts pour chaque monument de la boutique
- sujets.json : catalogue des capsules
- manifest.json, sw.js et icon.svg : installation PWA et cache hors ligne
- scripts/generate_topic.py : génération quotidienne des sujets
- tests/ : tests du générateur, du quiz XP et de la structure web

LANCEMENT LOCAL
Les modules JavaScript nécessitent un serveur HTTP : ne pas ouvrir index.html
directement avec le protocole file://.

    python -m http.server 8000

Ouvrez ensuite http://localhost:8000. Pour installer la PWA et utiliser le service
worker hors localhost, hébergez l'application en HTTPS.

PROGRESSION ET GÉNÉRATION
La progression est conservée dans localStorage et peut être synchronisée avec
Google/Firestore depuis l'onglet Compte. L'action GitHub quotidienne de génération
requiert le secret GEMINI_API_KEY.

TESTS
Les tests ciblés du quiz XP se lancent avec Node.js :

    node --experimental-default-type=module --test tests/quiz.test.js

NOTE ÉDITORIALE
Les enjeux géopolitiques évoluent : vérifiez les sources et les dates avant
d'utiliser ces fiches pour commenter l'actualité. Les quiz évaluent la compréhension
des mécanismes, pas l'adhésion à une interprétation unique.
