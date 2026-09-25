import { sessionService } from "./session-service.js";
import { vaultService } from "./vault-service.js";
import { confirmationModalService } from "./confirmation-modal-service.js";

class RecordFormController {
    constructor() {
        this.elements = {};

        this.currentIdentifierId = null;
        this.currentRecordId = null;
        this.currentRecordType = null;

        this.isSaving = false;
        this.isEditing = false;
        this.isReadOnly = false;
        this.initialFocusElement = null;

        this.recordTypes = {
            login: {
                title: "Usuario y contraseña",
                icon: "👤",
                description:
                    "Credenciales para sitios web, aplicaciones y plataformas."
            },

            card: {
                title: "Tarjeta y PIN",
                icon: "💳",
                description:
                    "Información de tarjetas de débito o crédito."
            },

            "bank-account": {
                title: "Cuenta bancaria",
                icon: "🏦",
                description:
                    "Número de cuenta, IBAN y credenciales bancarias."
            },

            "secure-note": {
                title: "Nota protegida",
                icon: "📝",
                description:
                    "Códigos, claves y otra información privada."
            }
        };
    }

    initialize() {
        this.captureElements();
        this.attachEvents();
        this.resetForm();
    }

    captureElements() {
        this.elements = {
            formView:
                document.getElementById(
                    "recordFormView"
                ),

            form:
                document.getElementById(
                    "dynamicRecordForm"
                ),

            closeButton:
                document.getElementById(
                    "closeRecordFormButton"
                ),

            cancelButton:
                document.getElementById(
                    "cancelRecordFormButton"
                ),

            editButton:
                document.getElementById(
                    "editRecordFormButton"
                ),

            saveButton:
                document.getElementById(
                    "saveRecordButton"
                ),

            saveButtonText:
                document.getElementById(
                    "saveRecordButtonText"
                ),

            deleteButton:
                document.getElementById(
                    "deleteRecordFormButton"
                ),

            overline:
                document.getElementById(
                    "recordFormOverline"
                ),

            title:
                document.getElementById(
                    "recordFormTitle"
                ),

            identifierName:
                document.getElementById(
                    "recordFormIdentifierName"
                ),

            typeIcon:
                document.getElementById(
                    "recordFormTypeIcon"
                ),

            typeName:
                document.getElementById(
                    "recordFormTypeName"
                ),

            typeDescription:
                document.getElementById(
                    "recordFormTypeDescription"
                ),

            identifierId:
                document.getElementById(
                    "recordIdentifierId"
                ),

            recordId:
                document.getElementById(
                    "recordId"
                ),

            recordType:
                document.getElementById(
                    "recordType"
                ),

            recordName:
                document.getElementById(
                    "recordName"
                ),

            recordLabel:
                document.getElementById(
                    "recordLabel"
                ),

            loginFields:
                document.getElementById(
                    "loginRecordFields"
                ),

            loginUsername:
                document.getElementById(
                    "loginUsername"
                ),

            loginPassword:
                document.getElementById(
                    "loginPassword"
                ),

            loginWebsite:
                document.getElementById(
                    "loginWebsite"
                ),

            cardFields:
                document.getElementById(
                    "cardRecordFields"
                ),

            cardholder:
                document.getElementById(
                    "cardholderName"
                ),

            cardNumber:
                document.getElementById(
                    "cardNumber"
                ),

            expirationMonth:
                document.getElementById(
                    "cardExpirationMonth"
                ),

            expirationYear:
                document.getElementById(
                    "cardExpirationYear"
                ),

            cardPin:
                document.getElementById(
                    "cardPin"
                ),

            securityCode:
                document.getElementById(
                    "cardSecurityCode"
                ),

            cardBrand:
                document.getElementById(
                    "cardBrand"
                ),

            bankFields:
                document.getElementById(
                    "bankAccountRecordFields"
                ),

            bankAccountHolder:
                document.getElementById(
                    "bankAccountHolder"
                ),

            bankAccountNumber:
                document.getElementById(
                    "bankAccountNumber"
                ),

            bankIban:
                document.getElementById(
                    "bankIban"
                ),

            bankCurrency:
                document.getElementById(
                    "bankCurrency"
                ),

            bankAccountType:
                document.getElementById(
                    "bankAccountType"
                ),

            bankUsername:
                document.getElementById(
                    "bankUsername"
                ),

            bankPassword:
                document.getElementById(
                    "bankPassword"
                ),

            bankWebsite:
                document.getElementById(
                    "bankWebsite"
                ),

            secureNoteFields:
                document.getElementById(
                    "secureNoteRecordFields"
                ),

            secureNoteContent:
                document.getElementById(
                    "secureNoteContent"
                ),

            secureNoteCounter:
                document.getElementById(
                    "secureNoteContentCounter"
                ),

            notes:
                document.getElementById(
                    "recordNotes"
                ),

            notesCounter:
                document.getElementById(
                    "recordNotesCounter"
                ),

            message:
                document.getElementById(
                    "recordFormMessage"
                ),

            generatorToggle:
                document.getElementById(
                    "openPasswordGeneratorButton"
                ),

            generatorPanel:
                document.getElementById(
                    "passwordGeneratorPanel"
                ),

            generatorLength:
                document.getElementById(
                    "generatorLength"
                ),

            generatorLengthValue:
                document.getElementById(
                    "generatorLengthValue"
                ),

            generatorUppercase:
                document.getElementById(
                    "generatorUppercase"
                ),

            generatorLowercase:
                document.getElementById(
                    "generatorLowercase"
                ),

            generatorNumbers:
                document.getElementById(
                    "generatorNumbers"
                ),

            generatorSymbols:
                document.getElementById(
                    "generatorSymbols"
                ),

            generatorExcludeAmbiguous:
                document.getElementById(
                    "generatorExcludeAmbiguous"
                ),

            generatePasswordButton:
                document.getElementById(
                    "generatePasswordButton"
                ),

            passwordStrengthBar:
                document.getElementById(
                    "passwordStrengthBar"
                ),

            passwordStrengthText:
                document.getElementById(
                    "passwordStrengthText"
                )
        };
    }

