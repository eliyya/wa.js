import makeWASocket, { useMultiFileAuthState, type WASocket } from "@whiskeysockets/baileys";

import type { Client } from "./Client.js";
import { Events } from "../util/Events.js";

export class WhatsAppManager {
    public readonly client: Client;

    private _socket: WASocket | null = null;

    constructor(client: Client) {
        this.client = client;
    }

    public get socket(): WASocket {
        if (!this._socket) {
            throw new Error("Socket is not initialized");
        }

        return this._socket;
    }

    public async connect(): Promise<void> {
        if (this._socket) return;

        const { state, saveCreds } = await useMultiFileAuthState(this.client.options.auth);

        const socket = makeWASocket({
            auth: state,
        });

        this._socket = socket;

        socket.ev.on("creds.update", saveCreds);

        socket.ev.on("connection.update", (update) => {
            const { connection, qr } = update;

            if (qr) {
                this.client.emit(Events.QR, qr);
            }

            if (connection === "open") {
                this.client.emit(Events.ClientReady, this.client);
            }

            if (connection === "close") {
                this._socket = null;
            }
        });
    }

    public destroy(): void {
        const socket = this._socket;

        this._socket = null;

        socket?.end(undefined);
    }
}
