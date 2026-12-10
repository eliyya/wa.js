import { EventEmitter } from "node:events";
import type { ClientOptions } from "../typings/ClientOptions.js";
import { DefaultClientOptions } from "../util/Options.js";

export class BaseClient<Events extends Record<keyof Events, any[]>> extends EventEmitter<Events> {
    public readonly options: Required<ClientOptions>;

    constructor(options: ClientOptions = {}) {
        super();

        this.options = {
            ...DefaultClientOptions,
            ...options,
            baileys: {
                ...DefaultClientOptions.baileys,
                ...options.baileys,
            },
        };
    }
}
