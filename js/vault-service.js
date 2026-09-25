import { AppConfig } from "./config.js";
import { CryptoService } from "./crypto-service.js";
import { DatabaseService } from "./database-service.js";
import { sessionService } from "./session-service.js";

class VaultService {
    constructor() {
        this.cryptoService = new CryptoService();
        this.databaseService = new DatabaseService();
    }

    getVault() {
        return sessionService.getVault();
    }

    getIdentifiers() {
        const vault = this.getVault();

        return Array.isArray(vault.entries)
            ? [...vault.entries]
            : [];
    }

    getIdentifierById(identifierId) {
        return this.getIdentifiers().find(
            (identifier) => identifier.id === identifierId
        ) ?? null;
    }

    searchIdentifiers(searchText = "") {
        const normalizedSearch = this.normalizeText(searchText);

        if (!normalizedSearch) {
            return this.getIdentifiers();
        }

        return this.getIdentifiers().filter((identifier) => {
            const searchableContent = [
                identifier.title,
                identifier.label,
                identifier.website,
                identifier.notes
            ]
                .filter(Boolean)
                .join(" ");

            return this.normalizeText(searchableContent)
                .includes(normalizedSearch);
        });
    }

    countAccounts() {
        return this.getIdentifiers().reduce(
            (total, identifier) => {
                const records =
                    Array.isArray(identifier.accounts)
                        ? identifier.accounts.length
                        : 0;

                return total + records;
            },
            0
        );
    }

    async addIdentifier(identifierData) {
        sessionService.ensureUnlocked();

        const title = this.cleanText(identifierData.title);

        if (!title) {
            throw new Error(
                "Debes ingresar el título del identificador."
            );
        }

        if (title.length < 2) {
            throw new Error(
                "El título debe contener al menos 2 caracteres."
            );
        }

        if (title.length > 60) {
            throw new Error(
                "El título no puede superar los 60 caracteres."
            );
        }

        if (this.identifierTitleExists(title)) {
            throw new Error(
                `Ya existe un identificador con el título "${title}".`
            );
        }

        const website = this.cleanText(
            identifierData.website
        );

        if (website && !this.isValidWebsite(website)) {
            throw new Error(
                "La dirección del sitio web no es válida."
            );
        }

        const currentDate = new Date().toISOString();

        const identifier = {
            id: this.generateId(),
            title,
            label: this.cleanText(identifierData.label),
            website,
            notes: this.cleanMultilineText(
                identifierData.notes
            ),
            image: identifierData.image || null,
            avatarColor:
                identifierData.avatarColor || "#4f8cff",
            accounts: [],
            createdAt: currentDate,
            updatedAt: currentDate
        };

        const vault = this.getVault();

        if (!Array.isArray(vault.entries)) {
            vault.entries = [];
        }

        vault.entries.push(identifier);

        try {
            await this.saveVault();
            return identifier;
        } catch (error) {
            vault.entries = vault.entries.filter(
                (entry) => entry.id !== identifier.id
            );

            throw new Error(
                error.message ||
                "No fue posible guardar el identificador."
            );
        }
    }

    identifierTitleExists(title, excludedIdentifierId = null) {
        const normalizedTitle = this.normalizeText(title);

        return this.getIdentifiers().some((identifier) => {
            const isSameTitle =
                this.normalizeText(identifier.title) ===
                normalizedTitle;

            const isDifferentIdentifier =
                identifier.id !== excludedIdentifierId;

            return isSameTitle && isDifferentIdentifier;
        });
    }

    generateId() {
        if (
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
        ) {
            return crypto.randomUUID();
        }

        const randomBytes = new Uint8Array(16);
        crypto.getRandomValues(randomBytes);

        randomBytes[6] =
            (randomBytes[6] & 0x0f) | 0x40;

        randomBytes[8] =
            (randomBytes[8] & 0x3f) | 0x80;

        const hexadecimalValues = Array.from(
            randomBytes,
            (byte) => byte.toString(16).padStart(2, "0")
        );

        return [
            hexadecimalValues.slice(0, 4).join(""),
            hexadecimalValues.slice(4, 6).join(""),
            hexadecimalValues.slice(6, 8).join(""),
            hexadecimalValues.slice(8, 10).join(""),
            hexadecimalValues.slice(10, 16).join("")
        ].join("-");
    }

