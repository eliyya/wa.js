import { BaseClient } from "./BaseClient.js";
import type { ClientOptions } from "../typings/ClientOptions.js";
import { WhatsAppManager } from "./WhatsAppManager.js";
import { Status } from "../util/Status.js";
import { Events } from "../util/Events.js";
import type { WASocket } from "@whiskeysockets/baileys";

export interface ClientEvents {
    clientReady: [client: Client];
    qr: [qr: string];
    error: [error: Error];
    debug: [message: string];
    disconnect: [code: number | undefined];
    reconnecting: [attempt: number];

    socketCreate: [socket: WASocket];
    pendingNotificationsReceived: [];
}

export class Client extends BaseClient<ClientEvents> implements Disposable {
    public readonly ws: WhatsAppManager;

    constructor(options: ClientOptions = {}) {
        super(options);

        this._validateOptions();

        this.ws = new WhatsAppManager(this);

        this.on(Events.ClientReady, () => {
            this._readyTimestamp = Date.now();
        });
    }

    [Symbol.dispose](): void {
        this.destroy();
    }

    public async login(): Promise<void> {
        await this.ws.connect();
    }

    public destroy(): void {
        this.ws.destroy();
        this._readyTimestamp = null;
    }

    private _validateOptions(): void {
        const options = this.options;

        if (typeof options.auth !== "string" || !options.auth.trim()) {
            throw new TypeError("Invalid auth option");
        }

        if (typeof options.reconnect !== "boolean") {
            throw new TypeError("Invalid reconnect option");
        }

        if (!Number.isFinite(options.reconnectInterval) || options.reconnectInterval < 0) {
            throw new TypeError("Invalid reconnectInterval option");
        }

        if (!Number.isInteger(options.maxReconnectAttempts) || options.maxReconnectAttempts < 0) {
            throw new TypeError("Invalid maxReconnectAttempts option");
        }
    }

    private _readyTimestamp: number | null = null;

    public get readyTimestamp(): number | null {
        return this._readyTimestamp;
    }

    public get readyAt(): Date | null {
        return this._readyTimestamp === null ? null : new Date(this._readyTimestamp);
    }

    public get uptime(): number | null {
        if (!this.isReady() || this._readyTimestamp === null) {
            return null;
        }

        return Date.now() - this._readyTimestamp;
    }

    public isReady(): boolean {
        return this.ws.status === Status.Ready;
    }
}
