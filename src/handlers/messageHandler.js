const personality = require('../core/personality');
const { detectIntent, PREFIX } = require('../core/commandRouter');
const { getChatResponse, getActionResponse, getErrorResponse } = require('../core/responseBank');
const stickerHandler = require('./stickerHandler');
const downloadService = require('../services/downloadService');
const searchService = require('../services/searchService');
const groupService = require('../services/groupService');
const logger = require('../utils/logger');

// Commandes réservées à l'admin (texte fixe, pas besoin d'IA)
const ADMIN_COMMANDS = ['reset', 'humeur', 'groupid'];

class MessageHandler {

    async handleMessage(sock, message, isGroup = false) {
        try {
            const sender = message.key.remoteJid;
            const senderNumber = message.key.participant || sender;
            const messageText = this._extractText(message);
            const mentionedJids = message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

            if (!messageText) {
                await this._handleMediaMessage(sock, message, senderNumber, isGroup, sender);
                return;
            }

            const isMother = personality.isMother(senderNumber);
            const isOwner = personality.isOwner(senderNumber);

            if (isGroup) {
                const botMentioned = this._isBotMentioned(message);
                const nameMentioned = messageText.toLowerCase().includes('miyabi');
                if (!botMentioned && !nameMentioned && !isMother) return;
            }

            logger.info(`📨 Message de ${senderNumber}: "${messageText.slice(0, 60)}"`);

            // Commandes admin spéciales (reset, humeur, groupid) — réservées à l'owner
            if (isOwner && messageText.startsWith(PREFIX)) {
                const firstWord = messageText.slice(PREFIX.length).trim().split(/\s+/)[0]?.toLowerCase();
                if (ADMIN_COMMANDS.includes(firstWord)) {
                    await this._handleAdminCommand(sock, sender, messageText, senderNumber);
                    return;
                }
            }

            // Détecter l'intention (commande ou chat normal)
            const intentData = detectIntent(messageText);
            logger.info(`🧠 Intention: ${intentData.intent}`);

            const emotion = personality.getCurrentEmotion();

            // Intents avec accusé de réception
            const isLongAction = ['DOWNLOAD_AUDIO', 'DOWNLOAD_VIDEO', 'SEARCH_WEB', 'CONVERT_TO_AUDIO'].includes(intentData.intent);
            if (isLongAction) {
                const ackMsg = getActionResponse(intentData.intent);
                await this._sendText(sock, sender, ackMsg);
            }

            switch (intentData.intent) {
                case 'DOWNLOAD_AUDIO':
                    await this._handleDownloadAudio(sock, sender, intentData.params);
                    break;
                case 'DOWNLOAD_VIDEO':
                    await this._handleDownloadVideo(sock, sender, intentData.params);
                    break;
                case 'SEARCH_WEB':
                    await this._handleSearch(sock, sender, intentData.params);
                    break;
                case 'GROUP_ACTION':
                    if (isGroup) {
                        await this._handleGroupAction(sock, sender, intentData.params, mentionedJids);
                    } else {
                        await this._sendText(sock, sender, '...Je gère les groupes seulement dans un groupe. Logique.');
                    }
                    break;
                case 'CONVERT_TO_AUDIO':
                    await this._sendText(sock, sender, getErrorResponse('NO_VIDEO'));
                    break;
                case 'CHAT':
                default:
                    await this._handleChat(sock, sender, emotion, isMother);
                    break;
            }

        } catch (error) {
            logger.error('Erreur handleMessage:', error);
        }
    }

    async _handleChat(sock, sender, emotion, isMother) {
        let response = getChatResponse(emotion.name);
        if (isMother) response = `(｡•́︿•̀｡) ... ${response}`;
        await this._sendText(sock, sender, response);

        const stickersEnabled = process.env.SEND_STICKERS !== 'false';
        if (stickersEnabled) {
            const stickerBuffer = await stickerHandler.getStickerBuffer(emotion.sticker);
            if (stickerBuffer) {
                await sock.sendMessage(sender, { sticker: stickerBuffer });
            }
        }
    }

    async _handleDownloadAudio(sock, sender, params) {
        const query = params.query;
        if (!query) {
            await this._sendText(sock, sender, `Quel morceau tu veux ? Exemple : ${PREFIX}telecharge audio nom de la musique`);
            return;
        }
        const result = await downloadService.downloadAudio(query);
        if (result.success) {
            try {
                await sock.sendMessage(sender, {
                    audio: { url: result.path },
                    mimetype: 'audio/mpeg',
                    fileName: result.fileName,
                    ptt: false
                });
            } catch (err) {
                await this._sendText(sock, sender, getErrorResponse('DOWNLOAD_FAILED'));
            } finally {
                downloadService.cleanup(result.path);
            }
        } else {
            await this._sendText(sock, sender, getErrorResponse(result.error || 'DOWNLOAD_FAILED'));
        }
    }