    cleanText(value = "") {
        return String(value)
            .replace(/\s+/g, " ")
            .trim();
    }

    cleanMultilineText(value = "") {
        return String(value)
            .replace(/\r\n/g, "\n")
            .replace(/[ \t]+/g, " ")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
    }

    isValidWebsite(website) {
        try {
            const url = new URL(website);

            return (
                url.protocol === "https:" ||
                url.protocol === "http:"
            );
        } catch {
            return false;
        }
    }

    async addRecord(identifierId, recordData) {
        sessionService.ensureUnlocked();

        const identifier =
            this.getIdentifierById(identifierId);

        if (!identifier) {
            throw new Error(
                "No se encontró el identificador seleccionado."
            );
        }

        const validatedRecord =
            this.validateAndPrepareRecord(recordData);

        const currentDate =
            new Date().toISOString();

        const record = {
            id: this.generateId(),
            ...validatedRecord,
            createdAt: currentDate,
            updatedAt: currentDate
        };

        if (!Array.isArray(identifier.accounts)) {
            identifier.accounts = [];
        }

        identifier.accounts.push(record);
        identifier.updatedAt = currentDate;

        try {
            await this.saveVault();
            return record;
        } catch (error) {
            identifier.accounts =
                identifier.accounts.filter(
                    (currentRecord) =>
                        currentRecord.id !== record.id
                );

            throw new Error(
                error.message ||
                "No fue posible guardar el registro."
            );
        }
    }

    async updateRecord(
        identifierId,
        recordId,
        recordData
    ) {
        sessionService.ensureUnlocked();

        const identifier =
            this.getIdentifierById(identifierId);

        if (!identifier) {
            throw new Error(
                "No se encontró el identificador seleccionado."
            );
        }

        const recordIndex =
            identifier.accounts?.findIndex(
                (record) => record.id === recordId
            ) ?? -1;

        if (recordIndex < 0) {
            throw new Error(
                "No se encontró el registro que deseas actualizar."
            );
        }

        const previousRecord = {
            ...identifier.accounts[recordIndex]
        };

        const validatedRecord =
            this.validateAndPrepareRecord(recordData);

        const updatedRecord = {
            ...previousRecord,
            ...validatedRecord,
            id: previousRecord.id,
            createdAt: previousRecord.createdAt,
            updatedAt: new Date().toISOString()
        };

        identifier.accounts[recordIndex] =
            updatedRecord;

        identifier.updatedAt =
            updatedRecord.updatedAt;

        try {
            await this.saveVault();
            return updatedRecord;
        } catch (error) {
            identifier.accounts[recordIndex] =
                previousRecord;

            throw new Error(
                error.message ||
                "No fue posible actualizar el registro."
            );
        }
    }

    async deleteRecord(identifierId, recordId) {
        sessionService.ensureUnlocked();

        const identifier =
            this.getIdentifierById(identifierId);

        if (!identifier) {
            throw new Error(
                "No se encontró el identificador."
            );
        }

        const recordIndex =
            identifier.accounts?.findIndex(
                (record) => record.id === recordId
            ) ?? -1;

        if (recordIndex < 0) {
            throw new Error(
                "No se encontró el registro que deseas eliminar."
            );
        }

        const [removedRecord] =
            identifier.accounts.splice(
                recordIndex,
                1
            );

        const previousUpdatedAt =
            identifier.updatedAt;

        identifier.updatedAt =
            new Date().toISOString();

        try {
            await this.saveVault();
            return removedRecord;
        } catch (error) {
            identifier.accounts.splice(
                recordIndex,
                0,
                removedRecord
            );

            identifier.updatedAt =
                previousUpdatedAt;

            throw new Error(
                error.message ||
                "No fue posible eliminar el registro."
            );
        }
    }

