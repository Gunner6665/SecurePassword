import { AppConfig } from "./config.js";
import { DatabaseService } from "./database-service.js";
import { CryptoService } from "./crypto-service.js";
import { sessionService } from "./session-service.js";
import { dashboardController } from "./dashboard-controller.js";
import { confirmationModalService } from "./confirmation-modal-service.js";

class AuthController {
    constructor() {
        this.databaseService = new DatabaseService();
        this.cryptoService = new CryptoService();

        this.isFirstRun = false;
        this.failedAttempts = 0;
        this.isProcessing = false;

        this.elements = {};
    }

    captureElements() {
        this.elements = {
            form: document.getElementById("loginForm"),
            pageTitle: document.getElementById("pageTitle"),
            pageDescription:
                document.getElementById("pageDescription"),
            masterPassword:
                document.getElementById("masterPassword"),
            confirmPassword:
                document.getElementById("confirmPassword"),
            confirmPasswordGroup:
                document.getElementById(
                    "confirmPasswordGroup"
                ),
            passwordHelp:
                document.getElementById("passwordHelp"),
            togglePasswordButton:
                document.getElementById(
                    "togglePasswordButton"
                ),
            submitButton:
                document.getElementById("submitButton"),
            buttonText:
                document.getElementById("buttonText"),
            buttonIcon:
                document.getElementById("buttonIcon"),
            messageBox:
                document.getElementById("messageBox")
        };
    }

    async initialize() {
        this.captureElements();
        this.attachEvents();
        confirmationModalService.initialize();
        dashboardController.initialize();

        try {
            await this.databaseService.open();
            await this.detectApplicationState();
        } catch (error) {
            this.showMessage(
                error.message ||
                "No fue posible iniciar la aplicación.",
                "error"
            );

            this.elements.submitButton.disabled = true;
        }
    }

    attachEvents() {
        this.elements.form.addEventListener(
            "submit",
            (event) => this.handleSubmit(event)
        );

        this.elements.togglePasswordButton.addEventListener(
            "click",
            () => this.togglePasswordVisibility()
        );

        this.elements.masterPassword.addEventListener(
            "input",
            () => this.hideMessage()
        );

        this.elements.confirmPassword.addEventListener(
            "input",
            () => this.hideMessage()
        );

        document.addEventListener(
            "vault:locked",
            () => {
                this.isFirstRun = false;
                this.configureLoginInterface();
                this.clearPasswordFields();
                this.hideMessage();
            }
        );
    }

    async detectApplicationState() {
        const securityConfiguration =
            await this.databaseService.get(
                AppConfig.database.stores.security,
                AppConfig.records.securityConfig
            );

        const encryptedVault =
            await this.databaseService.get(
                AppConfig.database.stores.vault,
                AppConfig.records.encryptedVault
            );

        this.isFirstRun = !securityConfiguration || !encryptedVault;

        if (this.isFirstRun) {
            this.configureFirstRunInterface();
        } else {
            this.configureLoginInterface();
        }
    }

    configureFirstRunInterface() {
        this.elements.pageTitle.textContent =
            "Crear bóveda segura";

        this.elements.pageDescription.textContent =
            "Define la contraseña maestra que protegerá todas tus cuentas.";

        this.elements.confirmPasswordGroup.classList.remove(
            "hidden"
        );

        this.elements.confirmPassword.required = true;

        this.elements.masterPassword.autocomplete =
            "new-password";

        this.elements.passwordHelp.textContent =
            "Mínimo 12 caracteres. Esta contraseña no se podrá recuperar.";

        this.elements.buttonText.textContent =
            "Crear bóveda";

        this.elements.buttonIcon.textContent = "🔐";
    }

