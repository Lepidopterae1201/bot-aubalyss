const fs = require("fs");
const DATA_FILE = "./data.json";

module.exports = {
    load() {
        // Si le fichier n'existe pas, on fournit la structure de base complète
        if (!fs.existsSync(DATA_FILE)) {
            return { guilds: {}, macros: {} };
        }
        try {
            return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
        } catch (e) {
            // Sécurité si le fichier JSON est corrompu ou mal écrit
            return { guilds: {}, macros: {} };
        }
    },
    save(data) {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    }
};