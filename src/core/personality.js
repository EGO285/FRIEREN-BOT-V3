const emotions = {
    happy:     { name: 'heureuse',    sticker: 'happy.webp',     description: 'Sourire en coin satisfait' },
    annoyed:   { name: 'agacée',      sticker: 'annoyed.webp',   description: 'Lève les yeux au ciel' },
    sarcastic: { name: 'sarcastique', sticker: 'sarcastic.webp', description: 'Sourire moqueur' },
    cold:      { name: 'froide',      sticker: 'cold.webp',      description: 'Regard perçant et distant' },
    tsundere:  { name: 'tsundere',    sticker: 'tsundere.webp',  description: 'Rouge mais fait sa fière' },
    angry:     { name: 'en colère',   sticker: 'angry.webp',     description: 'Expression irritée' },
    bored:     { name: 'ennuyée',     sticker: 'bored.webp',     description: 'Baille avec indifférence' }
};

class Personality {
    constructor() {
        this.currentEmotion = 'cold';
        this.motherNumber = process.env.MOTHER_NUMBER;
        this.ownerNumber = process.env.OWNER_NUMBER;
        this.emotionsList = emotions;
        this.emotionCycle();
    }

    emotionCycle() {
        setInterval(() => {
            const keys = Object.keys(this.emotionsList);
            this.currentEmotion = keys[Math.floor(Math.random() * keys.length)];
        }, Math.random() * 1800000 + 1800000);
    }

    getCurrentEmotion() {
        return this.emotionsList[this.currentEmotion];
    }

    setEmotion(emotion) {
        if (this.emotionsList[emotion]) {
            this.currentEmotion = emotion;
            return true;
        }
        return false;
    }

    isMother(number) {
        const clean = number.replace('@s.whatsapp.net', '').replace(/\D/g, '');
        return clean === String(this.motherNumber).replace(/\D/g, '');
    }

    isOwner(number) {
        const clean = number.replace('@s.whatsapp.net', '').replace(/\D/g, '');
        return clean === String(this.ownerNumber).replace(/\D/g, '');
    }
}

module.exports = new Personality();
