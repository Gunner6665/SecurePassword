import { sessionService } from "./session-service.js";
import { vaultService } from "./vault-service.js";
import { recordFormController } from "./record-form-controller.js";
import { identifierFormController } from "./identifier-form-controller.js";
import { confirmationModalService } from "./confirmation-modal-service.js";

class IdentifierDetailController {
    constructor() {
        this.elements = {};

        this.currentIdentifierId = null;
        this.searchText = "";
        this.recordType = "all";
        this.sortOrder = "ascending";

        this.toastTimeout = null;
        this.returnFocusElement = null;

        this.recordTypes = {
            login: {
                label: "Acceso",
                icon: "👤"
            },

            card: {
                label: "Tarjeta",
                icon: "💳"
            },

            "bank-account": {
                label: "Cuenta bancaria",
                icon: "🏦"
            },

            "secure-note": {
                label: "Nota protegida",
                icon: "📝"
            }
        };
    }

    initialize() {
        this.captureElements();
        this.attachEvents();
        recordFormController.initialize();
    }

    captureElements() {
        this.elements = {
            authenticationView:
                document.getElementById(
                    "authenticationView"
                ),

            dashboardView:
                document.getElementById(
                    "dashboardView"
                ),

            detailView:
                document.getElementById(
                    "identifierDetailView"
                ),

            backButton:
                document.getElementById(
                    "backToDashboardButton"
                ),

            headerTitle:
                document.getElementById(
                    "detailHeaderTitle"
                ),

            detailMenuButton:
                document.getElementById(
                    "detailMenuButton"
                ),

            detailMenu:
                document.getElementById(
                    "identifierDetailMenu"
                ),

            editIdentifierButton:
                document.getElementById(
                    "editIdentifierButton"
                ),

            openWebsiteButton:
                document.getElementById(
                    "openIdentifierWebsiteButton"
                ),

            deleteIdentifierButton:
                document.getElementById(
                    "deleteIdentifierButton"
                ),

            avatar:
                document.getElementById(
                    "detailIdentifierAvatar"
                ),

            avatarInitials:
                document.getElementById(
                    "detailIdentifierInitials"
                ),

            avatarImage:
                document.getElementById(
                    "detailIdentifierImage"
                ),

            title:
                document.getElementById(
                    "detailIdentifierTitle"
                ),

            label:
                document.getElementById(
                    "detailIdentifierLabel"
                ),

            websiteButton:
                document.getElementById(
                    "detailIdentifierWebsite"
                ),

            websiteText:
                document.getElementById(
                    "detailIdentifierWebsiteText"
                ),

            notesContainer:
                document.getElementById(
                    "detailIdentifierNotesContainer"
                ),

            notes:
                document.getElementById(
                    "detailIdentifierNotes"
                ),

            recordCount:
                document.getElementById(
                    "detailRecordCount"
                ),

            recordSearch:
                document.getElementById(
                    "recordSearch"
                ),

            recordTypeFilter:
                document.getElementById(
                    "recordTypeFilter"
                ),

            recordSortButton:
                document.getElementById(
                    "recordSortButton"
                ),

            recordList:
                document.getElementById(
                    "identifierRecordList"
                ),

            emptyState:
                document.getElementById(
                    "emptyRecordState"
                ),

            noResultsState:
                document.getElementById(
                    "noRecordResultsState"
                ),

            addPrimaryButton:
                document.getElementById(
                    "addRecordPrimaryButton"
                ),

            addFloatingButton:
                document.getElementById(
                    "addRecordFloatingButton"
                ),

            emptyStateAddButton:
                document.getElementById(
                    "emptyStateAddRecordButton"
                ),

            typeSelector:
                document.getElementById(
                    "recordTypeSelector"
                ),

            typeSelectorIdentifierName:
                document.getElementById(
                    "recordTypeIdentifierName"
                ),

            closeTypeSelectorButton:
                document.getElementById(
                    "closeRecordTypeSelectorButton"
                ),

            cancelTypeSelectorButton:
                document.getElementById(
                    "cancelRecordTypeSelectorButton"
                ),

            typeOptions:
                document.querySelectorAll(
                    ".record-type-option"
                ),

            toast:
                document.getElementById(
                    "applicationToast"
                ),

            toastIcon:
                document.getElementById(
                    "applicationToastIcon"
                ),

            toastTitle:
                document.getElementById(
                    "applicationToastTitle"
                ),

            toastMessage:
                document.getElementById(
                    "applicationToastMessage"
                )
        };
    }

