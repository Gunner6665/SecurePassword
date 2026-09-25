class SessionService {
    constructor() {
        this.cryptoKey = null;
        this.salt = null;
        this.vault = null;
        this.iterations = null;
        this.lastActivityAt = null;
    }

    openSession({
        cryptoKey,
        salt,
        vault,
        iterations
    }) {
        if (!(cryptoKey instanceof CryptoKey)) {
            console.error(
                "Clave recibida al abrir la sesión:",
                cryptoKey
            );

            throw new Error(
                "No se puede abrir la sesión porque la clave criptográfica no es válida."
            );
        }

        if (
            !(salt instanceof Uint8Array) &&
            !(salt instanceof ArrayBuffer)
        ) {
            throw new Error(
                "No se puede abrir la sesión porque la sal criptográfica no es válida."
            );
        }

        if (
            !vault ||
            typeof vault !== "object"
        ) {
            throw new Error(
                "No se puede abrir la sesión porque la bóveda no es válida."
            );
        }

        this.cryptoKey = cryptoKey;
        this.salt = salt;
        this.vault = vault;

        this.iterations =
            Number(iterations) || null;

        this.lastActivityAt = Date.now();
    }

    isUnlocked() {
        return (
            this.cryptoKey instanceof CryptoKey &&
            Boolean(this.salt) &&
            Boolean(this.vault)
        );
    }

    getKey() {
        this.ensureUnlocked();

        if (
            !(this.cryptoKey instanceof CryptoKey)
        ) {
            throw new Error(
                "La clave de la sesión dejó de ser válida."
            );
        }

        return this.cryptoKey;
    }

    getSalt() {
        this.ensureUnlocked();
        return this.salt;
    }

    getVault() {
        this.ensureUnlocked();
        return this.vault;
    }

    getIterations() {
        this.ensureUnlocked();
        return this.iterations;
    }

    updateVault(vault) {
        this.ensureUnlocked();

        if (
            !vault ||
            typeof vault !== "object"
        ) {
            throw new Error(
                "No es posible actualizar la sesión con una bóveda inválida."
            );
        }

        this.vault = vault;
        this.registerActivity();
    }

    registerActivity() {
        if (this.isUnlocked()) {
            this.lastActivityAt = Date.now();
        }
    }

    getLastActivityAt() {
        return this.lastActivityAt;
    }

    lock() {
        this.cryptoKey = null;
        this.salt = null;
        this.vault = null;
        this.iterations = null;
        this.lastActivityAt = null;
    }

    ensureUnlocked() {
        if (!this.isUnlocked()) {
            throw new Error(
                "La bóveda está bloqueada. Vuelve a ingresar la contraseña maestra."
            );
        }
    }
}

export const sessionService =
    new SessionService();