    attachEvents() {
        this.elements.form.addEventListener(
            "submit",
            (event) => this.handleSubmit(event)
        );

        this.elements.closeButton.addEventListener(
            "click",
            () => this.requestClose()
        );

        this.elements.cancelButton.addEventListener(
            "click",
            () => this.requestClose()
        );

        if (this.elements.editButton) {
            this.elements.editButton.addEventListener(
                "click",
                () => this.enterEditMode()
            );
        }

        this.elements.deleteButton.addEventListener(
            "click",
            () => this.deleteCurrentRecord()
        );

        this.elements.formView.addEventListener(
            "click",
            (event) => {
                if (
                    event.target ===
                    this.elements.formView
                ) {
                    this.requestClose();
                }
            }
        );

        this.elements.loginPassword.addEventListener(
            "input",
            () => {
                this.updatePasswordStrength();
                this.clearFieldError(
                    this.elements.loginPassword
                );
            }
        );

        this.elements.recordName.addEventListener(
            "input",
            () => {
                this.clearFieldError(
                    this.elements.recordName
                );

                this.hideMessage();
            }
        );

        this.elements.secureNoteContent.addEventListener(
            "input",
            () => {
                this.elements.secureNoteCounter
                    .textContent =
                    String(
                        this.elements
                            .secureNoteContent
                            .value.length
                    );
            }
        );

        this.elements.notes.addEventListener(
            "input",
            () => {
                this.elements.notesCounter.textContent =
                    String(
                        this.elements.notes.value.length
                    );
            }
        );

        this.elements.generatorToggle.addEventListener(
            "click",
            () => {
                this.elements.generatorPanel
                    .classList.toggle("hidden");
            }
        );

        this.elements.generatorLength.addEventListener(
            "input",
            () => {
                this.elements.generatorLengthValue
                    .textContent =
                    `${this.elements.generatorLength.value} caracteres`;
            }
        );

        this.elements.generatePasswordButton
            .addEventListener(
                "click",
                () => this.generatePassword()
            );

        for (
            const button of
            document.querySelectorAll(
                "[data-toggle-sensitive]"
            )
        ) {
            button.addEventListener(
                "click",
                () => {
                    this.toggleSensitiveField(
                        button.dataset.toggleSensitive,
                        button
                    );
                }
            );
        }

        for (
            const button of
            document.querySelectorAll(
                "[data-copy-field]"
            )
        ) {
            button.addEventListener(
                "click",
                () => {
                    this.copyFieldValue(
                        button.dataset.copyField
                    );
                }
            );
        }

        this.elements.cardNumber.addEventListener(
            "input",
            () => this.formatCardNumber()
        );

        this.elements.expirationYear.addEventListener(
            "input",
            () => {
                this.elements.expirationYear.value =
                    this.elements.expirationYear.value
                        .replace(/\D/g, "")
                        .slice(0, 4);
            }
        );

        this.elements.cardPin.addEventListener(
            "input",
            () => {
                this.elements.cardPin.value =
                    this.elements.cardPin.value
                        .replace(/\D/g, "")
                        .slice(0, 12);
            }
        );

        this.elements.securityCode.addEventListener(
            "input",
            () => {
                this.elements.securityCode.value =
                    this.elements.securityCode.value
                        .replace(/\D/g, "")
                        .slice(0, 4);
            }
        );

        this.elements.bankIban.addEventListener(
            "input",
            () => {
                this.elements.bankIban.value =
                    this.elements.bankIban.value
                        .replace(/\s+/g, "")
                        .toUpperCase();
            }
        );

        document.addEventListener(
            "keydown",
            (event) => this.handleKeydown(event)
        );
    }