    attachEvents() {
        this.elements.backButton.addEventListener(
            "click",
            () => this.close()
        );

        this.elements.detailMenuButton.addEventListener(
            "click",
            () => this.toggleDetailMenu()
        );

        this.elements.recordSearch.addEventListener(
            "input",
            (event) => {
                this.searchText = event.target.value;
                this.renderRecords();
            }
        );

        this.elements.recordTypeFilter.addEventListener(
            "change",
            (event) => {
                this.recordType = event.target.value;
                this.renderRecords();
            }
        );

        this.elements.recordSortButton.addEventListener(
            "click",
            () => this.toggleRecordSort()
        );

        const refreshRecordEvents = [
            "record:saved",
            "record:updated",
            "record:deleted"
        ];

        for (const eventName of refreshRecordEvents) {
            document.addEventListener(
                eventName,
                (event) => {
                    if (
                        event.detail.identifierId !==
                        this.currentIdentifierId
                    ) {
                        return;
                    }

                    this.searchText = "";
                    this.recordType = "all";

                    this.elements.recordSearch.value = "";
                    this.elements.recordTypeFilter.value =
                        "all";

                    this.renderIdentifier();
                    this.renderRecords();
                }
            );
        }

        const addButtons = [
            this.elements.addPrimaryButton,
            this.elements.addFloatingButton,
            this.elements.emptyStateAddButton
        ];

        for (const button of addButtons) {
            button.addEventListener(
                "click",
                () => this.openRecordTypeSelector()
            );
        }

        this.elements.closeTypeSelectorButton
            .addEventListener(
                "click",
                () => this.closeRecordTypeSelector()
            );

        this.elements.cancelTypeSelectorButton
            .addEventListener(
                "click",
                () => this.closeRecordTypeSelector()
            );

        this.elements.typeSelector.addEventListener(
            "click",
            (event) => {
                if (
                    event.target ===
                    this.elements.typeSelector
                ) {
                    this.closeRecordTypeSelector();
                }
            }
        );

        for (const option of this.elements.typeOptions) {
            option.addEventListener(
                "click",
                () => {
                    this.selectRecordType(
                        option.dataset.recordType
                    );
                }
            );
        }

        this.elements.websiteButton.addEventListener(
            "click",
            () => this.openCurrentWebsite()
        );

        this.elements.openWebsiteButton.addEventListener(
            "click",
            () => this.openCurrentWebsite()
        );

        this.elements.editIdentifierButton.addEventListener(
            "click",
            () => this.requestEditIdentifier()
        );

        this.elements.deleteIdentifierButton.addEventListener(
            "click",
            () => this.requestDeleteIdentifier()
        );

        document.addEventListener(
            "click",
            (event) => {
                const clickedInsideMenu =
                    this.elements.detailMenu.contains(
                        event.target
                    );

                const clickedMenuButton =
                    this.elements.detailMenuButton.contains(
                        event.target
                    );

                if (
                    !clickedInsideMenu &&
                    !clickedMenuButton
                ) {
                    this.closeDetailMenu();
                }
            }
        );

        document.addEventListener(
            "keydown",
            (event) => this.handleKeydown(event)
        );
    }

