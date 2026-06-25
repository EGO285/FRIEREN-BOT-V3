// ============================================================
//  src/core/commandRouter.js
//  Route les messages vers une action, à partir du préfixe de
//  commande — remplace l'ancienne détection d'intention par IA.
// ============================================================

const PREFIX = process.env.PREFIX || '/';

// Découpe "/telecharge audio titre de la musique" en
// { command: 'telecharge', sub: 'audio', rest: 'titre de la musique' }
function parseCommand(text) {
    if (!text.startsWith(PREFIX)) return null;

    const withoutPrefix = text.slice(PREFIX.length).trim();
    const parts = withoutPrefix.split(/\s+/);
    const command = (parts[0] || '').toLowerCase();
    const rest = parts.slice(1);

    return { command, args: rest, raw: withoutPrefix };
}

// Détermine l'intention à partir du message (commande ou chat normal)
function detectIntent(text) {
    const parsed = parseCommand(text);

    if (!parsed) {
        return { intent: 'CHAT', params: {} };
    }

    const { command, args } = parsed;

    switch (command) {
        case 'telecharge':
        case 'download': {
            const type = (args[0] || '').toLowerCase();
            const query = args.slice(1).join(' ').trim();

            if (type === 'audio' || type === 'mp3' || type === 'musique') {
                return { intent: 'DOWNLOAD_AUDIO', params: { query } };
            }
            if (type === 'video' || type === 'mp4') {
                return { intent: 'DOWNLOAD_VIDEO', params: { query } };
            }
            // Pas de type précisé → on traite tout comme audio par défaut
            return { intent: 'DOWNLOAD_AUDIO', params: { query: args.join(' ').trim() } };
        }

        case 'recherche':
        case 'search': {
            return { intent: 'SEARCH_WEB', params: { query: args.join(' ').trim() } };
        }

        case 'convertis':
        case 'convert': {
            return { intent: 'CONVERT_TO_AUDIO', params: {} };
        }

        case 'groupe':
        case 'group': {
            // ex: /groupe kick, /groupe promote, /groupe nom Nouveau nom, /groupe desc Nouvelle description
            const action = (args[0] || '').toLowerCase();
            const content = args.slice(1).join(' ').trim();
            return { intent: 'GROUP_ACTION', params: { action, content } };
        }

        default:
            // Commande non reconnue → on traite comme du chat normal
            return { intent: 'CHAT', params: {} };
    }
}

module.exports = { detectIntent, parseCommand, PREFIX };
