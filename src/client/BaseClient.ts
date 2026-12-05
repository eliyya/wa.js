import { EventEmitter } from "node:events";

export class BaseClient<Events extends Record<keyof Events, any[]>> extends EventEmitter<Events> {
    constructor() {
        super();
    }
}
