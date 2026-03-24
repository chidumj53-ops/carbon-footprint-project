let currentUser = localStorage.getItem("user");
let chart;

// REGISTER
async function register() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) {
        document.getElementById("msg").innerText = "Please fill all fields";
        return;
    }

    const res = await fetch("/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    document.getElementById("msg").innerText = data.message;
}

// LOGIN
async function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) {
        document.getElementById("msg").innerText = "Please fill all fields";
        return;
    }

    const res = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (data.success) {
        localStorage.setItem("user", username);
        currentUser = username;
        window.location.href = "index.html";
    } else {
        document.getElementById("msg").innerText = data.message;
    }
}

// CHECK LOGIN
function checkLogin() {
    if (!currentUser) {
        window.location.href = "login.html";
        return;
    }
    loadHistory();
}

// LOGOUT
function logout() {
    localStorage.removeItem("user");
    currentUser = null;
    window.location.href = "login.html";
}

// MAIN CALCULATE
async function calculate() {
    const travel = parseFloat(document.getElementById("travel").value) || 0;
    const electricity = parseFloat(document.getElementById("electricity").value) || 0;
    const food = parseFloat(document.getElementById("food").value) || 0;

    if (travel < 0 || electricity < 0 || food < 0) {
        document.getElementById("result").innerHTML = "Values cannot be negative";
        return;
    }

    const travelCO2 = travel * 52 * 0.21;
    const electricityCO2 = electricity * 12 * 0.82;
    const foodCO2 = food;
    const total = travelCO2 + electricityCO2 + foodCO2;

    document.getElementById("result").innerHTML = `
        <strong>Total CO₂ Emission:</strong> ${total.toFixed(2)} kg/year<br>
        🚗 Travel: ${travelCO2.toFixed(2)} kg/year<br>
        💡 Electricity: ${electricityCO2.toFixed(2)} kg/year<br>
        🍽️ Food: ${foodCO2.toFixed(2)} kg/year
    `;

    generateSmartAnalysis(travelCO2, electricityCO2, foodCO2, total);
    generateTips(travel, electricity, food, travelCO2, electricityCO2, foodCO2, total);

    await fetch("/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: currentUser, total })
    });

    loadHistory();
}

// AI SMART ANALYSIS
function generateSmartAnalysis(travelCO2, electricityCO2, foodCO2, total) {
    let level = "";
    let score = 100;
    let statusColor = "";
    let mainSource = "";

    if (travelCO2 >= electricityCO2 && travelCO2 >= foodCO2) {
        mainSource = "Travel";
    } else if (electricityCO2 >= travelCO2 && electricityCO2 >= foodCO2) {
        mainSource = "Electricity";
    } else {
        mainSource = "Food";
    }

    if (total < 1000) {
        level = "Low";
        score = 90;
        statusColor = "green";
    } else if (total < 3000) {
        level = "Moderate";
        score = 65;
        statusColor = "orange";
    } else {
        level = "High";
        score = 35;
        statusColor = "red";
    }

    // Fine tuning score
    if (travelCO2 > 1500) score -= 10;
    if (electricityCO2 > 1500) score -= 10;
    if (foodCO2 > 1000) score -= 10;

    if (score < 0) score = 0;

    let summary = "";
    if (level === "Low") {
        summary = "Excellent. Your lifestyle is comparatively eco-friendly.";
    } else if (level === "Moderate") {
        summary = "Your emission is moderate. Small habit changes can reduce it significantly.";
    } else {
        summary = "Your carbon emission is high. You should focus on reducing your biggest emission source first.";
    }

    document.getElementById("aiAnalysis").innerHTML = `
        <p><strong>Status:</strong> <span style="color:${statusColor}; font-weight:bold;">${level}</span></p>
        <p><strong>Eco Score:</strong> ${score}/100</p>
        <p><strong>Main CO₂ Source:</strong> ${mainSource}</p>
        <p><strong>AI Summary:</strong> ${summary}</p>
    `;
}

// SMART TIPS
function generateTips(travel, electricity, food, travelCO2, electricityCO2, foodCO2, total) {
    const tips = [];

    if (travel > 50 || travelCO2 > 1000) {
        tips.push("🚲 Reduce private vehicle usage and prefer cycling, walking, public transport, or carpooling.");
    }

    if (electricity > 200 || electricityCO2 > 1200) {
        tips.push("💡 Switch off unused appliances, use LED bulbs, and choose energy-efficient devices.");
    }

    if (food > 500 || foodCO2 > 500) {
        tips.push("🥗 Reduce meat consumption, avoid food waste, and prefer local seasonal food.");
    }

    if (total > 3000) {
        tips.push("🌍 Your overall emission is high. Start by reducing the largest contributing category first.");
    }

    if (travel <= 20 && electricity <= 100 && food <= 250) {
        tips.push("✅ Great job! Your carbon footprint is already low. Maintain these sustainable habits.");
    }

    tips.push("🔌 Unplug chargers and electronics when not in use.");
    tips.push("🌳 Plant trees and support renewable energy whenever possible.");

    const tipsList = document.getElementById("tips");
    tipsList.innerHTML = "";

    tips.forEach(tip => {
        const li = document.createElement("li");
        li.textContent = tip;
        tipsList.appendChild(li);
    });
}

// LOAD HISTORY
async function loadHistory() {
    const res = await fetch(`/history/${currentUser}`);
    const data = await res.json();

    const historyDiv = document.getElementById("history");
    historyDiv.innerHTML = "";

    const labels = [];
    const values = [];

    data.forEach(item => {
        historyDiv.innerHTML += `<p>${item.date} - ${Number(item.total).toFixed(2)} kg</p>`;
        labels.push(item.date);
        values.push(item.total);
    });

    if (chart) chart.destroy();

    const ctx = document.getElementById("carbonChart").getContext("2d");

    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Carbon Emission",
                data: values,
                borderColor: "green",
                fill: false,
                tension: 0.3
            }]
        },
        options: {
            responsive: true
        }
    });
}

// CLEAR HISTORY
async function clearHistory() {
    await fetch(`/clear/${currentUser}`, { method: "DELETE" });
    document.getElementById("result").innerHTML = "";
    document.getElementById("aiAnalysis").innerHTML = "";
    document.getElementById("tips").innerHTML = "";
    loadHistory();
}

// EXPORT CSV
function exportCSV() {
    const rows = [["Date", "Total CO2"]];

    document.querySelectorAll("#history p").forEach(p => {
        rows.push(p.innerText.split(" - "));
    });

    const csv = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "carbon_history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}