    open({
        identifierId,
        recordType,
        recordId = null,
        mode = recordId ? "edit" : "create"
    }) {
        if (!sessionService.isUnlocked()) {
            throw new Error(
                "La bóveda está bloqueada."
            );
        }

        const identifier =
            vaultService.getIdentifierById(
                identifierId
            );

        if (!identifier) {
            throw new Error(
                "No se encontró el identificador."
            );
        }

        const configuration =
            this.recordTypes[recordType];

        if (!configuration) {
            throw new Error(
                "El tipo de registro no es válido."
            );
        }

        this.initialFocusElement =
            document.activeElement;

        this.resetForm();

        this.currentIdentifierId =
            identifierId;

        this.currentRecordType =
            recordType;

        this.currentRecordId =
            recordId;

        this.isReadOnly = mode === "view";
        this.isEditing =
            mode === "edit" && Boolean(recordId);

        this.elements.identifierId.value =
            identifierId;

        this.elements.recordType.value =
            recordType;

        this.elements.recordId.value =
            recordId || "";

        this.elements.identifierName.textContent =
            `Dentro de ${identifier.title}`;

        this.elements.typeIcon.textContent =
            configuration.icon;

        this.elements.typeName.textContent =
            configuration.title;

        this.elements.typeDescription.textContent =
            configuration.description;

        this.elements.overline.textContent =
            this.isReadOnly
                ? "CONSULTAR REGISTRO"
                : this.isEditing
                    ? "EDITAR REGISTRO"
                    : "NUEVO REGISTRO";

        this.elements.title.textContent =
            this.isReadOnly
                ? `Consultar ${configuration.title}`
                : this.isEditing
                    ? `Editar ${configuration.title}`
                    : `Agregar ${configuration.title}`;

        this.showRecordSection(recordType);

        if (recordId) {
            const record =
                vaultService.getRecordById(
                    identifierId,
                    recordId
                );

            if (!record) {
                throw new Error(
                    "No se encontró el registro."
                );
            }

            this.populateForm(record);
        }

        this.setReadOnlyState(this.isReadOnly);

        if (this.isEditing) {
            this.elements.deleteButton.classList.remove(
                "hidden"
            );
        }

        this.elements.formView.classList.remove(
            "hidden"
        );

        document.body.classList.add(
            "no-scroll"
        );

        window.setTimeout(() => {
            this.elements.recordName.focus();
        }, 50);
    }

    close({
        skipUnsavedCheck = false,
        restoreFocus = true
    } = {}) {
        if (
            this.isSaving &&
            !skipUnsavedCheck
        ) {
            return;
        }

        this.isSaving = false;

        this.elements.formView.classList.add(
            "hidden"
        );

        const confirmationIsOpen =
            !document
                .getElementById(
                    "confirmationModal"
                )
                .classList.contains("hidden");

        if (!confirmationIsOpen) {
            document.body.classList.remove(
                "no-scroll"
            );
        }

        const focusElement =
            this.initialFocusElement;

        this.resetForm();

        if (
            restoreFocus &&
            focusElement &&
            typeof focusElement.focus ===
            "function"
        ) {
            focusElement.focus();
        }

        this.initialFocusElement = null;
    }

    forceClose() {
        this.isSaving = false;

        confirmationModalService.forceClose();

        this.elements.formView.classList.add(
            "hidden"
        );

        document.body.classList.remove(
            "no-scroll"
        );

        this.resetForm();
        this.initialFocusElement = null;
    }

