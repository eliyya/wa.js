import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    type WASocket,
    type ConnectionState,
    fetchLatestWaWebVersion,
} from "@whiskeysockets/baileys";
import pino from "pino";

import { Boom } from "@hapi/boom";

import type { Client } from "./Client.js";
import { Events } from "../util/Events.js";
import { Status } from "../util/Status.js";

export class WhatsAppManager {
    public readonly client: Client;

    private _socket: WASocket | null = null;
    private _status = Status.Idle;

    private _reconnectAttempts = 0;
    private _reconnectTimer: NodeJS.Timeout | null = null;

    private _connecting: Promise<void> | null = null;
    private _generation = 0;

    constructor(client: Client) {
        this.client = client;
    }

    public get status(): Status {
        return this._status;
    }

    public get socket(): WASocket {
        if (!this._socket) {
            throw new Error("Socket is not initialized");
        }

        return this._socket;
    }

    public connect(): Promise<void> {
        if (this._connecting) {
            return this._connecting;
        }

        if (this._socket) {
            return Promise.resolve();
        }

        this._clearReconnectTimer();

        const generation = ++this._generation;

        this._status = Status.Connecting;

        const connecting = this._connect(generation).finally(() => {
            if (this._connecting === connecting) {
                this._connecting = null;
            }
        });

        this._connecting = connecting;

        return connecting;
    }

    private async _connect(generation: number): Promise<void> {
        try {
            const { state, saveCreds } = await useMultiFileAuthState(this.client.options.auth);

            if (generation !== this._generation) {
                return;
            }

            const socket = makeWASocket({
                logger: pino({ level: "silent" }),
                ...this.client.options.baileys,
                auth: state,
            });

            this._socket = socket;

            socket.ev.on("creds.update", saveCreds);

            socket.ev.on("connection.update", (update) => {
                if (this._socket !== socket) return;

                this._handleConnectionUpdate(update);
            });

            socket.ev.on("creds.update", saveCreds);

            socket.ev.on("connection.update", (update) => {
                if (this._socket !== socket) return;

                this._handleConnectionUpdate(update);
            });

            this.client.emit(Events.SocketCreate, socket);
        } catch (error) {
            if (generation === this._generation) {
                this._status = Status.Disconnected;
            }

            throw error;
        }
    }

    private _handleConnectionUpdate(update: Partial<ConnectionState>): void {
        const { connection, qr, lastDisconnect } = update;

        if (qr) {
            this.client.emit(Events.QR, qr);
        }

        if (connection === "open") {
            this._status = Status.Ready;
            this._reconnectAttempts = 0;

            this.client.emit(Events.ClientReady, this.client);
        }

        if (update.receivedPendingNotifications) {
            this.client.emit(Events.PendingNotificationsReceived);
        }

        if (connection === "close") {
            this._socket = null;

            const code = (lastDisconnect?.error as Boom | undefined)?.output?.statusCode;

            this._status = Status.Disconnected;

            if (this._shouldReconnect(code)) {
                this._scheduleReconnect(code);
            } else {
                this.client.emit(Events.Disconnect, code);
            }
        }
    }

    private _shouldReconnect(code?: number): boolean {
        if (code === DisconnectReason.restartRequired) {
            return true;
        }

        if (!this.client.options.reconnect) {
            return false;
        }

        const recoverable: number[] = [
            DisconnectReason.connectionClosed,
            DisconnectReason.connectionLost,
            DisconnectReason.timedOut,
            DisconnectReason.unavailableService,
        ];

        return code === undefined || recoverable.includes(code);
    }

    private _scheduleReconnect(code?: number): void {
        this._clearReconnectTimer();

        const { maxReconnectAttempts, reconnectInterval } = this.client.options;

        if (this._reconnectAttempts >= maxReconnectAttempts) {
            this._status = Status.Disconnected;
            this.client.emit(Events.Disconnect, code);
            return;
        }

        this._status = Status.Reconnecting;

        const attempt = ++this._reconnectAttempts;

        const delay = code === DisconnectReason.restartRequired ? 0 : reconnectInterval;

        this._reconnectTimer = setTimeout(() => {
            this._reconnectTimer = null;

            const connecting = this.connect();
            const generation = this._generation;

            void connecting.catch((error) => {
                if (generation !== this._generation) {
                    return;
                }

                this._scheduleReconnect();

                this.client.emit(
                    Events.Error,
                    error instanceof Error ? error : new Error(String(error)),
                );
            });
        }, delay);

        this.client.emit(Events.Reconnecting, attempt);
    }

    private _clearReconnectTimer(): void {
        if (this._reconnectTimer) {
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = null;
        }
    }

    public destroy(): void {
        ++this._generation;

        this._clearReconnectTimer();

        const socket = this._socket;

        this._socket = null;
        this._connecting = null;
        this._reconnectAttempts = 0;
        this._status = Status.Disconnected;

        socket?.end(undefined);
    }

    public [Symbol.dispose](): void {
        this.destroy();
    }
}