    validateAndPrepareRecord(recordData) {
        const supportedTypes = [
            "login",
            "card",
            "bank-account",
            "secure-note"
        ];

        const type =
            this.cleanText(recordData.type);

        if (!supportedTypes.includes(type)) {
            throw new Error(
                "El tipo de registro seleccionado no es válido."
            );
        }

        const name =
            this.cleanText(recordData.name);

        if (!name || name.length < 2) {
            throw new Error(
                "El nombre del registro debe contener al menos 2 caracteres."
            );
        }

        if (name.length > 80) {
            throw new Error(
                "El nombre no puede superar los 80 caracteres."
            );
        }

        const baseRecord = {
            type,
            name,
            label:
                this.cleanText(recordData.label),
            notes:
                this.cleanMultilineText(
                    recordData.notes
                )
        };

        switch (type) {
            case "login":
                return this.prepareLoginRecord(
                    baseRecord,
                    recordData
                );

            case "card":
                return this.prepareCardRecord(
                    baseRecord,
                    recordData
                );

            case "bank-account":
                return this.prepareBankAccountRecord(
                    baseRecord,
                    recordData
                );

            case "secure-note":
                return this.prepareSecureNoteRecord(
                    baseRecord,
                    recordData
                );

            default:
                throw new Error(
                    "El tipo de registro no es compatible."
                );
        }
    }

    prepareLoginRecord(baseRecord, recordData) {
        const username =
            this.cleanText(recordData.username);

        const password =
            String(recordData.password ?? "");

        const website =
            this.cleanText(recordData.website);

        if (!username) {
            throw new Error(
                "Debes ingresar el usuario o correo."
            );
        }

        if (!password) {
            throw new Error(
                "Debes ingresar la contraseña."
            );
        }

        if (website && !this.isValidWebsite(website)) {
            throw new Error(
                "La dirección del sitio web no es válida."
            );
        }

        return {
            ...baseRecord,
            username,
            password,
            website
        };
    }

    prepareCardRecord(baseRecord, recordData) {
        const cardNumber =
            String(recordData.cardNumber ?? "")
                .replace(/\D/g, "");

        if (cardNumber.length < 12) {
            throw new Error(
                "El número de tarjeta debe contener al menos 12 dígitos."
            );
        }

        if (cardNumber.length > 19) {
            throw new Error(
                "El número de tarjeta no puede superar los 19 dígitos."
            );
        }

        return {
            ...baseRecord,

            cardholder:
                this.cleanText(
                    recordData.cardholder
                ),

            cardNumber,

            expirationMonth:
                this.cleanText(
                    recordData.expirationMonth
                ),

            expirationYear:
                this.cleanText(
                    recordData.expirationYear
                ),

            pin:
                String(recordData.pin ?? "")
                    .replace(/\s+/g, ""),

            securityCode:
                String(
                    recordData.securityCode ?? ""
                ).replace(/\s+/g, ""),

            cardBrand:
                this.cleanText(
                    recordData.cardBrand
                )
        };
    }

    prepareBankAccountRecord(
        baseRecord,
        recordData
    ) {
        const website =
            this.cleanText(recordData.website);

        if (website && !this.isValidWebsite(website)) {
            throw new Error(
                "La dirección web bancaria no es válida."
            );
        }

        const accountNumber =
            this.cleanText(
                recordData.accountNumber
            );

        const iban =
            String(recordData.iban ?? "")
                .replace(/\s+/g, "")
                .toUpperCase();

        if (!accountNumber && !iban) {
            throw new Error(
                "Debes ingresar un número de cuenta o un IBAN."
            );
        }

        return {
            ...baseRecord,

            accountHolder:
                this.cleanText(
                    recordData.accountHolder
                ),

            accountNumber,

            iban,

            currency:
                this.cleanText(
                    recordData.currency
                ),

            accountType:
                this.cleanText(
                    recordData.accountType
                ),

            username:
                this.cleanText(
                    recordData.username
                ),

            password:
                String(recordData.password ?? ""),

            website
        };
    }

    prepareSecureNoteRecord(
        baseRecord,
        recordData
    ) {
        const content =
            this.cleanMultilineText(
                recordData.content
            );

        if (!content) {
            throw new Error(
                "Debes ingresar el contenido de la nota protegida."
            );
        }

        return {
            ...baseRecord,
            content
        };
    }


