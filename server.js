require('dotenv').config();
const express = require('express');
const http = require('http');

const { setupWhatsApp } = require('./src/core/whatsapp');
const logger = require('./src/utils/logger');

const app = express();
const server = http.createServer(app);

app.use(express.json());

// Petite route de statut, utile pour vérifier que le serveur tourne
// (et pour satisfaire la détection de port d'hébergeurs comme Render)
app.get('/', (req, res) => {
    res.send('🎀 Miyabi est en ligne.');
});

const PORT = process.env.PORT || 3000;

async function start() {
    server.listen(PORT, () => {
        logger.info(`\n🎀 Miyabi Server démarré`);
        logger.info(`🌐 Port: ${PORT}\n`);
    });

    // Connexion WhatsApp avec le numéro fixe défini dans .env (BOT_NUMBER)
    try {
        await setupWhatsApp();
    } catch (err) {
        logger.error('Erreur de connexion WhatsApp:', err.message);
        // On ne tue pas le process ici : le serveur HTTP reste actif,
        // ce qui permet à Render de garder le service vivant. Si l'erreur
        // est due à une config manquante (BOT_NUMBER), il faudra corriger
        // la variable d'environnement et redéployer manuellement.
    }
}

start();
