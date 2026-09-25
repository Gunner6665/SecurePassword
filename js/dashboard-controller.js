import { sessionService } from "./session-service.js";
import { vaultService } from "./vault-service.js";
import { identifierFormController } from "./identifier-form-controller.js";
import { identifierDetailController } from "./identifier-detail-controller.js";
import { recordFormController } from "./record-form-controller.js";
import { confirmationModalService } from "./confirmation-modal-service.js";

class DashboardController {
    constructor() {
        this.elements = {};
        this.sortOrder = "ascending";
        this.searchText = "";

        this.inactivityTimeout = null;
        this.inactivityLimitMilliseconds = 5 * 60 * 1000;

        this.activityEvents = [
            "click",
            "touchstart",
            "pointerdown",
            "keydown",
            "scroll"
        ];
    }

    initialize() {
        this.captureElements();
        this.attachEvents();
        identifierFormController.initialize();
        identifierDetailController.initialize();

        if (!sessionService.isUnlocked()) {
            this.elements.authenticationView.classList.remove("hidden");
            this.elements.dashboardView.classList.add("hidden");
            return;
        }

        this.startActivityMonitoring();
        this.render();
    }

    captureElements() {
        this.elements = {
            authenticationView:
                document.getElementById("authenticationView"),

            dashboardView:
                document.getElementById("dashboardView"),

            menuButton:
                document.getElementById("menuButton"),

            applicationMenu:
                document.getElementById("applicationMenu"),

            vaultSearch:
                document.getElementById("vaultSearch"),

            vaultList:
                document.getElementById("vaultList"),

            emptyVaultState:
                document.getElementById("emptyVaultState"),

            noResultsState:
                document.getElementById("noResultsState"),

            identifierCount:
                document.getElementById("identifierCount"),

            accountCount:
                document.getElementById("accountCount"),

            sortButton:
                document.getElementById("sortButton"),

            addIdentifierButton:
                document.getElementById("addIdentifierButton"),

            headerAddIdentifierButton:
                document.getElementById("headerAddIdentifierButton"),

            emptyStateAddButton:
                document.getElementById("emptyStateAddButton"),

            exportButton:
                document.getElementById("exportButton"),

            importButton:
                document.getElementById("importButton"),

            lockButton:
                document.getElementById("lockButton")
        };
    }

    attachEvents() {
        this.importInput = document.createElement("input");
        this.importInput.type = "file";
        this.importInput.accept = "application/json,.json";
        this.importInput.hidden = true;
        this.importInput.addEventListener(
            "change",
            (event) => this.handleImportSelection(event)
        );
        document.body.appendChild(this.importInput);

        this.elements.menuButton.addEventListener(
            "click",
            () => this.toggleMenu()
        );

        this.elements.vaultSearch.addEventListener(
            "input",
            (event) => {
                this.searchText = event.target.value;
                this.renderIdentifiers();
            }
        );

        this.elements.sortButton.addEventListener(
            "click",
            () => this.toggleSortOrder()
        );

        const recordChangeEvents = [
            "record:saved",
            "record:updated",
            "record:deleted"
        ];

        for (const eventName of recordChangeEvents) {
            document.addEventListener(
                eventName,
                () => {
                    if (!sessionService.isUnlocked()) {
                        return;
                    }

                    this.renderSummary();
                    this.renderIdentifiers();
                }
            );
        }

        const addIdentifierButtons = [
            this.elements.addIdentifierButton,
            this.elements.headerAddIdentifierButton,
            this.elements.emptyStateAddButton
        ].filter(Boolean);

        for (const button of addIdentifierButtons) {
            button.addEventListener(
                "click",
                () => this.requestAddIdentifier()
            );
        }

        this.elements.lockButton.addEventListener(
            "click",
            () => this.lockVault()
        );

        this.elements.exportButton.addEventListener(
            "click",
            async () => {
                this.closeMenu();

                try {
                    await this.exportVaultBackup();
                } catch (error) {
                    await this.showInfoModal({
                        title: "No se pudo exportar",
                        message:
                            error.message ||
                            "No fue posible exportar la bóveda.",
                        icon: "⚠️",
                        variant: "warning",
                        acceptText: "Aceptar",
                        cancelText: "Cerrar"
                    });
                }
            }
        );

        this.elements.importButton.addEventListener(
            "click",
            async () => {
                this.closeMenu();

                if (!sessionService.isUnlocked()) {
                    await this.showInfoModal({
                        title: "Bóveda bloqueada",
                        message:
                            "La bóveda está bloqueada. Vuelve a desbloquearla antes de importar un respaldo.",
                        icon: "🔒",
                        variant: "warning",
                        acceptText: "Aceptar",
                        cancelText: "Cerrar"
                    });
                    return;
                }

                this.importInput.value = "";
                this.importInput.click();
            }
        );

        document.addEventListener(
            "identifier:saved",
            () => {
                this.searchText = "";
                this.elements.vaultSearch.value = "";

                this.renderSummary();
                this.renderIdentifiers();
            }
        );

        document.addEventListener(
            "identifier:updated",
            () => {
                this.searchText = "";
                this.elements.vaultSearch.value = "";

                this.renderSummary();
                this.renderIdentifiers();
            }
        );

        document.addEventListener(
            "identifier:deleted",
            () => {
                this.searchText = "";
                this.elements.vaultSearch.value = "";

                this.renderSummary();
                this.renderIdentifiers();
            }
        );

        document.addEventListener("click", (event) => {
            const clickedInsideMenu =
                this.elements.applicationMenu.contains(
                    event.target
                );

            const clickedMenuButton =
                this.elements.menuButton.contains(
                    event.target
                );

            if (!clickedInsideMenu && !clickedMenuButton) {
                this.closeMenu();
            }
        });
    }