    configureLoginInterface() {
        this.elements.pageTitle.textContent =
            "Desbloquear bóveda";

        this.elements.pageDescription.textContent =
            "Ingresa tu contraseña maestra para acceder a tus cuentas.";

        this.elements.confirmPasswordGroup.classList.add(
            "hidden"
        );

        this.elements.confirmPassword.required = false;

        this.elements.masterPassword.autocomplete =
            "current-password";

        this.elements.passwordHelp.textContent =
            "La contraseña maestra nunca se almacena en el dispositivo.";

        this.elements.buttonText.textContent =
            "Desbloquear bóveda";

        this.elements.buttonIcon.textContent = "🔓";
    }

    async handleSubmit(event) {
        event.preventDefault();

        if (this.isProcessing) {
            return;
        }

        const masterPassword =
            this.elements.masterPassword.value;

        if (!this.validateBasicPassword(masterPassword)) {
            return;
        }

        this.setProcessingState(true);

        try {
            if (this.isFirstRun) {
                await this.createVault(masterPassword);
            } else {
                await this.unlockVault(masterPassword);
            }
        } catch (error) {
            await this.handleAuthenticationError(error);
        } finally {
            this.setProcessingState(false);
        }
    }

    validateBasicPassword(masterPassword) {
        if (!masterPassword) {
            this.showMessage(
                "Debes ingresar la contraseña maestra.",
                "error"
            );

            return false;
        }

        if (
            masterPassword.length <
            AppConfig.security.minimumPasswordLength
        ) {
            this.showMessage(
                `La contraseña debe tener al menos ${AppConfig.security.minimumPasswordLength
                } caracteres.`,
                "error"
            );

            return false;
        }

        if (
            this.isFirstRun &&
            masterPassword !==
            this.elements.confirmPassword.value
        ) {
            this.showMessage(
                "Las contraseñas ingresadas no coinciden.",
                "error"
            );

            return false;
        }

        return true;
    }

    async createVault(masterPassword) {
        const currentDate =
            new Date().toISOString();

        const initialVault = {
            formatVersion: 1,
            createdAt: currentDate,
            updatedAt: currentDate,
            entries: []
        };

        const encryptedPackage =
            await this.cryptoService.encryptObject(
                initialVault,
                masterPassword
            );

        const securityConfiguration = {
            id:
                AppConfig.records
                    .securityConfig,

            initialized: true,
            formatVersion: 1,

            iterations:
                AppConfig.crypto.iterations,

            createdAt: currentDate
        };

        const vaultRecord = {
            id:
                AppConfig.records
                    .encryptedVault,

            payload: encryptedPackage,
            updatedAt: currentDate
        };

        await this.databaseService.put(
            AppConfig.database.stores.security,
            securityConfiguration
        );

        await this.databaseService.put(
            AppConfig.database.stores.vault,
            vaultRecord
        );

        const unlockedResult =
            await this.cryptoService.decryptObject(
                encryptedPackage,
                masterPassword
            );

        sessionService.openSession({
            cryptoKey:
                unlockedResult.cryptoKey,

            salt:
                unlockedResult.salt,

            vault:
                unlockedResult.vault,

            iterations:
                unlockedResult.iterations
        });

        this.isFirstRun = false;
        this.configureLoginInterface();

        this.clearPasswordFields();

        dashboardController.showDashboard();
        dashboardController.render();
    }

    async unlockVault(masterPassword) {
        const vaultRecord =
            await this.databaseService.get(
                AppConfig.database.stores.vault,
                AppConfig.records.encryptedVault
            );

        if (!vaultRecord?.payload) {
            throw new Error(
                "No se encontró una bóveda válida en este dispositivo."
            );
        }

        const unlockedResult =
            await this.cryptoService.decryptObject(
                vaultRecord.payload,
                masterPassword
            );

        sessionService.openSession({
            cryptoKey:
                unlockedResult.cryptoKey,

            salt:
                unlockedResult.salt,

            vault:
                unlockedResult.vault,

            iterations:
                unlockedResult.iterations
        });

        this.isFirstRun = false;
        this.configureLoginInterface();
        this.failedAttempts = 0;

        this.clearPasswordFields();

        dashboardController.showDashboard();
        dashboardController.render();
    }

