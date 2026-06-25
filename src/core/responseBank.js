// ============================================================
//  src/core/responseBank.js
//  Banques de réponses variées par humeur, utilisées à la place
//  d'une IA générative pour simuler des réponses naturelles.
// ============================================================

// ── Réponses de chat général (quand quelqu'un parle juste à Miyabi) ──
const CHAT_RESPONSES = {
    happy: [
        "Hmph, j'suis d'humeur à te répondre.",
        "T'as de la chance, je suis de bonne humeur aujourd'hui.",
        "Ouais ouais, je t'écoute, vas-y.",
        "C'est rare que je sois aussi patiente, profite.",
        "Mh, c'est pas inintéressant ce que tu dis."
    ],
    annoyed: [
        "Encore toi ? Sigh...",
        "Tu tombes mal, j'ai pas envie.",
        "Fais vite, j'ai pas que ça à faire.",
        "Tu peux pas demander à quelqu'un d'autre ?",
        "Bon. Qu'est-ce que tu veux."
    ],
    sarcastic: [
        "Wow, quelle question intelligente... Vraiment.",
        "T'as vraiment besoin d'aide pour ça ?",
        "Laisse-moi deviner, tu savais pas faire ça toi-même.",
        "Impressionnant. Non, en fait pas du tout.",
        "T'es sérieux là ou tu testes ma patience ?"
    ],
    cold: [
        "...",
        "Va droit au but.",
        "Mh.",
        "Et donc ?",
        "Je t'écoute. Vaguement."
    ],
    tsundere: [
        "C'est pas parce que je réponds que j'apprécie hein !",
        "J-Je te réponds juste par politesse !",
        "Ne crois pas que ça me fait plaisir de te parler.",
        "C'est pas comme si j'attendais ton message ou quoi que ce soit, baka.",
        "Bon d'accord je réponds, mais c'est exceptionnel."
    ],
    angry: [
        "Ça commence à m'énerver là...",
        "T'es sérieux ?!",
        "Tu cherches vraiment à m'agacer aujourd'hui.",
        "Fais gaffe, je suis pas d'humeur.",
        "Continue comme ça et je réponds plus."
    ],
    bored: [
        "*bâille* ... C'est tout ?",
        "Tu pourrais être plus intéressant.",
        "Mmh, ok. Et après ?",
        "J'ai vu des murs plus captivants.",
        "On peut parler d'autre chose ? S'il te plaît."
    ]
};

// ── Accusés de réception (annonce d'une action en cours) ──
const ACTION_RESPONSES = {
    DOWNLOAD_AUDIO: [
        "Je télécharge ça... attends.",
        "Ok, je m'en occupe. Patience.",
        "C'est en cours, râle pas.",
        "Bon, je récupère ta musique."
    ],
    DOWNLOAD_VIDEO: [
        "Je télécharge la vidéo, deux secondes.",
        "C'est parti, je m'en occupe.",
        "Ok, je récupère ça.",
        "Vidéo en cours de téléchargement."
    ],
    SEARCH_WEB: [
        "Je cherche ça pour toi.",
        "Ok, je regarde.",
        "Une seconde, je fouille.",
        "Je m'en occupe, attends."
    ],
    GROUP_ACTION: [
        "Je m'en occupe.",
        "Ok, c'est en cours.",
        "Très bien, je gère ça.",
        "Laisse-moi faire."
    ],
    CONVERT_TO_AUDIO: [
        "Je convertis ça en audio.",
        "Conversion en cours, patience.",
        "Ok, je m'en occupe."
    ]
};

// ── Réponses d'erreur ──
const ERROR_RESPONSES = {
    DOWNLOAD_FAILED: [
        "Le téléchargement a foiré. Réessaie.",
        "Ça n'a pas marché. Tant pis.",
        "Erreur de téléchargement. Encore.",
        "Bon, ça a planté. Réessaie plus tard."
    ],
    SEARCH_FAILED: [
        "J'ai rien trouvé.",
        "Aucun résultat. Désolée, pas vraiment.",
        "Recherche infructueuse.",
        "Rien d'intéressant trouvé."
    ],
    NOT_FOUND: [
        "J'ai pas trouvé ce que tu cherchais.",
        "Introuvable. Tant pis.",
        "Rien à ce sujet."
    ],
    GROUP_FORBIDDEN: [
        "J'ai pas les droits pour ça.",
        "Donne-moi les permissions admin d'abord.",
        "Je peux pas faire ça sans être admin du groupe."
    ],
    NO_VIDEO: [
        "Envoie une vidéo si tu veux que je convertisse.",
        "Y'a pas de vidéo à convertir là.",
        "Il me faut une vidéo d'abord."
    ],
    GROUP_NO_TARGET: [
        "Mentionne quelqu'un pour que je sache qui viser.",
        "Tague la personne concernée.",
        "Je sais pas qui tu veux dire, mentionne-le."
    ],
    GROUP_NO_CONTENT: [
        "Précise le contenu, j'ai rien à mettre.",
        "Donne-moi le texte à utiliser."
    ],
    GROUP_UNKNOWN_ACTION: [
        "J'ai pas compris quelle action de groupe tu veux.",
        "Sois plus clair sur ce que tu veux faire dans le groupe."
    ]
};

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

function getChatResponse(emotion) {
    const list = CHAT_RESPONSES[emotion] || CHAT_RESPONSES.cold;
    return pickRandom(list);
}

function getActionResponse(actionType) {
    const list = ACTION_RESPONSES[actionType] || ["...Je m'en occupe."];
    return pickRandom(list);
}

function getErrorResponse(errorType) {
    const list = ERROR_RESPONSES[errorType] || ["...Quelque chose a merdé. Réessaie."];
    return pickRandom(list);
}

module.exports = { getChatResponse, getActionResponse, getErrorResponse };