    async saveVault() {
        sessionService.ensureUnlocked();

        const vault =
            sessionService.getVault();

        const cryptoKey =
            sessionService.getKey();

        const salt =
            sessionService.getSalt();

        if (!(cryptoKey instanceof CryptoKey)) {
            throw new Error(
                "La clave criptográfica de la sesión no es válida. Bloquea y vuelve a desbloquear la bóveda."
            );
        }

        vault.updatedAt =
            new Date().toISOString();

        const encryptedPackage =
            await this.cryptoService
                .encryptObjectWithKey(
                    vault,
                    cryptoKey
                );

        encryptedPackage.salt =
            this.cryptoService
                .arrayBufferToBase64(salt);

        encryptedPackage.derivationAlgorithm =
            AppConfig.crypto
                .derivationAlgorithm;

        encryptedPackage.hashAlgorithm =
            AppConfig.crypto
                .hashAlgorithm;

        encryptedPackage.iterations =
            sessionService.getIterations() ||
            AppConfig.crypto.iterations;

        await this.databaseService.put(
            AppConfig.database.stores.vault,
            {
                id:
                    AppConfig.records
                        .encryptedVault,

                payload: encryptedPackage,

                updatedAt:
                    vault.updatedAt
            }
        );

        sessionService.updateVault(vault);

        return true;
    }

    normalizeText(value = "") {
        return String(value)
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }


    getRecordsByIdentifierId(identifierId) {
        const identifier =
            this.getIdentifierById(identifierId);

        if (!identifier) {
            throw new Error(
                "No se encontró el identificador solicitado."
            );
        }

        return Array.isArray(identifier.accounts)
            ? [...identifier.accounts]
            : [];
    }

    searchIdentifierRecords(
        identifierId,
        searchText = "",
        recordType = "all"
    ) {
        const records =
            this.getRecordsByIdentifierId(identifierId);

        const normalizedSearch =
            this.normalizeText(searchText);

        return records.filter((record) => {
            const matchesType =
                recordType === "all" ||
                record.type === recordType;

            if (!matchesType) {
                return false;
            }

            if (!normalizedSearch) {
                return true;
            }

            const searchableContent = [
                record.name,
                record.label,
                record.username,
                record.email,
                record.website,
                record.cardholder,
                record.cardNumber,
                record.accountNumber,
                record.iban,
                record.currency,
                record.notes
            ]
                .filter(Boolean)
                .join(" ");

            return this.normalizeText(
                searchableContent
            ).includes(normalizedSearch);
        });
    }

    getRecordById(identifierId, recordId) {
        return this.getRecordsByIdentifierId(
            identifierId
        ).find(
            (record) => record.id === recordId
        ) ?? null;
    }

    async updateIdentifier(identifierId, identifierData) {
        sessionService.ensureUnlocked();

        const vault = this.getVault();
        const identifierIndex = vault.entries.findIndex(
            (identifier) => identifier.id === identifierId
        );

        if (identifierIndex < 0) {
            throw new Error(
                "No se encontró el identificador que deseas actualizar."
            );
        }

        const previousIdentifier = {
            ...vault.entries[identifierIndex]
        };

        const title = this.cleanText(identifierData.title);

        if (!title) {
            throw new Error(
                "Debes ingresar el título del identificador."
            );
        }

        if (title.length < 2) {
            throw new Error(
                "El título debe contener al menos 2 caracteres."
            );
        }

        if (title.length > 60) {
            throw new Error(
                "El título no puede superar los 60 caracteres."
            );
        }

        if (
            this.identifierTitleExists(
                title,
                identifierId
            )
        ) {
            throw new Error(
                `Ya existe un identificador con el título "${title}".`
            );
        }

        const website = this.cleanText(
            identifierData.website
        );

        if (website && !this.isValidWebsite(website)) {
            throw new Error(
                "La dirección del sitio web no es válida."
            );
        }

        const updatedIdentifier = {
            ...previousIdentifier,
            title,
            label: this.cleanText(identifierData.label),
            website,
            notes: this.cleanMultilineText(
                identifierData.notes
            ),
            image: identifierData.image || null,
            avatarColor:
                identifierData.avatarColor ||
                previousIdentifier.avatarColor ||
                "#4f8cff",
            updatedAt: new Date().toISOString()
        };

        vault.entries[identifierIndex] = updatedIdentifier;

        try {
            await this.saveVault();
            return updatedIdentifier;
        } catch (error) {
            vault.entries[identifierIndex] = previousIdentifier;

            throw new Error(
                error.message ||
                "No fue posible actualizar el identificador."
            );
        }
    }

