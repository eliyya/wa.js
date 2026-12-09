import { BaseClient } from "./BaseClient.js";
import type { ClientOptions } from "../typings/ClientOptions.js";
import { WhatsAppManager } from "./WhatsAppManager.js";

export interface ClientEvents {
    clientReady: [client: Client];
    qr: [qr: string];
    error: [error: Error];
    debug: [message: string];
}

export class Client extends BaseClient<ClientEvents> {
    public readonly ws: WhatsAppManager;

    constructor(options: ClientOptions = {}) {
        super(options);

        this._validateOptions();

        this.ws = new WhatsAppManager(this);
    }

    public async login(): Promise<void> {
        await this.ws.connect();
    }

    public destroy(): void {
        this.ws.destroy();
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
}
