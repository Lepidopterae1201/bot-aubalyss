const fs = require("fs");
const DATA_FILE = "./data.json";

module.exports = {
    load() {
        if (!fs.existsSync(DATA_FILE)) return { macros: {} };
        return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
    },
    save(data) {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    }
};