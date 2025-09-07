// Handle text input questions
function askQuestion() {
    const questionInput = document.getElementById("question");
    const question = questionInput.value.trim();
    if (!question) return;

    displayUserMessage(question);
    displayBotAnswer(question);

    questionInput.value = "";
}

// Show user message
function displayUserMessage(text) {
    const chatBox = document.getElementById("chat-box");
    const userMessage = document.createElement("div");
    userMessage.className = "chat-message user";
    userMessage.innerText = text;
    chatBox.appendChild(userMessage);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Show bot answer with steps
function displayBotAnswer(question) {
    const chatBox = document.getElementById("chat-box");
    const botMessage = document.createElement("div");
    botMessage.className = "chat-message bot";

    try {
        let steps = generateSteps(question);
        botMessage.innerHTML = steps.join('<br>') + "<br>🌟 Try asking another question!";
    } catch (error) {
        botMessage.innerText = "⚠️ I couldn't solve this question. Try another one!";
    }

    chatBox.appendChild(botMessage);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Handle Enter key
function checkEnter(event) {
    if (event.key === "Enter") askQuestion();
}

// Preprocess trig in degrees
function preprocessExpr(expr) {
    expr = expr.replace(/\s+/g,'');
    expr = expr.replace(/sin(\d+(\.\d+)?)/gi, (_, angle) => `sin(${angle} deg)`);
    expr = expr.replace(/cos(\d+(\.\d+)?)/gi, (_, angle) => `cos(${angle} deg)`);
    expr = expr.replace(/tan(\d+(\.\d+)?)/gi, (_, angle) => `tan(${angle} deg)`);
    return expr;
}

// Generate step-by-step solutions
function generateSteps(expr) {
    expr = preprocessExpr(expr);
    let steps = [];

    try {
        // Solve linear equations if contains '='
        if (expr.includes("=")) {
            steps.push(...solveLinearEquation(expr));
        } else if (!/[a-z]/i.test(expr) || /deg/.test(expr)) {
            // Arithmetic or trig
            steps.push(...arithmeticAndTrigSteps(expr));
        } else {
            // For algebra expressions
            let simplified = math.simplify(expr);
            let evaluated;
            try { evaluated = math.evaluate(expr); } catch { evaluated = "Cannot evaluate"; }
            steps.push(`<b>Simplified:</b> ${simplified}<br><b>Answer:</b> ${evaluated}`);
        }
    } catch (e) {
        steps.push("⚠️ Sorry, I couldn’t solve that!");
    }

    return steps;
}

// Solve simple linear equations like 2x + 4 = 10
function solveLinearEquation(eq) {
    let steps = [];
    try {
        const sides = eq.split("=");
        if (sides.length !== 2) return ["⚠️ Invalid equation format"];

        const lhs = math.simplify(sides[0]);
        const rhs = math.evaluate(sides[1]);

        // Solve for x
        const x = math.evaluate(`solve(${lhs} - (${rhs}), x)`);

        steps.push(`${lhs} = ${rhs}`);
        steps.push(`Solve for x: x = ${x}`);
        steps.push(`✅ Final Answer: x = ${x}`);
    } catch (e) {
        steps.push("⚠️ Could not solve linear equation.");
    }
    return steps;
}

// Handle arithmetic + trig steps (full decimals)
function arithmeticAndTrigSteps(expr) {
    let steps = [];
    let tempExpr = expr;

    // Evaluate trig functions first
    tempExpr = tempExpr.replace(/(sin|cos|tan)\(([\d.]+) deg\)/gi, (_, fn, angle) => {
        let rad = math.unit(Number(angle), 'deg').toNumber('rad');
        let value;
        if (fn === 'sin') value = Math.sin(rad);
        if (fn === 'cos') value = Math.cos(rad);
        if (fn === 'tan') value = Math.tan(rad);
        steps.push(`${fn}(${angle}°) = ${value}`);
        return value;
    });

    // Arithmetic step-by-step
    let numbers = tempExpr.split(/([+\-*/])/).filter(e => e !== "");

    // * and /
    for (let i = 0; i < numbers.length; i++) {
        if (numbers[i] === '*' || numbers[i] === '/') {
            let op = numbers[i];
            let left = parseFloat(numbers[i-1]);
            let right = parseFloat(numbers[i+1]);
            let result = op === '*' ? left * right : left / right;
            steps.push(`${left} ${op} ${right} = ${result}`);
            numbers.splice(i-1,3,result.toString());
            i = -1;
        }
    }

    // + and -
    for (let i = 0; i < numbers.length; i++) {
        if (numbers[i] === '+' || numbers[i] === '-') {
            let op = numbers[i];
            let left = parseFloat(numbers[i-1]);
            let right = parseFloat(numbers[i+1]);
            let result = op === '+' ? left + right : left - right;
            steps.push(`${left} ${op} ${right} = ${result}`);
            numbers.splice(i-1,3,result.toString());
            i = -1;
        }
    }

    steps.push(`✅ Final Answer: ${numbers[0]}`);
    return steps;
}

// OCR image input
function readImage(event) {
    const file = event.target.files[0];
    if (!file) return;

    const chatBox = document.getElementById("chat-box");
    const botMessage = document.createElement("div");
    botMessage.className = "chat-message bot";
    botMessage.innerText = "📷 Recognizing text from image...";
    chatBox.appendChild(botMessage);
    chatBox.scrollTop = chatBox.scrollHeight;

    Tesseract.recognize(
        file,
        'eng',
        { logger: m => console.log(m) }
    ).then(({ data: { text } }) => {
        botMessage.innerHTML = `📄 Detected Question: "${text.trim()}"<br>`;
        displayUserMessage(text.trim());
        displayBotAnswer(text.trim());
    });
}