    showDashboard() {
        if (!sessionService.isUnlocked()) {
            throw new Error(
                "No puede mostrarse el panel con la bóveda bloqueada."
            );
        }

        this.elements.authenticationView.classList.add(
            "hidden"
        );

        this.elements.dashboardView.classList.remove(
            "hidden"
        );

        this.elements.addIdentifierButton.classList.remove(
            "hidden"
        );

        this.elements.headerAddIdentifierButton.classList.remove(
            "hidden"
        );

        document.title = "Mi Bóveda | Contraseñas";
    }

    async exportVaultBackup() {
        const backup = await vaultService.exportVaultBackup();

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            {
                type: "application/json"
            }
        );

        const downloadUrl =
            URL.createObjectURL(blob);

        const anchor = document.createElement("a");
        anchor.href = downloadUrl;
        anchor.download = `mi-boveda-respaldo-${new Date()
            .toISOString()
            .replace(/[:.]/g, "-")}.json`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(downloadUrl);
    }

    async handleImportSelection(event) {
        const [file] = event.target.files || [];

        if (!file) {
            return;
        }

        const masterPassword = await confirmationModalService.prompt({
            title: "Importar respaldo",
            message: "Ingresa la contraseña maestra del respaldo para importarlo.",
            icon: "🔐",
            variant: "warning",
            acceptText: "Importar",
            cancelText: "Cancelar",
            label: "Contraseña maestra",
            placeholder: "Escribe la contraseña del respaldo",
            defaultValue: "",
            inputType: "password"
        });

        if (masterPassword === null) {
            this.importInput.value = "";
            return;
        }

        try {
            const fileContent = await file.text();
            const parsedBackup = JSON.parse(fileContent);

            await vaultService.importVaultBackup(
                parsedBackup,
                masterPassword
            );

            this.renderSummary();
            this.renderIdentifiers();

            document.dispatchEvent(
                new CustomEvent("vault:imported")
            );

            await this.showInfoModal({
                title: "Respaldo importado",
                message:
                    "La copia de seguridad se importó correctamente.",
                icon: "✅",
                variant: "success",
                acceptText: "Aceptar",
                cancelText: "Cerrar"
            });
        } catch (error) {
            await this.showInfoModal({
                title: "No se pudo importar",
                message:
                    error.message ||
                    "No fue posible importar la copia de seguridad.",
                icon: "⚠️",
                variant: "danger",
                acceptText: "Aceptar",
                cancelText: "Cerrar"
            });
        } finally {
            this.importInput.value = "";
        }
    }

    render() {
        this.renderSummary();
        this.renderIdentifiers();
    }

    renderSummary() {
        const identifiers =
            vaultService.getIdentifiers();

        this.elements.identifierCount.textContent =
            identifiers.length;

        this.elements.accountCount.textContent =
            vaultService.countAccounts();
    }

    renderIdentifiers() {
        const identifiers =
            vaultService.searchIdentifiers(
                this.searchText
            );

        const orderedIdentifiers = this.sortIdentifiers(
            identifiers
        );

        this.elements.vaultList.replaceChildren();

        const vaultIsEmpty =
            vaultService.getIdentifiers().length === 0;

        const searchHasNoResults =
            !vaultIsEmpty &&
            orderedIdentifiers.length === 0;

        this.elements.emptyVaultState.classList.toggle(
            "hidden",
            !vaultIsEmpty
        );

        this.elements.noResultsState.classList.toggle(
            "hidden",
            !searchHasNoResults
        );

        this.elements.vaultList.classList.toggle(
            "hidden",
            vaultIsEmpty || searchHasNoResults
        );

        for (const identifier of orderedIdentifiers) {
            this.elements.vaultList.append(
                this.createIdentifierCard(identifier)
            );
        }
    }

    sortIdentifiers(identifiers) {
        return [...identifiers].sort(
            (firstIdentifier, secondIdentifier) => {
                const comparison =
                    firstIdentifier.title.localeCompare(
                        secondIdentifier.title,
                        "es",
                        {
                            sensitivity: "base"
                        }
                    );

                return this.sortOrder === "ascending"
                    ? comparison
                    : -comparison;
            }
        );
    }

    createIdentifierCard(identifier) {
        const card = document.createElement("button");

        card.type = "button";
        card.className = "vault-card";
        card.dataset.identifierId = identifier.id;

        const avatar = document.createElement("div");
        avatar.className = "vault-card__avatar";
        avatar.style.setProperty(
            "--avatar-color",
            identifier.avatarColor || "#4f8cff"
        );

        if (identifier.image) {
            const image = document.createElement("img");

            image.src = identifier.image;
            image.alt = "";

            avatar.append(image);
        } else {
            avatar.textContent = this.getInitials(
                identifier.title
            );
        }

        const information = document.createElement("div");
        information.className = "vault-card__information";

        const title = document.createElement("p");
        title.className = "vault-card__title";
        title.textContent = identifier.title;

        const detail = document.createElement("p");
        detail.className = "vault-card__detail";

        const accountQuantity =
            Array.isArray(identifier.accounts)
                ? identifier.accounts.length
                : 0;

        const accountText =
            accountQuantity === 1
                ? "1 cuenta"
                : `${accountQuantity} cuentas`;

        detail.textContent = identifier.label
            ? `${identifier.label} · ${accountText}`
            : accountText;


        information.append(title, detail);

        const arrow = document.createElement("span");
        arrow.className = "vault-card__arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "›";

        card.append(avatar, information, arrow);

        card.addEventListener("click", () => {
            this.openIdentifier(identifier.id);
        });

        return card;
    }

    getInitials(title = "") {
        const words = title
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (words.length === 0) {
            return "?";
        }

        return words
            .slice(0, 2)
            .map((word) => word.charAt(0).toUpperCase())
            .join("");
    }

    toggleSortOrder() {
        this.sortOrder =
            this.sortOrder === "ascending"
                ? "descending"
                : "ascending";

        this.elements.sortButton.dataset.order =
            this.sortOrder;

        this.elements.sortButton.textContent =
            this.sortOrder === "ascending"
                ? "A-Z"
                : "Z-A";

        this.renderIdentifiers();
    }

    toggleMenu() {
        const menuIsHidden =
            this.elements.applicationMenu.classList.toggle(
                "hidden"
            );

        this.elements.menuButton.setAttribute(
            "aria-expanded",
            String(!menuIsHidden)
        );
    }

    closeMenu() {
        this.elements.applicationMenu.classList.add(
            "hidden"
        );

        this.elements.menuButton.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    async requestAddIdentifier() {
        this.closeMenu();

        if (!sessionService.isUnlocked()) {
            await this.showInfoModal({
                title: "Bóveda bloqueada",
                message:
                    "La bóveda está bloqueada. Vuelve a ingresar la contraseña maestra.",
                icon: "🔒",
                variant: "warning",
                acceptText: "Aceptar",
                cancelText: "Cerrar"
            });

            return;
        }

        try {
            identifierFormController.open();
        } catch (error) {
            await this.showInfoModal({
                title: "No se pudo abrir",
                message:
                    error.message ||
                    "No fue posible abrir el formulario para agregar el identificador.",
                icon: "⚠️",
                variant: "warning",
                acceptText: "Aceptar",
                cancelText: "Cerrar"
            });
        }
    }

    async openIdentifier(identifierId) {
        try {
            identifierDetailController.open(
                identifierId
            );
        } catch (error) {
            await this.showInfoModal({
                title: "No se pudo abrir",
                message:
                    error.message ||
                    "No fue posible abrir el identificador.",
                icon: "⚠️",
                variant: "warning",
                acceptText: "Aceptar",
                cancelText: "Cerrar"
            });
        }
    }

    async showInfoModal({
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

    startActivityMonitoring() {
        for (const eventName of this.activityEvents) {
            document.addEventListener(
                eventName,
                () => this.registerActivity(),
                {
                    passive: true
                }
            );
        }

        this.registerActivity();
    }

    registerActivity() {
        if (!sessionService.isUnlocked()) {
            return;
        }

        sessionService.registerActivity();

        window.clearTimeout(this.inactivityTimeout);

        this.inactivityTimeout = window.setTimeout(
            () => this.lockVault(),
            this.inactivityLimitMilliseconds
        );
    }

    lockVault() {
        window.clearTimeout(this.inactivityTimeout);
        identifierFormController.forceClose();
        identifierDetailController.forceClose();
        recordFormController.forceClose();

        document.dispatchEvent(
            new CustomEvent("vault:locked")
        );

        sessionService.lock();

        this.closeMenu();

        this.elements.dashboardView.classList.add(
            "hidden"
        );

        this.elements.authenticationView.classList.remove(
            "hidden"
        );

        const passwordInput =
            document.getElementById("masterPassword");

        const confirmPassword =
            document.getElementById("confirmPassword");

        passwordInput.value = "";
        confirmPassword.value = "";

        document.title = "Mi Bóveda | Acceso seguro";

        passwordInput.focus();
    }
}

export const dashboardController =
    new DashboardController();