const logger = require('../utils/logger');

// Table de correspondance entre le mot-clé tapé après "/groupe" et l'action réelle
const ACTION_KEYWORDS = {
    kick: 'KICK', expulse: 'KICK', vire: 'KICK', retire: 'KICK',
    add: 'ADD', ajoute: 'ADD', invite: 'ADD',
    promote: 'PROMOTE', admin: 'PROMOTE', promu: 'PROMOTE',
    demote: 'DEMOTE', retroprade: 'DEMOTE', retrograde: 'DEMOTE',
    desc: 'CHANGE_DESC', description: 'CHANGE_DESC',
    nom: 'CHANGE_NAME', renomme: 'CHANGE_NAME', rename: 'CHANGE_NAME',
    bienvenue: 'WELCOME_MSG', welcome: 'WELCOME_MSG',
    lock: 'LOCK_GROUP', ferme: 'LOCK_GROUP', verrouille: 'LOCK_GROUP',
    unlock: 'UNLOCK_GROUP', ouvre: 'UNLOCK_GROUP', deverrouille: 'UNLOCK_GROUP',
};

class GroupService {
    // ──────────────────────────────────────────────
    // Détermine l'action de groupe à partir du sous-mot-clé
    // tapé après le préfixe (ex: "/groupe kick" → action déjà
    // fournie par commandRouter dans params.action)
    // ──────────────────────────────────────────────
    parseGroupAction(params) {
        const keyword = (params.action || '').toLowerCase();
        const action = ACTION_KEYWORDS[keyword];

        if (!action) {
            return { action: 'UNKNOWN' };
        }

        return { action, content: params.content };
    }

    // ──────────────────────────────────────────────
    // Exécute l'action de groupe
    // sock: instance Baileys
    // groupId: JID du groupe
    // ──────────────────────────────────────────────
    async executeAction(sock, groupId, actionData, mentionedJids = []) {
        try {
            const { action, target, content } = actionData;

            switch (action) {
                case 'KICK':
                    if (mentionedJids.length > 0) {
                        await sock.groupParticipantsUpdate(groupId, mentionedJids, 'remove');
                        return { success: true, message: 'Participants expulsés.' };
                    }
                    return { success: false, error: 'GROUP_NO_TARGET' };

                case 'ADD':
                    if (mentionedJids.length > 0) {
                        await sock.groupParticipantsUpdate(groupId, mentionedJids, 'add');
                        return { success: true, message: 'Participants ajoutés.' };
                    }
                    return { success: false, error: 'GROUP_NO_TARGET' };

                case 'PROMOTE':
                    if (mentionedJids.length > 0) {
                        await sock.groupParticipantsUpdate(groupId, mentionedJids, 'promote');
                        return { success: true, message: 'Participants promus admin.' };
                    }
                    return { success: false, error: 'GROUP_NO_TARGET' };

                case 'DEMOTE':
                    if (mentionedJids.length > 0) {
                        await sock.groupParticipantsUpdate(groupId, mentionedJids, 'demote');
                        return { success: true, message: 'Admin retiré.' };
                    }
                    return { success: false, error: 'GROUP_NO_TARGET' };

                case 'CHANGE_DESC':
                    if (content) {
                        await sock.groupUpdateDescription(groupId, content);
                        return { success: true, message: 'Description mise à jour.' };
                    }
                    return { success: false, error: 'GROUP_NO_CONTENT' };

                case 'CHANGE_NAME':
                    if (content) {
                        await sock.groupUpdateSubject(groupId, content);
                        return { success: true, message: 'Nom du groupe mis à jour.' };
                    }
                    return { success: false, error: 'GROUP_NO_CONTENT' };

                case 'LOCK_GROUP':
                    await sock.groupSettingUpdate(groupId, 'announcement');
                    return { success: true, message: 'Groupe verrouillé.' };

                case 'UNLOCK_GROUP':
                    await sock.groupSettingUpdate(groupId, 'not_announcement');
                    return { success: true, message: 'Groupe ouvert.' };

                case 'WELCOME_MSG':
                    return { success: true, action: 'WELCOME_MSG' };

                default:
                    return { success: false, error: 'GROUP_UNKNOWN_ACTION' };
            }

        } catch (error) {
            logger.error('Erreur action groupe:', error.message);
            // Si erreur de permissions Baileys
            if (error.message?.includes('not-authorized') || error.message?.includes('forbidden')) {
                return { success: false, error: 'GROUP_FORBIDDEN' };
            }
            return { success: false, error: 'DOWNLOAD_FAILED' };
        }
    }

    // ──────────────────────────────────────────────
    // Vérifie si le bot est admin dans un groupe
    // ──────────────────────────────────────────────
    async isBotAdmin(sock, groupId) {
        try {
            const metadata = await sock.groupMetadata(groupId);
            const botJid = sock.user?.id;
            if (!botJid) return false;
            const botNumber = botJid.split(':')[0] + '@s.whatsapp.net';
            const participant = metadata.participants.find(p => p.id === botNumber);
            return participant?.admin === 'admin' || participant?.admin === 'superadmin';
        } catch {
            return false;
        }
    }
}

module.exports = new GroupService();