    open(identifierId) {
        if (!sessionService.isUnlocked()) {
            throw new Error(
                "Debes desbloquear la bóveda antes de abrir un identificador."
            );
        }

        const identifier =
            vaultService.getIdentifierById(
                identifierId
            );

        if (!identifier) {
            throw new Error(
                "No se encontró el identificador solicitado."
            );
        }

        this.returnFocusElement =
            document.activeElement;

        this.currentIdentifierId =
            identifier.id;

        this.searchText = "";
        this.recordType = "all";
        this.sortOrder = "ascending";

        this.elements.recordSearch.value = "";
        this.elements.recordTypeFilter.value = "all";
        this.elements.recordSortButton.textContent = "A-Z";
        this.elements.recordSortButton.dataset.order =
            "ascending";

        this.renderIdentifier();
        this.renderRecords();

        this.elements.dashboardView.classList.add(
            "hidden"
        );

        const addIdentifierButton =
            document.getElementById(
                "addIdentifierButton"
            );

        const headerAddIdentifierButton =
            document.getElementById(
                "headerAddIdentifierButton"
            );

        addIdentifierButton?.classList.add("hidden");
        headerAddIdentifierButton?.classList.add("hidden");

        this.elements.detailView.classList.remove(
            "hidden"
        );

        this.elements.addFloatingButton.classList.remove(
            "hidden"
        );

        document.title =
            `${identifier.title} | Mi Bóveda`;

        window.scrollTo({
            top: 0,
            behavior: "instant"
        });
    }

    close() {
        recordFormController.forceClose();
        this.closeRecordTypeSelector();
        this.closeDetailMenu();
        this.hideToast();

        this.elements.detailView.classList.add(
            "hidden"
        );

        this.elements.addFloatingButton.classList.add(
            "hidden"
        );

        if (sessionService.isUnlocked()) {
            this.elements.dashboardView.classList.remove(
                "hidden"
            );

            const addIdentifierButton =
                document.getElementById(
                    "addIdentifierButton"
                );

            const headerAddIdentifierButton =
                document.getElementById(
                    "headerAddIdentifierButton"
                );

            addIdentifierButton?.classList.remove(
                "hidden"
            );

            headerAddIdentifierButton?.classList.remove(
                "hidden"
            );
        }


        this.currentIdentifierId = null;
        this.searchText = "";
        this.recordType = "all";

        document.title =
            "Mi Bóveda | Contraseñas";

        if (
            this.returnFocusElement &&
            typeof this.returnFocusElement.focus ===
            "function"
        ) {
            this.returnFocusElement.focus();
        }

        this.returnFocusElement = null;
    }

    forceClose() {
        recordFormController.forceClose();
        this.closeRecordTypeSelector();
        this.closeDetailMenu();
        this.hideToast();

        this.elements.detailView.classList.add(
            "hidden"
        );

        this.elements.addFloatingButton.classList.add(
            "hidden"
        );

        this.currentIdentifierId = null;
        this.returnFocusElement = null;
    }

    getCurrentIdentifier() {
        if (!this.currentIdentifierId) {
            return null;
        }

        return vaultService.getIdentifierById(
            this.currentIdentifierId
        );
    }

    renderIdentifier() {
        const identifier =
            this.getCurrentIdentifier();

        if (!identifier) {
            this.close();
            return;
        }

        this.elements.headerTitle.textContent =
            identifier.title;

        this.elements.title.textContent =
            identifier.title;

        this.renderAvatar(identifier);
        this.renderLabel(identifier);
        this.renderWebsite(identifier);
        this.renderNotes(identifier);
        this.renderRecordCount(identifier);
    }

    renderAvatar(identifier) {
        this.elements.avatar.style.setProperty(
            "--detail-avatar-color",
            identifier.avatarColor || "#4f8cff"
        );

        if (identifier.image) {
            this.elements.avatarImage.src =
                identifier.image;

            this.elements.avatarImage.classList.remove(
                "hidden"
            );

            this.elements.avatarInitials.classList.add(
                "hidden"
            );

            return;
        }

        this.elements.avatarImage.src = "";

        this.elements.avatarImage.classList.add(
            "hidden"
        );

        this.elements.avatarInitials.classList.remove(
            "hidden"
        );

        this.elements.avatarInitials.textContent =
            this.getInitials(identifier.title);
    }