    async handleAuthenticationError(error) {
        this.failedAttempts++;

        this.elements.masterPassword.value = "";
        this.elements.masterPassword.focus();

        await this.showModalMessage({
            title: "No se pudo continuar",
            message:
                error.message ||
                "No fue posible desbloquear la bóveda.",
            icon: "⚠️",
            variant: "danger",
            acceptText: "Aceptar"
        });

        if (
            this.failedAttempts >=
            AppConfig.security.maximumAttemptsBeforeDelay
        ) {
            await this.applyAttemptDelay();
        }
    }

    async applyAttemptDelay() {
        const excessAttempts =
            this.failedAttempts -
            AppConfig.security.maximumAttemptsBeforeDelay;

        const delay =
            AppConfig.security.initialDelayMilliseconds *
            Math.pow(2, Math.max(0, excessAttempts));

        const limitedDelay = Math.min(delay, 60000);
        const seconds = Math.ceil(limitedDelay / 1000);

        this.showMessage(
            `Demasiados intentos. Espera ${seconds} segundos antes de continuar.`,
            "warning"
        );

        this.elements.submitButton.disabled = true;
        this.elements.masterPassword.disabled = true;

        await new Promise((resolve) => {
            window.setTimeout(resolve, limitedDelay);
        });

        this.elements.submitButton.disabled = false;
        this.elements.masterPassword.disabled = false;
        this.elements.masterPassword.focus();

        this.hideMessage();
    }

    togglePasswordVisibility() {
        const passwordInput =
            this.elements.masterPassword;

        const isPasswordVisible =
            passwordInput.type === "text";

        passwordInput.type =
            isPasswordVisible ? "password" : "text";

        this.elements.confirmPassword.type =
            isPasswordVisible ? "password" : "text";

        this.elements.togglePasswordButton.textContent =
            isPasswordVisible ? "👁️" : "🙈";

        this.elements.togglePasswordButton.setAttribute(
            "aria-label",
            isPasswordVisible
                ? "Mostrar contraseña"
                : "Ocultar contraseña"
        );

        this.elements.togglePasswordButton.setAttribute(
            "aria-pressed",
            String(!isPasswordVisible)
        );
    }

    setProcessingState(isProcessing) {
        this.isProcessing = isProcessing;

        this.elements.submitButton.disabled =
            isProcessing;

        this.elements.masterPassword.disabled =
            isProcessing;

        this.elements.confirmPassword.disabled =
            isProcessing;

        if (isProcessing) {
            this.elements.buttonText.textContent =
                this.isFirstRun
                    ? "Creando bóveda..."
                    : "Verificando...";
        } else {
            this.elements.buttonText.textContent =
                this.isFirstRun
                    ? "Crear bóveda"
                    : "Desbloquear bóveda";
        }
    }

    async showModalMessage({
        title,
        message,
        detail = "",
        icon = "ℹ️",
        variant = "info",
        acceptText = "Aceptar",
        cancelText = "Cerrar"
    }) {
        await confirmationModalService.confirm({
            title,
            message,
            detail,
            icon,
            variant,
            acceptText,
            cancelText
        });
    }

    showMessage(message, type) {
        const configByType = {
            success: {
                title: "Correcto",
                icon: "✅",
                variant: "success"
            },
            warning: {
                title: "Atención",
                icon: "⚠️",
                variant: "warning"
            },
            error: {
                title: "Error",
                icon: "❌",
                variant: "danger"
            }
        };

        const config =
            configByType[type] || {
                title: "Información",
                icon: "ℹ️",
                variant: "info"
            };

        confirmationModalService.confirm({
            title: config.title,
            message,
            icon: config.icon,
            variant: config.variant,
            acceptText: "Aceptar",
            cancelText: "Cerrar"
        });
    }

    hideMessage() {
        confirmationModalService.forceClose();
    }

    clearPasswordFields() {
        this.elements.masterPassword.value = "";
        this.elements.confirmPassword.value = "";
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const authController = new AuthController();
    await authController.initialize();
});
