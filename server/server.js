const express = require("express");
const http = require("http");
const axios = require("axios");
const WebSocket = require("ws");
const chalk = require("chalk");


// ===================================================
// 0. CONSTANTS
// ===================================================
const PORT = 8386;

// ===================================================
// 1. EXPRESS SERVER – NHẬN PAYLOAD
// ===================================================
const app = express();
const path = require("path");
const fs = require("fs");
const multer = require("multer");

// Configure Multer for file uploads
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir)
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

const upload = multer({ storage: storage });

let payloadReceived = false;
let studentPayload = null;

// parse body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") return res.sendStatus(200);
    next();
});

// =======================
// STUDENT_BASE (DEFAULT)
// =======================
let STUDENT_BASE = {
    studentId: 0,
    email: "",
    fullName: "",
    avatar: "",
    studentCode: "",
    phone: "",
    systemId: 8,
    os: "Windows",
    wifiBSSID: "30:68:93:4d:e1:ad",
    wifiSSID: "Practical.R_5",
    dob: "",
    gender: "",
    identity_card: "",
    hometown: "",
    faceICheck: false
};

// =======================
// MERGE PAYLOAD → STUDENT_BASE
// =======================
function mergeStudentPayload(payload) {
    if (!payload || typeof payload !== "object") return;

    const allowed = {
        studentId: payload.id ?? payload.studentId ?? 0,
        email: payload.email ?? "",
        fullName: payload.full_name ?? payload.fullName ?? "Unknown",
        avatar: payload.avatar ?? "",
        studentCode: payload.student_code,
        phone: payload.phone,
        systemId: payload.id,
        wifiBSSID: payload.wifiBSSID,
        wifiSSID: payload.wifiSSID,
        dob: payload.date_of_birth,
        os: payload.os ?? "MacOS"
    };

    STUDENT_BASE = allowed

    console.log(chalk.green("\n[STUDENT_BASE AFTER MERGE]"));
    console.log(JSON.stringify(STUDENT_BASE, null, 2));
}

// ===================================================
// START SERVER
// ===================================================
app.listen(PORT, () => {
    console.log(chalk.green(`✅ Server listening on http://localhost:${PORT}`));
});

// =======================
// CLIENT GỬI PAYLOAD (LOGIN SUCCESS)
// =======================
app.post("/api/student-auth", (req, res) => {
    console.log(chalk.yellow("\n[PAYLOAD RECEIVED FROM LOGIN]"));
    console.log(JSON.stringify(req.body, null, 2));

    studentPayload = req.body;
    payloadReceived = true;

    mergeStudentPayload(studentPayload);

    // Trigger RAIA logic immediately
    startConnection();

    res.json({ success: true });
});

app.get("/api/payload-status", (req, res) => {
    res.json({ received: payloadReceived });
});

app.get("/api/student-data", (req, res) => {
    res.json(STUDENT_BASE);
});

// ===================================================
// 2. LOGIC RAIA – CHỈ CHẠY SAU KHI CÓ PAYLOAD
// ===================================================
const BASE_URL = "https://api.raia.edu.vn";
const ACCESS_TOKEN = ""; // token thật

const HEADERS = {
    "User-Agent": "Rikkei%20Education%20Service/1 CFNetwork/3860.200.71 Darwin/25.1.0",
    "Accept": "*/*",
    "Accept-Language": "en-GB,en-US;q=0.9,en;q=0.8",
    "Origin": "file://",
    "Cookie": `access_token=${ACCESS_TOKEN}`,
    "Authorization": `Bearer ${ACCESS_TOKEN}`
};

// =======================
// AUTH PAYLOAD
// =======================
function createAuthPayload() {
    const now = new Date();
    const savedDateStr = now.toLocaleString("en-GB", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZone: "Asia/Ho_Chi_Minh",
        timeZoneName: "short"
    });

    return {
        ...STUDENT_BASE,
        savedDate: savedDateStr,
        savedAt: Date.now() / 1000
    };
}

// =======================
// LOGGER
// =======================
const logClient = (msg) => console.log(chalk.green(`CLIENT 🟢: ${msg}`));
const logServer = (msg) => console.log(chalk.red(`SERVER 🔴: ${msg}`));
const logInfo = (msg) => console.log(chalk.blue(`INFO   🔵: ${msg}`));

let examRoomStatus = "Đang đợi lệnh";

app.get("/api/exam-status", (req, res) => {
    res.json({ status: examRoomStatus });
});

// ===================================================
// 4. HANDSHAKE + SOCKET.IO + WEBSOCKET
// ===================================================
let isConnecting = false;

async function startConnection() {
    if (isConnecting) return;
    isConnecting = true;

    try {
        logInfo("Starting RAIA Connection...");

        const urlHandshake =
            `${BASE_URL}/socket.io/?transport=polling&b64=1&EIO=4&token=${ACCESS_TOKEN}`;
        const res = await axios.get(urlHandshake, { headers: HEADERS });
        const sid = JSON.parse(res.data.substring(res.data.indexOf("{"))).sid;

        logServer(`Handshake OK. SID: ${sid}`);

        const urlNS =
            `${BASE_URL}/socket.io/?transport=polling&b64=1&EIO=4&sid=${sid}`;

        axios.get(urlNS, { headers: HEADERS }).catch(() => { });
        await axios.post(urlNS, "40/rikkei-education-gateway,", {
            headers: { ...HEADERS, "Content-Type": "text/plain" }
        });

        const authData = JSON.stringify(["auth", createAuthPayload()]);
        await axios.post(urlNS, `42/rikkei-education-gateway,${authData}`, {
            headers: { ...HEADERS, "Content-Type": "text/plain" }
        });

        connectWebSocket(sid);

    } catch (e) {
        console.error(chalk.bgRed.white(`[ERROR] ${e.message}`));
        isConnecting = false;
    }
}

function connectWebSocket(sid) {
    const wsUrl =
        `wss://api.raia.edu.vn/socket.io/?transport=websocket&EIO=4&sid=${sid}`;
    const ws = new WebSocket(wsUrl, { headers: HEADERS });

    let authSpamInterval;

    ws.on("open", () => {
        ws.send("2probe");

        authSpamInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                const payload = createAuthPayload();
                ws.send(
                    `42/rikkei-education-gateway,${JSON.stringify(["auth", payload])}`
                );
                logClient(`[AUTH] savedAt=${payload.savedAt.toFixed(0)}`);
            }
        }, 3000);
    });

    ws.on("message", (data) => {
        const msg = data.toString();
        if (msg === "3probe") ws.send("5");
        if (msg === "2") ws.send("3");

        // Parse leave_exam_room
        if (msg.includes("leave_exam_room")) {
            // msg format: ...["leave_exam_room", 123]...
            // Simple regex or parsing
            try {
                // Find "leave_exam_room"
                // Extract numbers after it
                const match = msg.match(/"leave_exam_room"\s*,\s*(\d+)/);
                if (match && match[1]) {
                    examRoomStatus = `Đã tham gia phòng thi ID: ${match[1]}`;
                    console.log(chalk.green(`✅ ${examRoomStatus}`));
                }
            } catch (e) {
                console.error("Error parsing exam room", e);
            }
        }
    });

    ws.on("close", () => {
        clearInterval(authSpamInterval);
        isConnecting = false;
        setTimeout(startConnection, 5000);
    });
}