    async requestClose() {
        if (this.isSaving) {
            return;
        }

        if (this.isReadOnly) {
            this.close({
                skipUnsavedCheck: true
            });
            return;
        }

        if (!this.formHasInformation()) {
            this.close();
            return;
        }

        const shouldDiscard =
            await confirmationModalService.confirm({
                title: "Descartar cambios",
                message:
                    "Hay información sin guardar en este formulario.",

                detail:
                    "Si continúas, los cambios realizados se perderán.",

                icon: "📝",
                variant: "warning",
                acceptText: "Descartar cambios",
                cancelText: "Continuar editando"
            });

        if (!shouldDiscard) {
            return;
        }

        this.close({
            skipUnsavedCheck: true
        });
    }

    formHasInformation() {
        return Boolean(
            this.elements.recordName.value.trim() ||
            this.elements.recordLabel.value.trim() ||
            this.elements.loginUsername.value.trim() ||
            this.elements.loginPassword.value ||
            this.elements.cardNumber.value ||
            this.elements.bankAccountNumber.value ||
            this.elements.bankIban.value ||
            this.elements.secureNoteContent.value.trim() ||
            this.elements.notes.value.trim()
        );
    }

    showRecordSection(recordType) {
        const sections = [
            this.elements.loginFields,
            this.elements.cardFields,
            this.elements.bankFields,
            this.elements.secureNoteFields
        ];

        for (const section of sections) {
            section.classList.toggle(
                "hidden",
                section.dataset.recordSection !==
                recordType
            );
        }
    }

    async handleSubmit(event) {
        event.preventDefault();

        if (this.isSaving) {
            return;
        }

        this.hideMessage();
        this.clearAllFieldErrors();

        const recordData =
            this.getFormData();

        if (!this.validateForm(recordData)) {
            return;
        }

        this.setSavingState(true);

        try {
            let savedRecord;

            if (this.isEditing) {
                savedRecord =
                    await vaultService.updateRecord(
                        this.currentIdentifierId,
                        this.currentRecordId,
                        recordData
                    );
            } else {
                savedRecord =
                    await vaultService.addRecord(
                        this.currentIdentifierId,
                        recordData
                    );
            }

            document.dispatchEvent(
                new CustomEvent(
                    this.isEditing
                        ? "record:updated"
                        : "record:saved",
                    {
                        detail: {
                            identifierId:
                                this.currentIdentifierId,

                            record:
                                savedRecord
                        }
                    }
                )
            );

            this.showMessage(
                this.isEditing
                    ? "El registro se actualizó correctamente."
                    : "El registro se guardó correctamente.",
                "success"
            );

            window.setTimeout(() => {
                this.close({
                    skipUnsavedCheck: true,
                    restoreFocus: false
                });
            }, 450);

        } catch (error) {
            this.showMessage(
                error.message ||
                "No fue posible guardar el registro.",
                "error"
            );
        } finally {
            this.setSavingState(false);
        }
    }

    getFormData() {
        const commonData = {
            type:
                this.currentRecordType,

            name:
                this.elements.recordName.value,

            label:
                this.elements.recordLabel.value,

            notes:
                this.elements.notes.value
        };

        switch (this.currentRecordType) {
            case "login":
                return {
                    ...commonData,

                    username:
                        this.elements
                            .loginUsername.value,

                    password:
                        this.elements
                            .loginPassword.value,

                    website:
                        this.normalizeWebsite(
                            this.elements
                                .loginWebsite.value
                        )
                };

            case "card":
                return {
                    ...commonData,

                    cardholder:
                        this.elements
                            .cardholder.value,

                    cardNumber:
                        this.elements
                            .cardNumber.value,

                    expirationMonth:
                        this.elements
                            .expirationMonth.value,

                    expirationYear:
                        this.elements
                            .expirationYear.value,

                    pin:
                        this.elements
                            .cardPin.value,

                    securityCode:
                        this.elements
                            .securityCode.value,

                    cardBrand:
                        this.elements
                            .cardBrand.value
                };

            case "bank-account":
                return {
                    ...commonData,

                    accountHolder:
                        this.elements
                            .bankAccountHolder.value,

                    accountNumber:
                        this.elements
                            .bankAccountNumber.value,

                    iban:
                        this.elements
                            .bankIban.value,

                    currency:
                        this.elements
                            .bankCurrency.value,

                    accountType:
                        this.elements
                            .bankAccountType.value,

                    username:
                        this.elements
                            .bankUsername.value,

                    password:
                        this.elements
                            .bankPassword.value,

                    website:
                        this.normalizeWebsite(
                            this.elements
                                .bankWebsite.value
                        )
                };

            case "secure-note":
                return {
                    ...commonData,

                    content:
                        this.elements
                            .secureNoteContent.value
                };

            default:
                return commonData;
        }
    }