    renderLabel(identifier) {
        const label = identifier.label?.trim();

        this.elements.label.textContent =
            label || "";

        this.elements.label.classList.toggle(
            "hidden",
            !label
        );
    }

    renderWebsite(identifier) {
        const website = identifier.website?.trim();

        this.elements.websiteText.textContent =
            website || "";

        this.elements.websiteButton.classList.toggle(
            "hidden",
            !website
        );

        this.elements.openWebsiteButton.classList.toggle(
            "hidden",
            !website
        );
    }

    renderNotes(identifier) {
        const notes = identifier.notes?.trim();

        this.elements.notes.textContent =
            notes || "";

        this.elements.notesContainer.classList.toggle(
            "hidden",
            !notes
        );
    }

    renderRecordCount(identifier) {
        const records =
            Array.isArray(identifier.accounts)
                ? identifier.accounts
                : [];

        this.elements.recordCount.textContent =
            String(records.length);
    }

    renderRecords() {
        if (!this.currentIdentifierId) {
            return;
        }

        const identifier =
            this.getCurrentIdentifier();

        if (!identifier) {
            this.close();
            return;
        }

        const allRecords =
            vaultService.getRecordsByIdentifierId(
                this.currentIdentifierId
            );

        const matchingRecords =
            vaultService.searchIdentifierRecords(
                this.currentIdentifierId,
                this.searchText,
                this.recordType
            );

        const orderedRecords =
            this.sortRecords(matchingRecords);

        this.elements.recordList.replaceChildren();

        const hasNoRecords =
            allRecords.length === 0;

        const hasNoResults =
            !hasNoRecords &&
            orderedRecords.length === 0;

        this.elements.emptyState.classList.toggle(
            "hidden",
            !hasNoRecords
        );

        this.elements.noResultsState.classList.toggle(
            "hidden",
            !hasNoResults
        );

        this.elements.recordList.classList.toggle(
            "hidden",
            hasNoRecords || hasNoResults
        );

        this.elements.addFloatingButton.classList.toggle(
            "hidden",
            hasNoRecords
        );

        for (const record of orderedRecords) {
            this.elements.recordList.append(
                this.createRecordCard(record)
            );
        }

        this.renderRecordCount(identifier);
    }

