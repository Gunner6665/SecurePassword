import { AppConfig } from "./config.js";

export class DatabaseService {
    constructor() {
        this.database = null;
    }

    async open() {
        if (this.database) {
            return this.database;
        }

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(
                AppConfig.database.name,
                AppConfig.database.version
            );

            request.onupgradeneeded = (event) => {
                const database = event.target.result;

                const securityStore =
                    AppConfig.database.stores.security;

                const vaultStore =
                    AppConfig.database.stores.vault;

                if (!database.objectStoreNames.contains(securityStore)) {
                    database.createObjectStore(securityStore, {
                        keyPath: "id"
                    });
                }

                if (!database.objectStoreNames.contains(vaultStore)) {
                    database.createObjectStore(vaultStore, {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = () => {
                this.database = request.result;

                this.database.onversionchange = () => {
                    this.database.close();
                    this.database = null;
                };

                resolve(this.database);
            };

            request.onerror = () => {
                reject(
                    new Error(
                        "No fue posible abrir la base de datos local."
                    )
                );
            };

            request.onblocked = () => {
                reject(
                    new Error(
                        "La base de datos está bloqueada por otra pestaña."
                    )
                );
            };
        });
    }

    async get(storeName, id) {
        const database = await this.open();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(
                storeName,
                "readonly"
            );

            const store = transaction.objectStore(storeName);
            const request = store.get(id);

            request.onsuccess = () => {
                resolve(request.result ?? null);
            };

            request.onerror = () => {
                reject(
                    new Error(
                        "No fue posible consultar la base de datos."
                    )
                );
            };
        });
    }

    async put(storeName, data) {
        const database = await this.open();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(
                storeName,
                "readwrite"
            );

            const store = transaction.objectStore(storeName);
            store.put(data);

            transaction.oncomplete = () => {
                resolve(true);
            };

            transaction.onerror = () => {
                reject(
                    new Error(
                        "No fue posible guardar la información."
                    )
                );
            };

            transaction.onabort = () => {
                reject(
                    new Error(
                        "La operación de guardado fue cancelada."
                    )
                );
            };
        });
    }

    async delete(storeName, id) {
        const database = await this.open();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(
                storeName,
                "readwrite"
            );

            const store = transaction.objectStore(storeName);
            store.delete(id);

            transaction.oncomplete = () => {
                resolve(true);
            };

            transaction.onerror = () => {
                reject(
                    new Error(
                        "No fue posible eliminar el registro."
                    )
                );
            };
        });
    }
}