    async _handleDownloadVideo(sock, sender, params) {
        const query = params.query;
        if (!query) {
            await this._sendText(sock, sender, `Quelle vidéo tu veux ? Exemple : ${PREFIX}telecharge video nom de la vidéo`);
            return;
        }
        const result = await downloadService.downloadVideo(query);
        if (result.success) {
            try {
                await sock.sendMessage(sender, {
                    video: { url: result.path },
                    mimetype: 'video/mp4',
                    fileName: result.fileName
                });
            } catch (err) {
                await this._sendText(sock, sender, getErrorResponse('DOWNLOAD_FAILED'));
            } finally {
                downloadService.cleanup(result.path);
            }
        } else {
            await this._sendText(sock, sender, getErrorResponse(result.error || 'DOWNLOAD_FAILED'));
        }
    }

    async _handleSearch(sock, sender, params) {
        const query = params.query;
        if (!query) {
            await this._sendText(sock, sender, `Tu cherches quoi ? Exemple : ${PREFIX}recherche capitale du Japon`);
            return;
        }
        const rawResults = await searchService.search(query);
        if (rawResults) {
            await this._sendText(sock, sender, `Résultats pour "${query}":\n\n${rawResults.slice(0, 1000)}`);
        } else {
            await this._sendText(sock, sender, getErrorResponse('SEARCH_FAILED'));
        }
    }

    async _handleGroupAction(sock, groupId, params, mentionedJids) {
        const botIsAdmin = await groupService.isBotAdmin(sock, groupId);
        if (!botIsAdmin) {
            await this._sendText(sock, groupId, 'Je suis pas admin ici. Donne-moi les droits d\'abord.');
            return;
        }
        const actionData = groupService.parseGroupAction(params);
        const result = await groupService.executeAction(sock, groupId, actionData, mentionedJids);
        if (result.success) {
            await this._sendText(sock, groupId, 'Fait. De rien.');
        } else {
            await this._sendText(sock, groupId, getErrorResponse(result.error || 'GROUP_FORBIDDEN'));
        }
    }

    async _handleMediaMessage(sock, message, senderNumber, isGroup, sender) {
        const videoMsg = message.message?.videoMessage;
        if (!videoMsg) return;

        const caption = videoMsg.caption || '';
        const wantsConvert = caption.toLowerCase().includes('mp3') ||
                             caption.toLowerCase().includes('audio') ||
                             caption.toLowerCase().includes('convertis');
        if (!wantsConvert) return;

        await this._sendText(sock, sender, 'Je convertis ça... attends.');

        try {
            const { downloadMediaMessage } = require('@whiskeysockets/baileys');
            const buffer = await downloadMediaMessage(message, 'buffer', {});
            const tempVideoPath = require('path').join(__dirname, '../../temp', `vid_${Date.now()}.mp4`);
            require('fs').writeFileSync(tempVideoPath, buffer);

            const result = await downloadService.convertVideoToAudio(tempVideoPath);
            downloadService.cleanup(tempVideoPath);

            if (result.success) {
                await sock.sendMessage(sender, {
                    audio: { url: result.path },
                    mimetype: 'audio/mpeg',
                    ptt: false
                });
                downloadService.cleanup(result.path);
            } else {
                await this._sendText(sock, sender, getErrorResponse('DOWNLOAD_FAILED'));
            }
        } catch (err) {
            logger.error('Erreur conversion vidéo:', err.message);
            await this._sendText(sock, sender, getErrorResponse('DOWNLOAD_FAILED'));
        }
    }

    async _handleAdminCommand(sock, sender, text, senderNumber) {
        const cmd = text.slice(PREFIX.length).trim().toLowerCase();
        if (cmd === 'reset') {
            await this._sendText(sock, sender, 'Mémoire effacée.');
        } else if (cmd.startsWith('humeur ')) {
            const emotion = cmd.replace('humeur ', '').trim();
            const ok = personality.setEmotion(emotion);
            await this._sendText(sock, sender, ok ? `Humeur changée: ${emotion}` : 'Humeur inconnue.');
        } else if (cmd === 'groupid') {
            await this._sendText(sock, sender, `ID du groupe: ${sender}`);
        } else {
            await this._sendText(sock, sender, 'Commande inconnue.');
        }
    }

    _extractText(message) {
        return message.message?.conversation ||
               message.message?.extendedTextMessage?.text ||
               message.message?.imageMessage?.caption || '';
    }

    _isBotMentioned(message) {
        const mentioned = message.message?.extendedTextMessage?.contextInfo?.mentionedJid;
        return mentioned && mentioned.length > 0;
    }

    async _sendText(sock, jid, text) {
        try {
            await sock.sendMessage(jid, { text });
        } catch (err) {
            logger.error('Erreur envoi texte:', err.message);
        }
    }
}

module.exports = new MessageHandler();