    sortRecords(records) {
        return [...records].sort(
            (firstRecord, secondRecord) => {
                const firstName =
                    firstRecord.name ||
                    firstRecord.label ||
                    "Sin nombre";

                const secondName =
                    secondRecord.name ||
                    secondRecord.label ||
                    "Sin nombre";

                const comparison =
                    firstName.localeCompare(
                        secondName,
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

    createRecordCard(record) {
        const typeConfiguration =
            this.recordTypes[record.type] ||
            {
                label: "Registro",
                icon: "🔐"
            };

        const card =
            document.createElement("button");

        card.type = "button";
        card.className = "record-card";
        card.dataset.recordId = record.id;
        card.dataset.recordType =
            record.type || "unknown";

        const icon =
            document.createElement("span");

        icon.className = "record-card__icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent =
            typeConfiguration.icon;

        const information =
            document.createElement("div");

        information.className =
            "record-card__information";

        const type =
            document.createElement("p");

        type.className = "record-card__type";
        type.textContent =
            typeConfiguration.label;

        const name =
            document.createElement("p");

        name.className = "record-card__name";
        name.textContent =
            record.name ||
            record.label ||
            "Registro sin nombre";

        const detail =
            document.createElement("p");

        detail.className = "record-card__detail";
        detail.textContent =
            this.getMaskedRecordDetail(record);

        information.append(
            type,
            name,
            detail
        );

        const arrow =
            document.createElement("span");

        arrow.className = "record-card__arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "›";

        card.append(
            icon,
            information,
            arrow
        );

        card.addEventListener(
            "click",
            () => this.openRecord(record.id)
        );

        return card;
    }

    getMaskedRecordDetail(record) {
        switch (record.type) {
            case "login":
                return record.username
                    ? `Usuario: ${this.maskUsername(
                        record.username
                    )}`
                    : "Usuario y contraseña";

            case "card":
                return record.cardNumber
                    ? `Terminada en: •••• ${this.getLastCharacters(
                        record.cardNumber,
                        4
                    )
                    }`
                    : "Tarjeta protegida";

            case "bank-account":
                if (record.iban) {
                    return `IBAN: •••• ${this.getLastCharacters(
                        record.iban,
                        4
                    )
                        }`;
                }

                if (record.accountNumber) {
                    return `Cuenta: •••• ${this.getLastCharacters(
                        record.accountNumber,
                        4
                    )
                        }`;
                }

                return "Cuenta bancaria protegida";

            case "secure-note":
                return "Contenido protegido";

            default:
                return "Información protegida";
        }
    }

    maskUsername(username) {
        const value = String(username).trim();

        if (!value) {
            return "No definido";
        }

        if (value.includes("@")) {
            const [localPart, domain] =
                value.split("@");

            const visiblePart =
                localPart.slice(0, 2);

            return `${visiblePart}${"•".repeat(
                Math.max(
                    4,
                    localPart.length - 2
                )
            )}@${domain}`;
        }

        const visiblePart = value.slice(0, 2);

        return `${visiblePart}${"•".repeat(
            Math.max(4, value.length - 2)
        )}`;
    }

    getLastCharacters(value, quantity) {
        return String(value)
            .replace(/\s+/g, "")
            .slice(-quantity);
    }

    getInitials(title = "") {
        const words = String(title)
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (words.length === 0) {
            return "?";
        }

        return words
            .slice(0, 2)
            .map(
                (word) =>
                    word.charAt(0).toUpperCase()
            )
            .join("");
    }

    toggleRecordSort() {
        this.sortOrder =
            this.sortOrder === "ascending"
                ? "descending"
                : "ascending";

        this.elements.recordSortButton.dataset.order =
            this.sortOrder;

        this.elements.recordSortButton.textContent =
            this.sortOrder === "ascending"
                ? "A-Z"
                : "Z-A";

        this.renderRecords();
    }

    openRecordTypeSelector() {
        const identifier =
            this.getCurrentIdentifier();

        if (!identifier) {
            this.showToast(
                "Error",
                "No se encontró el identificador actual.",
                "⚠️"
            );

            return;
        }

        this.elements.typeSelectorIdentifierName
            .textContent = identifier.title;

        this.elements.typeSelector.classList.remove(
            "hidden"
        );

        document.body.classList.add("no-scroll");

        const firstOption =
            this.elements.typeOptions[0];

        window.setTimeout(
            () => firstOption?.focus(),
            50
        );
    }

    closeRecordTypeSelector() {
        this.elements.typeSelector.classList.add(
            "hidden"
        );

        document.body.classList.remove("no-scroll");
    }

    selectRecordType(recordType) {
        const configuration =
            this.recordTypes[recordType];

        if (!configuration) {
            return;
        }

        if (!this.currentIdentifierId) {
            this.showToast(
                "Error",
                "No se encontró el identificador actual.",
                "⚠️"
            );

            return;
        }

        this.closeRecordTypeSelector();

        try {
            recordFormController.open({
                identifierId:
                    this.currentIdentifierId,

                recordType
            });
        } catch (error) {
            this.showToast(
                "No fue posible abrir",
                error.message ||
                "Ocurrió un error al abrir el formulario.",
                "⚠️"
            );
        }
    }

    openRecord(recordId) {
        const record =
            vaultService.getRecordById(
                this.currentIdentifierId,
                recordId
            );

        if (!record) {
            this.showToast(
                "Registro no encontrado",
                "No fue posible localizar el registro.",
                "⚠️"
            );

            return;
        }

        try {
            recordFormController.open({
                identifierId:
                    this.currentIdentifierId,

                recordType:
                    record.type,

                recordId:
                    record.id,

                mode: "view"
            });
        } catch (error) {
            this.showToast(
                "No fue posible abrir",
                error.message ||
                "Ocurrió un error al abrir el registro.",
                "⚠️"
            );
        }
    }


    openCurrentWebsite() {
        const identifier =
            this.getCurrentIdentifier();

        if (!identifier?.website) {
            this.showToast(
                "Sin sitio web",
                "Este identificador no tiene un sitio web registrado.",
                "🌐"
            );

            return;
        }

        this.closeDetailMenu();

        /*
         * Abrir sitios externos será opcional. Esta acción
         * sí abandona temporalmente la aplicación, por lo
         * que no se ejecuta automáticamente en este módulo.
         */
        this.showToast(
            "Sitio web registrado",
            identifier.website,
            "🌐"
        );
    }

    requestEditIdentifier() {
        this.closeDetailMenu();

        try {
            identifierFormController.open({
                mode: "edit",
                identifierId: this.currentIdentifierId
            });
        } catch (error) {
            this.showToast(
                "No fue posible editar",
                error.message ||
                "Ocurrió un error al abrir el formulario de edición.",
                "⚠️"
            );
        }
    }

    async requestDeleteIdentifier() {
        const identifier =
            this.getCurrentIdentifier();

        if (!identifier) {
            return;
        }

        this.closeDetailMenu();

        const records =
            Array.isArray(identifier.accounts)
                ? identifier.accounts.length
                : 0;

        const warning =
            records > 0
                ? `El identificador contiene ${records} registro(s). Toda la información interna también será eliminada.`
                : "El identificador no contiene registros.";

        const shouldDelete =
            await confirmationModalService.confirm({
                title: "Eliminar identificador",
                message:
                    `¿Deseas eliminar "${identifier.title}"?`,
                detail:
                    `${warning}\n\nEsta acción no se puede deshacer.`,
                icon: "🗑️",
                variant: "danger",
                acceptText: "Sí, eliminar",
                cancelText: "Cancelar"
            });

        if (!shouldDelete) {
            return;
        }

        try {
            await vaultService.deleteIdentifier(
                identifier.id
            );

            document.dispatchEvent(
                new CustomEvent(
                    "identifier:deleted",
                    {
                        detail: {
                            identifierId:
                                identifier.id
                        }
                    }
                )
            );

            this.close();
        } catch (error) {
            this.showToast(
                "No fue posible eliminar",
                error.message ||
                "Ocurrió un error al eliminar el identificador.",
                "⚠️"
            );
        }
    }

    toggleDetailMenu() {
        const isHidden =
            this.elements.detailMenu.classList.toggle(
                "hidden"
            );

        this.elements.detailMenuButton.setAttribute(
            "aria-expanded",
            String(!isHidden)
        );
    }

    closeDetailMenu() {
        this.elements.detailMenu.classList.add(
            "hidden"
        );

        this.elements.detailMenuButton.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    showToast(title, message, icon = "ℹ️") {
        window.clearTimeout(
            this.toastTimeout
        );

        this.elements.toastIcon.textContent = icon;
        this.elements.toastTitle.textContent = title;
        this.elements.toastMessage.textContent = message;

        this.elements.toast.classList.remove(
            "hidden"
        );

        this.toastTimeout =
            window.setTimeout(
                () => this.hideToast(),
                4500
            );
    }

    hideToast() {
        window.clearTimeout(
            this.toastTimeout
        );

        this.elements.toast.classList.add(
            "hidden"
        );
    }

    handleKeydown(event) {
        if (event.key !== "Escape") {
            return;
        }

        const selectorIsOpen =
            !this.elements.typeSelector
                .classList.contains("hidden");

        if (selectorIsOpen) {
            event.preventDefault();
            this.closeRecordTypeSelector();
            return;
        }

        const detailIsOpen =
            !this.elements.detailView
                .classList.contains("hidden");

        if (detailIsOpen) {
            event.preventDefault();
            this.close();
        }
    }
}

export const identifierDetailController =
    new IdentifierDetailController();