    validateForm(recordData) {
        const name =
            recordData.name.trim();

        if (name.length < 2) {
            this.markFieldInvalid(
                this.elements.recordName
            );

            this.showMessage(
                "Ingresa un nombre de al menos 2 caracteres.",
                "error"
            );

            this.elements.recordName.focus();
            return false;
        }

        switch (recordData.type) {
            case "login":
                if (!recordData.username.trim()) {
                    return this.failValidation(
                        this.elements.loginUsername,
                        "Debes ingresar el usuario o correo."
                    );
                }

                if (!recordData.password) {
                    return this.failValidation(
                        this.elements.loginPassword,
                        "Debes ingresar una contraseña."
                    );
                }

                break;

            case "card": {
                const digits =
                    recordData.cardNumber
                        .replace(/\D/g, "");

                if (
                    digits.length < 12 ||
                    digits.length > 19
                ) {
                    return this.failValidation(
                        this.elements.cardNumber,
                        "El número de tarjeta debe contener entre 12 y 19 dígitos."
                    );
                }

                break;
            }

            case "bank-account":
                if (
                    !recordData.accountNumber.trim() &&
                    !recordData.iban.trim()
                ) {
                    return this.failValidation(
                        this.elements
                            .bankAccountNumber,

                        "Ingresa un número de cuenta o un IBAN."
                    );
                }

                break;

            case "secure-note":
                if (!recordData.content.trim()) {
                    return this.failValidation(
                        this.elements
                            .secureNoteContent,

                        "Debes ingresar el contenido de la nota protegida."
                    );
                }

                break;
        }

        return true;
    }

    failValidation(field, message) {
        this.markFieldInvalid(field);
        this.showMessage(message, "error");
        field.focus();
        return false;
    }

    populateForm(record) {
        this.elements.recordName.value =
            record.name || "";

        this.elements.recordLabel.value =
            record.label || "";

        this.elements.notes.value =
            record.notes || "";

        this.elements.notesCounter.textContent =
            String(
                this.elements.notes.value.length
            );

        switch (record.type) {
            case "login":
                this.elements.loginUsername.value =
                    record.username || "";

                this.elements.loginPassword.value =
                    record.password || "";

                this.elements.loginWebsite.value =
                    record.website || "";

                this.updatePasswordStrength();
                break;

            case "card":
                this.elements.cardholder.value =
                    record.cardholder || "";

                this.elements.cardNumber.value =
                    record.cardNumber || "";

                this.elements.expirationMonth.value =
                    record.expirationMonth || "";

                this.elements.expirationYear.value =
                    record.expirationYear || "";

                this.elements.cardPin.value =
                    record.pin || "";

                this.elements.securityCode.value =
                    record.securityCode || "";

                this.elements.cardBrand.value =
                    record.cardBrand || "";

                this.formatCardNumber();
                break;

            case "bank-account":
                this.elements.bankAccountHolder.value =
                    record.accountHolder || "";

                this.elements.bankAccountNumber.value =
                    record.accountNumber || "";

                this.elements.bankIban.value =
                    record.iban || "";

                this.elements.bankCurrency.value =
                    record.currency || "";

                this.elements.bankAccountType.value =
                    record.accountType || "";

                this.elements.bankUsername.value =
                    record.username || "";

                this.elements.bankPassword.value =
                    record.password || "";

                this.elements.bankWebsite.value =
                    record.website || "";
                break;

            case "secure-note":
                this.elements.secureNoteContent.value =
                    record.content || "";

                this.elements.secureNoteCounter.textContent =
                    String(
                        this.elements
                            .secureNoteContent
                            .value.length
                    );
                break;
        }
    }

    async deleteCurrentRecord() {
        if (
            !this.isEditing ||
            !this.currentRecordId ||
            this.isSaving
        ) {
            return;
        }

        const recordName =
            this.elements.recordName.value.trim() ||
            "este registro";

        const shouldDelete =
            await confirmationModalService.confirm({
                title: "Eliminar registro",
                message:
                    `¿Deseas eliminar "${recordName}"?`,

                detail:
                    "El registro y toda su información sensible se eliminarán permanentemente de la bóveda. Esta acción no se puede deshacer.",

                icon: "🗑️",
                variant: "danger",
                acceptText: "Sí, eliminar",
                cancelText: "Cancelar"
            });
        if (!shouldDelete) {
            return;
        }


        const identifierId =
            this.currentIdentifierId;

        const recordId =
            this.currentRecordId;

        this.setSavingState(true);

        try {
            const removedRecord =
                await vaultService.deleteRecord(
                    identifierId,
                    recordId
                );

            this.close({
                skipUnsavedCheck: true,
                restoreFocus: false
            });

            document.dispatchEvent(
                new CustomEvent(
                    "record:deleted",
                    {
                        detail: {
                            identifierId,
                            recordId,
                            record: removedRecord
                        }
                    }
                )
            );
        } catch (error) {
            this.setSavingState(false);

            this.showMessage(
                error.message ||
                "No fue posible eliminar el registro.",
                "error"
            );
        }
    }

