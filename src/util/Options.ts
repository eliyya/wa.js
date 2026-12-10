import type { ClientOptions } from "../typings/ClientOptions.js";

export const DefaultClientOptions: Readonly<Required<ClientOptions>> = {
    auth: "./sessions",
    reconnect: true,
    reconnectInterval: 5000,
    maxReconnectAttempts: 5,
    baileys: {},
};