    async exportVaultBackup() {
        sessionService.ensureUnlocked();

        const vaultRecord = await this.databaseService.get(
            AppConfig.database.stores.vault,
            AppConfig.records.encryptedVault
        );

        if (!vaultRecord?.payload) {
            throw new Error(
                "No existe una bóveda cifrada válida para exportar."
            );
        }

        return {
            format: "mi-boveda-encrypted-backup",
            version: 1,
            exportedAt: new Date().toISOString(),
            payload: vaultRecord.payload
        };
    }

    async importVaultBackup(backup, masterPassword = null) {
        sessionService.ensureUnlocked();

        if (!backup || typeof backup !== "object") {
            throw new Error(
                "El archivo de respaldo no tiene un formato válido."
            );
        }

        const encryptedPackage = backup.payload;

        if (!encryptedPackage || !encryptedPackage.ciphertext) {
            throw new Error(
                "El archivo de respaldo no contiene una bóveda cifrada válida."
            );
        }

        const passwordToUse =
            typeof masterPassword === "string"
                ? masterPassword.trim()
                : null;

        if (!passwordToUse) {
            const sessionKey = sessionService.getKey();
            const decryptedVault = await this.cryptoService.decryptObjectWithKey(
                encryptedPackage,
                sessionKey
            );

            if (!decryptedVault || !Array.isArray(decryptedVault.entries)) {
                throw new Error(
                    "La copia de seguridad no corresponde a una bóveda válida."
                );
            }

            const previousVault = this.getVault();

            sessionService.updateVault(decryptedVault);

            try {
                await this.saveVault();
                return decryptedVault;
            } catch (error) {
                sessionService.updateVault(previousVault);

                throw new Error(
                    error.message ||
                    "No fue posible importar la copia de seguridad."
                );
            }
        }

        const salt = this.cryptoService.base64ToUint8Array(
            encryptedPackage.salt
        );

        const iterations = Number(encryptedPackage.iterations) ||
            AppConfig.crypto.iterations;

        const importKey = await this.cryptoService.deriveKey(
            passwordToUse,
            salt,
            iterations
        );

        const decryptedVault = await this.cryptoService.decryptObjectWithKey(
            encryptedPackage,
            importKey
        );

        if (!decryptedVault || !Array.isArray(decryptedVault.entries)) {
            throw new Error(
                "La contraseña maestra no coincide con el respaldo o el archivo está dañado."
            );
        }

        const previousVault = this.getVault();

        sessionService.updateVault(decryptedVault);

        try {
            await this.saveVault();
            return decryptedVault;
        } catch (error) {
            sessionService.updateVault(previousVault);

            throw new Error(
                error.message ||
                "No fue posible importar la copia de seguridad."
            );
        }
    }

    async deleteIdentifier(identifierId) {
        sessionService.ensureUnlocked();

        const vault = this.getVault();

        const identifierIndex =
            vault.entries.findIndex(
                (identifier) =>
                    identifier.id === identifierId
            );

        if (identifierIndex < 0) {
            throw new Error(
                "No se encontró el identificador que deseas eliminar."
            );
        }

        const [removedIdentifier] =
            vault.entries.splice(identifierIndex, 1);

        try {
            await this.saveVault();
            return removedIdentifier;
        } catch (error) {
            vault.entries.splice(
                identifierIndex,
                0,
                removedIdentifier
            );

            throw new Error(
                error.message ||
                "No fue posible eliminar el identificador."
            );
        }
    }
}

export const vaultService = new VaultService();
