import fs from "fs";
import { Pool } from "undici";
import WebSocket from "ws";
import dns from "dns";

dns.setServers(['1.1.1.1', '1.0.0.1', '162.159.133.234', '162.159.46.1']);
dns.setDefaultResultOrder("ipv4first");
try { process.setPriority(process.PRIORITY_HIGHEST); } catch { }

const client = new Pool('https://canary.discord.com', {
    connections: 128,
    pipelining: 10,
    keepAliveMaxTimeout: 300000,
    keepAliveTimeout: 30000,
    connect: { rejectUnauthorized: false }
});

const token = "TOKEN;
const server = "SUNUCU ID";
let mfaToken = "";
const guilds = Object.create(null);
let ws;
let sequence = null;

const path = `/api/v7/guilds/${server}/vanity-url`;

let headers = [
    'authorization', token,
    'user-agent', 'Chrome/124',
    'x-super-properties', 'eyJicm93c2VyIjoiQ2hyb21lIiwiYnJvd3Nlcl91c2VyX2FnZW50IjoiQ2hyb21lIiwiY2xpZW50X2J1aWxkX251bWJlciI6MzU1NjI0fQ==',
    'content-type', 'application/json'
];

const updateHeaders = () => {
    const h = [
        'authorization', token,
        'user-agent', 'Chrome/124',
        'x-super-properties', 'eyJicm93c2VyIjoiQ2hyb21lIiwiYnJvd3Nlcl91c2VyX2FnZW50IjoiQ2hyb21lIiwiY2xpZW50X2J1aWxkX251bWJlciI6MzU1NjI0fQ==',
        'content-type', 'application/json'
    ];
    if (mfaToken) h.push('x-discord-mfa-authorization', mfaToken);
    headers = h;
};

class NullHandler {
    onConnect() { }
    onHeaders(statusCode) {
        console.log(statusCode);
        return this;
    }
    onData() { return true; }
    onComplete() { }
    onError() { }
}
const nullHandler = new NullHandler();

class SilentHandler {
    onConnect() { }
    onHeaders() { return this; }
    onData() { return true; }
    onComplete() { }
    onError() { }
}
const silentHandler = new SilentHandler();

const prefix = Buffer.from('{"code":"');
const suffix = Buffer.from('"}');

const runUnits = (code) => {
    const len = Buffer.byteLength(code);
    const body = Buffer.allocUnsafe(prefix.length + len + suffix.length);
    prefix.copy(body, 0);
    body.write(code, prefix.length, len, 'utf8');
    suffix.copy(body, prefix.length + len);

    const opts = { method: 'PATCH', path, headers, body };

    for (let i = 0; i < 18; i++) { 
        client.dispatch(opts, nullHandler); . // client.dispatch client.requeste gore undicide daha iyidir https://undici.nodejs.org/#/?id=how-to-get-involved buradan baka bilirsiniz 18 istek sayi sikinizin keyfine gore degisin
    }
};

const connectWebSocket = () => {
    if (ws) {
        try {
            if (ws.readyState === 1 || ws.readyState === 2) ws.close();
        } catch { }
    }
  const ws = new WebSocket("wss://gateway-us-east1-d.discord.gg");

    ws.onopen = () => { };
    ws.onerror = () => { };
    ws.onclose = () => process.exit();

    ws.onmessage = (message) => {
        const payload = JSON.parse(message.data);
        const { d, op, t, s } = payload;
        if (s !== null) sequence = s;

        if (t === "GUILD_UPDATE") {
            const existing = guilds[d.guild_id];
            if (existing && existing !== d.vanity_url_code) {
                runUnits(existing);
            }
        } else if (t === "READY") {
            const guildsList = d.guilds;
            for (let i = 0; i < guildsList.length; i++) {
                const g = guildsList[i];
                if (g.vanity_url_code) guilds[g.id] = g.vanity_url_code;
            }
        }

        if (op === 10) {
            ws.send(JSON.stringify({
                op: 2,
                d: {
                    token,
                    intents: 1,
                    properties: { os: "linux", browser: "comet", device: "metin2" }
                }
            }));
            const interval = d.heartbeat_interval * 0.9;
            setTimeout(() => {
                setInterval(() => ws.send(JSON.stringify({ op: 1, d: sequence })), interval);
            }, interval * Math.random());
        }
        if (op === 7) process.exit();
    };
};

setTimeout(connectWebSocket, 10);

setInterval(() => {
    if (client.closed) process.exit();
    client.dispatch({ method: 'HEAD', path: '/api/users/@me', headers: ['authorization', token] }, silentHandler);
}, 2000);

fs.readFile("mfa_token.txt", "utf8", (err, data) => {
    if (!err) {
        mfaToken = data.trim();
        updateHeaders();
    }
});
fs.watch("mfa_token.txt", (eventType) => {
    if (eventType === "change") {
        fs.readFile("mfa_token.txt", "utf8", (err, data) => {
            if (!err) {
                mfaToken = data.trim();
                updateHeaders();
            }
        });
    }
});
