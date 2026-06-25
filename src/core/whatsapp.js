const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const fs = require('fs');
const logger = require('../utils/logger');
const messageHandler = require('../handlers/messageHandler');
const personality = require('./personality');
const { inspectMessage } = require('../utils/messageSanitizer');

async function setupWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');

    // La version du protocole codée en dur dans Baileys devient vite obsolète
    // (WhatsApp la rejette alors avec une erreur 405). On récupère la dernière
    // version connue dynamiquement à chaque démarrage pour éviter ce problème.
    let version;
    try {
        const latest = await fetchLatestBaileysVersion();
        version = latest.version;
        logger.info(`📦 Version WhatsApp Web utilisée: ${version.join('.')} (isLatest: ${latest.isLatest})`);
    } catch (err) {
        logger.warn('Impossible de récupérer la dernière version Baileys, utilisation de la version par défaut:', err.message);
    }

    const sock = makeWASocket({
        printQRInTerminal: false,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: Browsers.ubuntu('Chrome'),
        generateHighQualityLinkPreview: true,
        qrTimeout: 60_000, // 60 secondes pour le pairing code
        ...(version ? { version } : {})
    });

    // ── Connexion ──
    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            logger.info('📱 QR Code disponible - utilise le code d\'appairage ci-dessous');
        }

        if (connection === 'open') {
            logger.info('✅ Miyabi connectée à WhatsApp!');
            logger.info(`🎭 Humeur actuelle: ${personality.getCurrentEmotion().name}`);

            // Message de démarrage à l'owner
            setTimeout(async () => {
                try {
                    await sock.sendMessage(`${process.env.OWNER_NUMBER}@s.whatsapp.net`, {
                        text: `...Je suis en ligne. T'as besoin de rien d'autre j'espère.`
                    });
                } catch (e) {
                    logger.warn('Message owner échoué:', e.message);
                }
            }, 3000);
        }

        if (connection === 'close') {
            const statusCode = (lastDisconnect?.error instanceof Boom)
                ? lastDisconnect.error.output?.statusCode
                : null;

            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            logger.info(`❌ Connexion fermée (code: ${statusCode})`);

            if (shouldReconnect) {
                logger.info('🔄 Reconnexion dans 5s...');
                setTimeout(() => setupWhatsApp(), 5000);
            } else {
                logger.info('🔐 Session expirée - suppression des credentials');
                fs.rmSync('./auth_info', { recursive: true, force: true });
                logger.info('Relance le bot pour te reconnecter.');
                process.exit(0);
            }
        }
    });

    // ── Messages entrants ──
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (msg.key.fromMe) continue; // Ignorer nos propres messages

            // ── SANITISATION ──────────────────────────────────────
            const check = inspectMessage(msg);
            if (check.suspicious) {
                const from = msg.key.remoteJid;
                logger.warn(`⚠️  [SANITIZER] Message suspect bloqué — De: ${from} — Raison: ${check.reason}`);
                try {
                    await sock.chatModify(
                        {
                            delete: true,
                            lastMessages: [{
                                key: msg.key,
                                messageTimestamp: msg.messageTimestamp,
                            }],
                        },
                        from
                    );
                    logger.info(`🗑️  [SANITIZER] Message supprimé automatiquement.`);
                } catch (e) {
                    logger.error(`[SANITIZER] Echec suppression : ${e.message}`);
                }
                continue; // Ne pas traiter ce message
            }
            // ── FIN SANITISATION ──────────────────────────────────

            const isGroup = msg.key.remoteJid?.endsWith('@g.us');
            await messageHandler.handleMessage(sock, msg, isGroup);
        }
    });

    // ── Nouveaux membres dans un groupe ──
    sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
        if (action === 'add') {
            try {
                for (const participant of participants) {
                    const number = participant.split('@')[0];
                    await sock.sendMessage(id, {
                        text: `@${number} a rejoint le groupe. ...Bienvenue, j'imagine.`,
                        mentions: [participant]
                    });
                }
            } catch (e) {
                logger.warn('Erreur message bienvenue:', e.message);
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);

    // ── Appairage si pas encore connecté ──
    if (!sock.authState.creds.registered) {
        const phone = process.env.BOT_NUMBER;

        if (!phone) {
            logger.error('❌ BOT_NUMBER manquant dans le fichier .env (format: indicatif + numéro, sans le +, ex: 237692798136)');
            throw new Error('BOT_NUMBER non défini');
        }

        try {
            const code = await sock.requestPairingCode(phone.trim());
            logger.info(`\n🔐 ══════════════════════════`);
            logger.info(`   Code d'appairage: ${code}`);
            logger.info(`🔐 ══════════════════════════`);
            logger.info('⚠️  WhatsApp > Appareils liés > Connecter un appareil > Entrer le code MAINTENANT');
            logger.info('⏳ Le code expire vite. S\'il expire, un nouveau sera généré automatiquement via la reconnexion.');
        } catch (error) {
            logger.error('Erreur lors de la génération du code d\'appairage:', error.message);
            throw error;
        }
    }

    return sock;
}

module.exports = { setupWhatsApp };
