import { BaseClient } from "./BaseClient.js";

export interface ClientEvents {
    clientReady: [client: Client];
    qr: [qr: string];
    error: [error: Error];
    debug: [message: string];
}

export class Client extends BaseClient<ClientEvents> {
    constructor() {
        super();
    }
}
