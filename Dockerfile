# Image de base Node.js (Debian "slim" — bon compromis taille/compatibilité)
FROM node:20-slim

# Installation de ffmpeg et python3/pip (nécessaire pour yt-dlp) au niveau OS
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ffmpeg \
        python3 \
        python3-pip \
        ca-certificates \
        curl && \
    rm -rf /var/lib/apt/lists/*

# Installation de yt-dlp directement depuis le binaire officiel (toujours à jour)
RUN curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp && \
    chmod a+rx /usr/local/bin/yt-dlp

WORKDIR /app

# Copie des fichiers de dépendances d'abord (meilleur cache Docker)
COPY package.json ./
RUN npm install --omit=dev

# Copie du reste du code
COPY . .

# Dossiers nécessaires au runtime (créés ici pour éviter des erreurs si absents)
RUN mkdir -p temp auth_info

EXPOSE 3000

CMD ["node", "server.js"]
