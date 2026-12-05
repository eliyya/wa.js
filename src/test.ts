import { Client } from "./index.js";

const client = new Client();

client.on("clientReady", (client) => {
    console.log("Cliente listo!");
});

client.on("qr", (qr) => {
    console.log(qr);
});

client.on("debug", (message) => {
    console.log(message);
});

client.emit("debug", "Inicializando cliente...");
client.emit("qr", "example-qr");
client.emit("clientReady", client);

