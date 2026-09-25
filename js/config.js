export const AppConfig = Object.freeze({
    database: {
        name: "PasswordVaultDatabase",
        version: 1,
        stores: {
            security: "security",
            vault: "vault"
        }
    },

    crypto: {
        algorithm: "AES-GCM",
        keyLength: 256,
        derivationAlgorithm: "PBKDF2",
        hashAlgorithm: "SHA-256",
        iterations: 600000,
        saltLength: 16,
        ivLength: 12
    },

    security: {
        minimumPasswordLength: 12,
        maximumAttemptsBeforeDelay: 5,
        initialDelayMilliseconds: 5000
    },

    records: {
        securityConfig: "security-config",
        encryptedVault: "encrypted-vault"
    },

});