    generatePassword() {
        const characterGroups = [];

        let uppercase =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

        let lowercase =
            "abcdefghijklmnopqrstuvwxyz";

        let numbers =
            "0123456789";

        let symbols =
            "!@#$%^&*()_+-=[]{}:,.?";

        if (
            this.elements
                .generatorExcludeAmbiguous
                .checked
        ) {
            const ambiguousCharacters =
                /[IlO0o1|`'"]/g;

            uppercase =
                uppercase.replace(
                    ambiguousCharacters,
                    ""
                );

            lowercase =
                lowercase.replace(
                    ambiguousCharacters,
                    ""
                );

            numbers =
                numbers.replace(
                    ambiguousCharacters,
                    ""
                );

            symbols =
                symbols.replace(
                    ambiguousCharacters,
                    ""
                );
        }

        if (
            this.elements
                .generatorUppercase.checked
        ) {
            characterGroups.push(uppercase);
        }

        if (
            this.elements
                .generatorLowercase.checked
        ) {
            characterGroups.push(lowercase);
        }

        if (
            this.elements
                .generatorNumbers.checked
        ) {
            characterGroups.push(numbers);
        }

        if (
            this.elements
                .generatorSymbols.checked
        ) {
            characterGroups.push(symbols);
        }

        if (characterGroups.length === 0) {
            this.showMessage(
                "Selecciona al menos un grupo de caracteres.",
                "warning"
            );

            return;
        }

        const length =
            Number(
                this.elements
                    .generatorLength.value
            );

        const passwordCharacters = [];

        for (const group of characterGroups) {
            passwordCharacters.push(
                this.getRandomCharacter(group)
            );
        }

        const completeCharacterSet =
            characterGroups.join("");

        while (
            passwordCharacters.length < length
        ) {
            passwordCharacters.push(
                this.getRandomCharacter(
                    completeCharacterSet
                )
            );
        }

        this.secureShuffle(
            passwordCharacters
        );

        this.elements.loginPassword.value =
            passwordCharacters.join("");

        this.elements.loginPassword.type =
            "text";

        this.updatePasswordStrength();
        this.hideMessage();
    }

    getRandomCharacter(characterSet) {
        const maximumUnbiasedValue =
            Math.floor(
                256 / characterSet.length
            ) * characterSet.length;

        const randomByte =
            new Uint8Array(1);

        do {
            crypto.getRandomValues(
                randomByte
            );
        } while (
            randomByte[0] >= maximumUnbiasedValue
        );

        return characterSet[
            randomByte[0] %
            characterSet.length
        ];
    }

    secureShuffle(values) {
        for (
            let currentIndex =
                values.length - 1;

            currentIndex > 0;
            currentIndex--
        ) {
            const randomValues =
                new Uint32Array(1);

            crypto.getRandomValues(
                randomValues
            );

            const randomIndex =
                randomValues[0] %
                (currentIndex + 1);

            [
                values[currentIndex],
                values[randomIndex]
            ] = [
                    values[randomIndex],
                    values[currentIndex]
                ];
        }
    }

    updatePasswordStrength() {
        const password =
            this.elements
                .loginPassword.value;

        if (!password) {
            this.setPasswordStrength(
                0,
                "Sin contraseña",
                "#f87171"
            );

            return;
        }

        let score = 0;

        if (password.length >= 12) {
            score++;
        }

        if (password.length >= 16) {
            score++;
        }

        if (/[a-z]/.test(password)) {
            score++;
        }

        if (/[A-Z]/.test(password)) {
            score++;
        }

        if (/\d/.test(password)) {
            score++;
        }

        if (/[^A-Za-z0-9]/.test(password)) {
            score++;
        }

        const configurations = {
            0: ["Muy débil", 15, "#f87171"],
            1: ["Débil", 25, "#f87171"],
            2: ["Básica", 40, "#fb923c"],
            3: ["Media", 55, "#fbbf24"],
            4: ["Buena", 70, "#60a5fa"],
            5: ["Fuerte", 85, "#22c55e"],
            6: ["Muy fuerte", 100, "#16a34a"]
        };

        const [
            text,
            width,
            color
        ] = configurations[score];

        this.setPasswordStrength(
            width,
            text,
            color
        );
    }

    setPasswordStrength(
        width,
        text,
        color
    ) {
        this.elements.passwordStrengthBar
            .style.width = `${width}%`;

        this.elements.passwordStrengthBar
            .style.backgroundColor = color;

        this.elements.passwordStrengthText
            .textContent = text;
    }

    toggleSensitiveField(
        fieldId,
        button
    ) {
        const field =
            document.getElementById(fieldId);

        if (!field) {
            return;
        }

        const willShow =
            field.type === "password";

        field.type =
            willShow ? "text" : "password";

        button.textContent =
            willShow ? "🙈" : "👁️";

        button.setAttribute(
            "aria-label",
            willShow
                ? "Ocultar información"
                : "Mostrar información"
        );
    }

    async copyFieldValue(fieldId) {
        const field =
            document.getElementById(fieldId);

        const value =
            field?.value ?? "";

        if (!value) {
            this.showMessage(
                "El campo no contiene información para copiar.",
                "warning"
            );

            return;
        }

        try {
            await navigator.clipboard.writeText(
                value
            );

            this.showMessage(
                "Información copiada temporalmente al portapapeles.",
                "success"
            );

            window.setTimeout(
                () => this.hideMessage(),
                1800
            );
        } catch {
            this.showMessage(
                "No fue posible copiar automáticamente.",
                "error"
            );
        }
    }

    formatCardNumber() {
        const digits =
            this.elements.cardNumber.value
                .replace(/\D/g, "")
                .slice(0, 19);

        this.elements.cardNumber.value =
            digits.replace(
                /(.{4})/g,
                "$1 "
            ).trim();
    }

    normalizeWebsite(value) {
        const website =
            String(value).trim();

        if (!website) {
            return "";
        }

        return /^https?:\/\//i.test(website)
            ? website
            : `https://${website}`;
    }

    resetForm() {
        this.elements.form.reset();

        this.currentIdentifierId = null;
        this.currentRecordId = null;
        this.currentRecordType = null;

        this.isEditing = false;
        this.isSaving = false;

        for (
            const section of [
                this.elements.loginFields,
                this.elements.cardFields,
                this.elements.bankFields,
                this.elements.secureNoteFields
            ]
        ) {
            section.classList.add("hidden");
        }

        for (
            const field of
            this.elements.form.querySelectorAll(
                'input[type="password"]'
            )
        ) {
            field.type = "password";
        }

        for (
            const button of
            this.elements.form.querySelectorAll(
                "[data-toggle-sensitive]"
            )
        ) {
            button.textContent = "👁️";
        }

        this.elements.generatorLength.value =
            "20";

        this.elements.generatorLengthValue.textContent =
            "20 caracteres";

        this.elements.generatorPanel.classList.add(
            "hidden"
        );

        this.elements.notesCounter.textContent =
            "0";

        this.elements.secureNoteCounter.textContent =
            "0";

        this.elements.deleteButton.classList.add(
            "hidden"
        );

        this.isReadOnly = false;
        this.elements.cancelButton.textContent =
            "Cancelar";

        if (this.elements.editButton) {
            this.elements.editButton.classList.add(
                "hidden"
            );
        }

        this.elements.saveButton.classList.remove(
            "hidden"
        );
        this.elements.generatorToggle.disabled = false;
        this.elements.generatorToggle.classList.remove(
            "hidden"
        );

        for (const formField of this.elements.form.querySelectorAll(
            "input, textarea, select"
        )) {
            if (formField === this.elements.recordType ||
                formField === this.elements.recordId ||
                formField === this.elements.identifierId) {
                continue;
            }

            formField.readOnly = false;
            formField.disabled = false;
        }

        for (const actionButton of this.elements.form.querySelectorAll(
            "[data-toggle-sensitive]"
        )) {
            actionButton.disabled = false;
        }

        for (const actionButton of this.elements.form.querySelectorAll(
            "[data-copy-field]"
        )) {
            actionButton.disabled = false;
        }

        this.setPasswordStrength(
            0,
            "Sin contraseña",
            "#f87171"
        );

        this.clearAllFieldErrors();
        this.hideMessage();
        this.setSavingState(false);
    }

    setSavingState(isSaving) {
        this.isSaving = isSaving;

        this.elements.saveButton.disabled =
            isSaving || this.isReadOnly;

        this.elements.cancelButton.disabled =
            isSaving;

        this.elements.closeButton.disabled =
            isSaving;

        this.elements.deleteButton.disabled =
            isSaving || this.isReadOnly;

        if (this.elements.editButton) {
            this.elements.editButton.disabled =
                isSaving;
        }

        this.elements.saveButtonText.textContent =
            isSaving
                ? "Cifrando y guardando..."
                : this.isEditing
                    ? "Guardar cambios"
                    : "Guardar registro";
    }

    enterEditMode() {
        if (!this.currentRecordId) {
            return;
        }

        this.isReadOnly = false;
        this.isEditing = true;

        this.elements.cancelButton.textContent =
            "Cancelar";
        this.elements.editButton.classList.add(
            "hidden"
        );
        this.elements.saveButton.classList.remove(
            "hidden"
        );
        this.elements.deleteButton.classList.remove(
            "hidden"
        );

        for (const formField of this.elements.form.querySelectorAll(
            "input, textarea, select"
        )) {
            if (formField === this.elements.recordType ||
                formField === this.elements.recordId ||
                formField === this.elements.identifierId) {
                continue;
            }

            if (formField.tagName === "SELECT") {
                formField.disabled = false;
            } else {
                formField.readOnly = false;
            }
        }

        for (const actionButton of this.elements.form.querySelectorAll(
            "[data-toggle-sensitive]"
        )) {
            actionButton.disabled = false;
        }

        for (const actionButton of this.elements.form.querySelectorAll(
            "[data-copy-field]"
        )) {
            actionButton.disabled = false;
        }

        this.elements.generatorToggle.disabled = false;
        this.elements.generatorToggle.classList.remove(
            "hidden"
        );

        this.elements.overline.textContent =
            "EDITAR REGISTRO";
        this.elements.title.textContent =
            `Editar ${this.recordTypes[this.currentRecordType]?.title || "registro"}`;

        this.hideMessage();
    }

    setReadOnlyState(isReadOnly) {
        this.isReadOnly = isReadOnly;

        this.elements.cancelButton.textContent =
            isReadOnly ? "Cerrar" : "Cancelar";

        if (this.elements.editButton) {
            this.elements.editButton.classList.toggle(
                "hidden",
                !isReadOnly || this.isSaving
            );
        }

        this.elements.saveButton.classList.toggle(
            "hidden",
            isReadOnly
        );

        this.elements.deleteButton.classList.toggle(
            "hidden",
            isReadOnly || !this.isEditing
        );

        this.elements.generatorToggle.disabled =
            isReadOnly;

        this.elements.generatorToggle.classList.toggle(
            "hidden",
            isReadOnly
        );

        for (const formField of this.elements.form.querySelectorAll(
            "input, textarea, select"
        )) {
            if (formField === this.elements.recordType ||
                formField === this.elements.recordId ||
                formField === this.elements.identifierId) {
                continue;
            }

            if (formField.tagName === "SELECT") {
                formField.disabled = isReadOnly;
            } else {
                formField.readOnly = isReadOnly;
            }
        }

        for (const actionButton of this.elements.form.querySelectorAll(
            "[data-toggle-sensitive]"
        )) {
            actionButton.disabled = isReadOnly;
        }

        for (const actionButton of this.elements.form.querySelectorAll(
            "[data-copy-field]"
        )) {
            actionButton.disabled = isReadOnly;
        }
    }

    markFieldInvalid(field) {
        field.classList.add(
            "input-error"
        );

        field.setAttribute(
            "aria-invalid",
            "true"
        );
    }

    clearFieldError(field) {
        if (!field) {
            return;
        }

        field.classList.remove(
            "input-error"
        );

        field.removeAttribute(
            "aria-invalid"
        );
    }

    clearAllFieldErrors() {
        for (
            const field of
            this.elements.form.querySelectorAll(
                ".input-error"
            )
        ) {
            this.clearFieldError(field);
        }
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

    handleKeydown(event) {
        const confirmationIsOpen =
            !document
                .getElementById(
                    "confirmationModal"
                )
                .classList.contains("hidden");

        if (confirmationIsOpen) {
            return;
        }

        const formIsOpen =
            !this.elements.formView
                .classList.contains("hidden");

        if (
            formIsOpen &&
            event.key === "Escape"
        ) {
            event.preventDefault();
            this.requestClose();
        }
    }
}

export const recordFormController =
    new RecordFormController();
