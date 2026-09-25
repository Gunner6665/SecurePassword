import { AppConfig } from "./config.js";

export class CryptoService {
    constructor() {
        this.encoder = new TextEncoder();
        this.decoder = new TextDecoder();
    }

    generateRandomBytes(length) {
        const bytes = new Uint8Array(length);
        crypto.getRandomValues(bytes);
        return bytes;
    }

    async deriveKey(
        masterPassword,
        salt,
        iterations = AppConfig.crypto.iterations
    ) {
        if (
            !(salt instanceof Uint8Array) &&
            !(salt instanceof ArrayBuffer)
        ) {
            throw new Error(
                "La sal criptográfica no tiene un formato válido."
            );
        }

        const passwordBytes =
            this.encoder.encode(masterPassword);

        const keyMaterial =
            await crypto.subtle.importKey(
                "raw",
                passwordBytes,
                {
                    name:
                        AppConfig.crypto
                            .derivationAlgorithm
                },
                false,
                ["deriveKey"]
            );

        const derivedKey =
            await crypto.subtle.deriveKey(
                {
                    name:
                        AppConfig.crypto
                            .derivationAlgorithm,

                    salt,

                    iterations,

                    hash:
                        AppConfig.crypto
                            .hashAlgorithm
                },
                keyMaterial,
                {
                    name: AppConfig.crypto.algorithm,
                    length: AppConfig.crypto.keyLength
                },
                false,
                ["encrypt", "decrypt"]
            );

        if (!(derivedKey instanceof CryptoKey)) {
            throw new Error(
                "No fue posible generar una clave criptográfica válida."
            );
        }

        return derivedKey;
    }

    async encryptObject(data, masterPassword, existingSalt = null) {
        const salt =
            existingSalt ??
            this.generateRandomBytes(AppConfig.crypto.saltLength);

        const initializationVector =
            this.generateRandomBytes(AppConfig.crypto.ivLength);

        const key = await this.deriveKey(masterPassword, salt);

        const serializedData = JSON.stringify(data);
        const plaintext = this.encoder.encode(serializedData);

        const encryptedData = await crypto.subtle.encrypt(
            {
                name: AppConfig.crypto.algorithm,
                iv: initializationVector
            },
            key,
            plaintext
        );

        return {
            version: 1,
            algorithm: AppConfig.crypto.algorithm,
            derivationAlgorithm:
                AppConfig.crypto.derivationAlgorithm,
            hashAlgorithm:
                AppConfig.crypto.hashAlgorithm,
            iterations:
                AppConfig.crypto.iterations,
            salt: this.arrayBufferToBase64(salt),
            iv: this.arrayBufferToBase64(initializationVector),
            ciphertext: this.arrayBufferToBase64(encryptedData)
        };
    }

    async decryptObject(
        encryptedPackage,
        masterPassword
    ) {
        this.validateEncryptedPackage(
            encryptedPackage
        );

        const salt =
            this.base64ToUint8Array(
                encryptedPackage.salt
            );

        const iterations =
            Number(encryptedPackage.iterations) ||
            AppConfig.crypto.iterations;

        const cryptoKey =
            await this.deriveKey(
                masterPassword,
                salt,
                iterations
            );

        if (!(cryptoKey instanceof CryptoKey)) {
            throw new Error(
                "La clave generada durante el desbloqueo no es válida."
            );
        }

        const vault =
            await this.decryptObjectWithKey(
                encryptedPackage,
                cryptoKey
            );

        return {
            vault,
            cryptoKey,
            salt,
            iterations
        };
    }

    validateEncryptedPackage(encryptedPackage) {
        const requiredProperties = [
            "version",
            "algorithm",
            "salt",
            "iv",
            "ciphertext"
        ];

        const isValid =
            encryptedPackage &&
            requiredProperties.every(
                (property) =>
                    Object.prototype.hasOwnProperty.call(
                        encryptedPackage,
                        property
                    )
            );

        if (!isValid) {
            throw new Error(
                "El formato de la bóveda cifrada no es válido."
            );
        }
    }

    arrayBufferToBase64(buffer) {
        const bytes =
            buffer instanceof Uint8Array
                ? buffer
                : new Uint8Array(buffer);

        let binaryString = "";

        for (const byte of bytes) {
            binaryString += String.fromCharCode(byte);
        }

        return btoa(binaryString);
    }

    base64ToUint8Array(base64Value) {
        const binaryString = atob(base64Value);
        const bytes = new Uint8Array(binaryString.length);

        for (
            let index = 0;
            index < binaryString.length;
            index++
        ) {
            bytes[index] = binaryString.charCodeAt(index);
        }

        return bytes;
    }

    async encryptObjectWithKey(data, cryptoKey) {
        if (!(cryptoKey instanceof CryptoKey)) {
            console.error(
                "Valor recibido como clave:",
                cryptoKey
            );

            throw new Error(
                "La sesión no contiene una clave criptográfica válida. Bloquea y vuelve a desbloquear la bóveda."
            );
        }

        const initializationVector =
            this.generateRandomBytes(
                AppConfig.crypto.ivLength
            );

        const serializedData =
            JSON.stringify(data);

        const plaintext =
            this.encoder.encode(serializedData);

        const encryptedData =
            await crypto.subtle.encrypt(
                {
                    name:
                        AppConfig.crypto.algorithm,

                    iv: initializationVector
                },
                cryptoKey,
                plaintext
            );

        return {
            version: 1,

            algorithm:
                AppConfig.crypto.algorithm,

            derivationAlgorithm:
                AppConfig.crypto
                    .derivationAlgorithm,

            hashAlgorithm:
                AppConfig.crypto
                    .hashAlgorithm,

            iterations:
                AppConfig.crypto.iterations,

            iv: this.arrayBufferToBase64(
                initializationVector
            ),

            ciphertext:
                this.arrayBufferToBase64(
                    encryptedData
                )
        };
    }

    async decryptObjectWithKey(
        encryptedPackage,
        cryptoKey
    ) {
        if (!(cryptoKey instanceof CryptoKey)) {
            throw new Error(
                "No se recibió una clave criptográfica válida para descifrar la bóveda."
            );
        }

        const initializationVector =
            this.base64ToUint8Array(
                encryptedPackage.iv
            );

        const encryptedData =
            this.base64ToUint8Array(
                encryptedPackage.ciphertext
            );

        try {
            const decryptedData =
                await crypto.subtle.decrypt(
                    {
                        name:
                            AppConfig.crypto
                                .algorithm,

                        iv: initializationVector
                    },
                    cryptoKey,
                    encryptedData
                );

            const serializedData =
                this.decoder.decode(
                    decryptedData
                );

            return JSON.parse(serializedData);
        } catch {
            throw new Error(
                "La contraseña maestra es incorrecta o la bóveda está dañada."
            );
        }
    }
}

