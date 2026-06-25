# 🎀 Miyabi — Bot WhatsApp (sans IA externe)

Bot WhatsApp avec une personnalité tsundere, connecté via pairing code sur un numéro fixe.
Toutes les fonctionnalités passent par des commandes textuelles avec préfixe — aucune clé API externe n'est nécessaire.

## 🚀 Installation locale

```bash
npm install
cp .env.example .env
# Édite .env avec ton numéro et tes identifiants admin
npm start
```

Au premier démarrage, le code d'appairage WhatsApp s'affiche dans les logs.
Va dans WhatsApp > Appareils liés > Connecter un appareil > Entrer le code.

## ⚙️ Variables d'environnement

```env
PORT=3000
BOT_NUMBER=237XXXXXXXXX     # numéro sur lequel le bot se connecte
PREFIX=/                    # préfixe de toutes les commandes
OWNER_NUMBER=33XXXXXXXXX    # numéro admin
MOTHER_NUMBER=33XXXXXXXXX   # numéro "mère" (ton un peu plus doux)
BOT_NAME=Miyabi
SEND_STICKERS=true
YTDLP_PATH=                 # vide = utilise yt-dlp depuis le PATH
```

## 📜 Commandes disponibles

| Commande | Description |
|---|---|
| `/telecharge audio <titre>` | Télécharge une musique en MP3 |
| `/telecharge video <titre>` | Télécharge une vidéo en MP4 |
| `/recherche <question>` | Recherche web (DuckDuckGo, fallback Wikipedia) |
| `/convertis` (en légende d'une vidéo) | Convertit une vidéo envoyée en audio |
| `/groupe kick` (+ mention) | Expulse un membre (bot doit être admin du groupe) |
| `/groupe promote` (+ mention) | Promeut un membre admin |
| `/groupe demote` (+ mention) | Rétrograde un admin |
| `/groupe nom <texte>` | Change le nom du groupe |
| `/groupe desc <texte>` | Change la description du groupe |
| `/groupe lock` / `/groupe unlock` | Verrouille/déverrouille le groupe |

Sans commande, Miyabi répond avec une phrase tirée au hasard selon son humeur du moment.

## 🛠️ Commandes admin (owner uniquement)

| Commande | Description |
|---|---|
| `/reset` | Réinitialise l'état conversationnel |
| `/humeur <nom>` | Force une humeur (happy, annoyed, sarcastic, cold, tsundere, angry, bored) |
| `/groupid` | Affiche l'ID du groupe courant |

## 🔧 Architecture

```
miyabi-server/
├── server.js                    # Point d'entrée
├── Dockerfile                   # ffmpeg + yt-dlp installés au build
└── src/
    ├── core/
    │   ├── whatsapp.js           # Connexion Baileys, pairing code
    │   ├── personality.js        # Gestion de l'humeur, isOwner/isMother
    │   ├── commandRouter.js      # Parsing des commandes (remplace l'IA)
    │   └── responseBank.js       # Banques de réponses variées par humeur
    ├── handlers/
    │   ├── messageHandler.js
    │   └── stickerHandler.js
    └── services/
        ├── downloadService.js    # yt-dlp + ffmpeg
        ├── searchService.js      # DuckDuckGo + Wikipedia
        └── groupService.js       # Actions de modération de groupe
```

## 🔄 Déploiement sur Render

1. Push sur GitHub
2. Sur Render : **New → Web Service**, connecte le repo
3. Render détecte automatiquement le **Dockerfile** (runtime: Docker)
4. Ajoute les variables d'environnement dans le dashboard (`BOT_NUMBER`, `OWNER_NUMBER`, `MOTHER_NUMBER`, `PREFIX`)
5. Deploy — le code d'appairage apparaît dans les logs du service

⚠️ Le disque de Render est éphémère par défaut : `auth_info/` (la session WhatsApp) sera perdu à chaque redéploiement, sauf disque persistant payant.
