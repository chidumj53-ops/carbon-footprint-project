const express = require("express");
const app = express();
const PORT = 5000;

app.use(express.json());
app.use(express.static("public"));

let users = {};
let history = {};

// REGISTER
app.post("/register", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password)
        return res.json({ success: false, message: "Fill all fields" });

    if (users[username])
        return res.json({ success: false, message: "User already exists" });

    users[username] = { password };
    history[username] = [];

    res.json({ success: true, message: "Registered successfully" });
});

// LOGIN
app.post("/login", (req, res) => {

    const { username, password } = req.body;

    if (!users[username])
        return res.json({ success: false, message: "User not found" });

    if (users[username].password !== password)
        return res.json({ success: false, message: "Wrong password" });

    res.json({ success: true, message: "Login successful" });

});

// SAVE DATA
app.post("/save", (req, res) => {

    const { username, total } = req.body;

    if (!history[username])
        history[username] = [];

    history[username].push({
        date: new Date().toLocaleDateString(),
        total
    });

    res.json({ message: "Saved" });

});

// GET HISTORY
app.get("/history/:username", (req, res) => {

    const user = req.params.username;

    res.json(history[user] || []);

});

// CLEAR HISTORY
app.delete("/clear/:username", (req, res) => {

    const user = req.params.username;

    history[user] = [];

    res.json({ message: "History cleared" });

});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});