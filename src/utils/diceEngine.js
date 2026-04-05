const { evaluate } = require("mathjs");

module.exports = function rollDice(input) {
    if (input.includes(".") || input.includes(",")) throw new Error("Entiers uniquement !");
    
    // 1. Détection de la comparaison (ex: >=12)
    const compRegex = /(>=|<=|==|>|<)(-?\d+)$/;
    const compMatch = input.match(compRegex);
    let threshold = null;
    let operator = null;
    let formula = input;

    if (compMatch) {
        operator = compMatch[1];
        threshold = parseInt(compMatch[2]);
        // On retire la partie comparaison pour ne pas faire bugger le moteur de calcul
        formula = input.replace(compRegex, "").trim();
    }

    let isAdv = formula.includes("adv");
    let isDis = formula.includes("dis");
    formula = formula.replace("adv", "").replace("dis", "").trim();

    const diceRegex = /(\d*)d(\d+)(!)?/g;
    let visual = formula;
    let math = formula;
    const matches = [...formula.matchAll(diceRegex)];

    for (let i = matches.length - 1; i >= 0; i--) {
        const [full, countStr, sidesStr, explodes] = matches[i];
        const count = countStr === "" ? 1 : parseInt(countStr);
        const sides = parseInt(sidesStr);

        if (sides < 2 || count > 50) continue;

        let rolls = [];
        let sum = 0;

        if (isAdv || isDis) {
            let r1 = Math.floor(Math.random() * sides) + 1;
            let r2 = Math.floor(Math.random() * sides) + 1;
            rolls = [r1, r2];
            sum = isAdv ? Math.max(r1, r2) : Math.min(r1, r2);
        } else {
            for (let j = 0; j < count; j++) {
                let r = Math.floor(Math.random() * sides) + 1;
                if (explodes && r === sides) {
                    let tempR = r;
                    while (tempR === sides) {
                        rolls.push(`${tempR}💥`);
                        sum += tempR;
                        tempR = Math.floor(Math.random() * sides) + 1;
                        if (rolls.length > 100) break;
                    }
                    rolls.push(tempR); sum += tempR;
                } else {
                    rolls.push(r); sum += r;
                }
            }
        }
        visual = visual.replace(full, `([${rolls.join(']+[') }])`);
        math = math.replace(full, `(${sum})`);
    }

    const finalResult = evaluate(math);
    
    // On prépare un objet de résultat détaillé
    let check = null;
    if (operator) {
        const isSuccess = evaluate(`${finalResult} ${operator} ${threshold}`);
        check = {
            isSuccess,
            label: isSuccess ? "RÉUSSITE" : "ÉCHEC",
            color: isSuccess ? 0x2ecc71 : 0xe74c3c, // Vert ou Rouge (Hex)
            condition: `${operator}${threshold}`
        };
    }

    return { 
        value: finalResult,
        check: check,
        detail: visual, 
        formula: formula,
        type: isAdv ? " (Adv)" : (isDis ? " (Dis)" : "") 
    };
};