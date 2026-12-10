import type { SocketConfig } from "@whiskeysockets/baileys";

export interface ClientOptions {
    auth?: string;

    reconnect?: boolean;
    reconnectInterval?: number;
    maxReconnectAttempts?: number;

    baileys?: Partial<Omit<SocketConfig, "auth">>;
}
