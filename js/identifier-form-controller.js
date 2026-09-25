import { vaultService } from "./vault-service.js";
import { sessionService } from "./session-service.js";
import { confirmationModalService } from "./confirmation-modal-service.js";

class IdentifierFormController {
    constructor() {
        this.elements = {};
        this.selectedImage = null;
        this.isSaving = false;
        this.initialFocusElement = null;

        this.maximumImageSize = 1024 * 1024;

        this.allowedImageTypes = [
            "image/png",
            "image/jpeg",
            "image/webp"
        ];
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
                    "identifierFormView"
                ),

            form:
                document.getElementById(
                    "identifierForm"
                ),

            closeButton:
                document.getElementById(
                    "closeIdentifierFormButton"
                ),

            cancelButton:
                document.getElementById(
                    "cancelIdentifierButton"
                ),

            saveButton:
                document.getElementById(
                    "saveIdentifierButton"
                ),

            saveButtonText:
                document.getElementById(
                    "saveIdentifierButtonText"
                ),

            title:
                document.getElementById(
                    "identifierTitle"
                ),

            label:
                document.getElementById(
                    "identifierLabel"
                ),

            website:
                document.getElementById(
                    "identifierWebsite"
                ),

            notes:
                document.getElementById(
                    "identifierNotes"
                ),

            notesCounter:
                document.getElementById(
                    "identifierNotesCounter"
                ),

            color:
                document.getElementById(
                    "identifierColor"
                ),

            colorValue:
                document.getElementById(
                    "identifierColorValue"
                ),

            imageInput:
                document.getElementById(
                    "identifierImage"
                ),

            removeImageButton:
                document.getElementById(
                    "removeIdentifierImageButton"
                ),

            avatarPreview:
                document.getElementById(
                    "identifierAvatarPreview"
                ),

            avatarInitials:
                document.getElementById(
                    "identifierAvatarInitials"
                ),

            avatarImage:
                document.getElementById(
                    "identifierAvatarImage"
                ),

            message:
                document.getElementById(
                    "identifierFormMessage"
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

        this.elements.title.addEventListener(
            "input",
            () => {
                this.updateAvatarInitials();
                this.clearFieldError(this.elements.title);
                this.hideMessage();
            }
        );

        this.elements.website.addEventListener(
            "input",
            () => {
                this.clearFieldError(
                    this.elements.website
                );

                this.hideMessage();
            }
        );

        this.elements.notes.addEventListener(
            "input",
            () => this.updateNotesCounter()
        );

        this.elements.color.addEventListener(
            "input",
            () => this.updateAvatarColor()
        );

        this.elements.imageInput.addEventListener(
            "change",
            (event) => this.handleImageSelection(event)
        );

        this.elements.removeImageButton.addEventListener(
            "click",
            () => this.removeSelectedImage()
        );

        this.elements.formView.addEventListener(
            "click",
            (event) => {
                if (
                    event.target === this.elements.formView
                ) {
                    this.requestClose();
                }
            }
        );

        document.addEventListener(
            "keydown",
            (event) => this.handleDocumentKeydown(event)
        );
    }

    open({ mode = "create", identifierId = null } = {}) {
        if (!sessionService.isUnlocked()) {
            throw new Error(
                "Debes desbloquear la bóveda antes de abrir el formulario del identificador."
            );
        }

        this.initialFocusElement =
            document.activeElement;

        this.resetForm();

        this.currentMode = mode;
        this.currentIdentifierId = identifierId;

        if (mode === "edit") {
            if (!identifierId) {
                throw new Error(
                    "No se indicó el identificador que deseas editar."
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

            this.elements.title.value =
                identifier.title || "";
            this.elements.label.value =
                identifier.label || "";
            this.elements.website.value =
                identifier.website || "";
            this.elements.notes.value =
                identifier.notes || "";
            this.elements.color.value =
                identifier.avatarColor ||
                "#4f8cff";
            this.elements.colorValue.textContent =
                this.elements.color.value.toUpperCase();
            this.elements.avatarPreview.style.setProperty(
                "--preview-avatar-color",
                this.elements.color.value
            );

            this.selectedImage = identifier.image || null;

            if (this.selectedImage) {
                this.elements.avatarImage.src =
                    this.selectedImage;
                this.elements.avatarImage.classList.remove(
                    "hidden"
                );
                this.elements.avatarInitials.classList.add(
                    "hidden"
                );
                this.elements.removeImageButton.classList.remove(
                    "hidden"
                );
            } else {
                this.updateAvatarInitials();
            }

            this.elements.saveButtonText.textContent =
                "Guardar cambios";
            this.elements.title.setAttribute(
                "data-editing-id",
                identifierId
            );
        } else {
            this.elements.saveButtonText.textContent =
                "Guardar identificador";
            this.elements.title.removeAttribute(
                "data-editing-id"
            );
        }

        this.elements.formView.classList.remove(
            "hidden"
        );

        document.body.classList.add("no-scroll");

        window.setTimeout(() => {
            this.elements.title.focus();
        }, 50);
    }

    close() {
        if (this.isSaving) {
            return;
        }

        this.elements.formView.classList.add(
            "hidden"
        );

        document.body.classList.remove("no-scroll");

        this.resetForm();

        if (
            this.initialFocusElement &&
            typeof this.initialFocusElement.focus ===
            "function"
        ) {
            this.initialFocusElement.focus();
        }

        this.initialFocusElement = null;
    }

    forceClose() {
        this.isSaving = false;

        this.elements.formView.classList.add(
            "hidden"
        );

        document.body.classList.remove("no-scroll");

        this.resetForm();
        this.initialFocusElement = null;
    }

    async requestClose() {
        if (this.isSaving) {
            return;
        }

        const formHasInformation =
            this.elements.title.value.trim() ||
            this.elements.label.value.trim() ||
            this.elements.website.value.trim() ||
            this.elements.notes.value.trim() ||
            this.selectedImage;

        if (!formHasInformation) {
            this.close();
            return;
        }

        const shouldDiscard =
            await confirmationModalService.confirm({
                title: "Descartar identificador",
                message:
                    "Hay información del identificador que todavía no se ha guardado.",

                detail:
                    "Si continúas, el título, la imagen y los demás datos ingresados se perderán.",

                icon: "📝",
                variant: "warning",
                acceptText: "Descartar cambios",
                cancelText: "Continuar editando"
            });

        if (!shouldDiscard) {
            return;
        }

        this.close();
    }

    async handleSubmit(event) {
        event.preventDefault();

        if (this.isSaving) {
            return;
        }

        this.hideMessage();
        this.clearAllFieldErrors();

        const formData = this.getFormData();

        if (!this.validateForm(formData)) {
            return;
        }

        this.setSavingState(true);

        try {
            const savedIdentifier =
                this.currentMode === "edit"
                    ? await vaultService.updateIdentifier(
                        this.currentIdentifierId,
                        formData
                    )
                    : await vaultService.addIdentifier(
                        formData
                    );

            this.elements.form.dispatchEvent(
                new CustomEvent(
                    this.currentMode === "edit"
                        ? "identifier:updated"
                        : "identifier:saved",
                    {
                        bubbles: true,
                        detail: {
                            identifier: savedIdentifier
                        }
                    }
                )
            );

            document.dispatchEvent(
                new CustomEvent(
                    this.currentMode === "edit"
                        ? "identifier:updated"
                        : "identifier:saved",
                    {
                        detail: {
                            identifier: savedIdentifier
                        }
                    }
                )
            );

            this.showMessage(
                this.currentMode === "edit"
                    ? "El identificador se actualizó correctamente."
                    : "El identificador se guardó correctamente.",
                "success"
            );

            window.setTimeout(() => {
                this.close();
            }, 450);
        } catch (error) {
            this.showMessage(
                error.message ||
                "No fue posible guardar el identificador.",
                "error"
            );
        } finally {
            this.setSavingState(false);
        }
    }

    getFormData() {
        return {
            title: this.elements.title.value,
            label: this.elements.label.value,
            website: this.normalizeWebsite(
                this.elements.website.value
            ),
            notes: this.elements.notes.value,
            avatarColor: this.elements.color.value,
            image: this.selectedImage
        };
    }

    validateForm(formData) {
        let isValid = true;

        const title = formData.title.trim();

        if (!title) {
            this.markFieldAsInvalid(
                this.elements.title
            );

            this.showMessage(
                "Debes ingresar el título del identificador.",
                "error"
            );

            this.elements.title.focus();
            return false;
        }

        if (title.length < 2) {
            this.markFieldAsInvalid(
                this.elements.title
            );

            this.showMessage(
                "El título debe contener al menos 2 caracteres.",
                "error"
            );

            this.elements.title.focus();
            return false;
        }

        if (title.length > 60) {
            this.markFieldAsInvalid(
                this.elements.title
            );

            this.showMessage(
                "El título no puede superar los 60 caracteres.",
                "error"
            );

            this.elements.title.focus();
            return false;
        }

        const isDuplicate =
            vaultService.identifierTitleExists(
                title,
                this.currentMode === "edit"
                    ? this.currentIdentifierId
                    : null
            );

        if (isDuplicate) {
            this.markFieldAsInvalid(
                this.elements.title
            );

            this.showMessage(
                `Ya existe un identificador llamado "${title}".`,
                "error"
            );

            this.elements.title.focus();
            return false;
        }

        if (
            formData.website &&
            !vaultService.isValidWebsite(
                formData.website
            )
        ) {
            isValid = false;

            this.markFieldAsInvalid(
                this.elements.website
            );

            this.showMessage(
                "Ingresa una dirección web válida. Ejemplo: https://www.ejemplo.com",
                "error"
            );

            this.elements.website.focus();
        }

        return isValid;
    }

    normalizeWebsite(website) {
        const cleanedWebsite = website.trim();

        if (!cleanedWebsite) {
            return "";
        }

        const hasProtocol =
            /^https?:\/\//i.test(cleanedWebsite);

        return hasProtocol
            ? cleanedWebsite
            : `https://${cleanedWebsite}`;
    }

    async handleImageSelection(event) {
        const [file] = event.target.files;

        if (!file) {
            return;
        }

        this.hideMessage();

        if (!this.allowedImageTypes.includes(file.type)) {
            this.elements.imageInput.value = "";

            this.showMessage(
                "El formato de imagen no es válido. Utiliza PNG, JPG o WEBP.",
                "error"
            );

            return;
        }

        if (file.size > this.maximumImageSize) {
            this.elements.imageInput.value = "";

            this.showMessage(
                "La imagen supera el tamaño máximo permitido de 1 MB.",
                "error"
            );

            return;
        }

        try {
            const resizedImage =
                await this.resizeImage(file);

            this.selectedImage = resizedImage;

            this.elements.avatarImage.src =
                resizedImage;

            this.elements.avatarImage.classList.remove(
                "hidden"
            );

            this.elements.avatarInitials.classList.add(
                "hidden"
            );

            this.elements.removeImageButton.classList.remove(
                "hidden"
            );
        } catch {
            this.elements.imageInput.value = "";

            this.showMessage(
                "No fue posible procesar la imagen seleccionada.",
                "error"
            );
        }
    }

    resizeImage(file) {
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();

            fileReader.onload = () => {
                const image = new Image();

                image.onload = () => {
                    const maximumDimension = 420;

                    const scale = Math.min(
                        maximumDimension / image.width,
                        maximumDimension / image.height,
                        1
                    );

                    const width = Math.max(
                        1,
                        Math.round(image.width * scale)
                    );

                    const height = Math.max(
                        1,
                        Math.round(image.height * scale)
                    );

                    const canvas =
                        document.createElement("canvas");

                    canvas.width = width;
                    canvas.height = height;

                    const context =
                        canvas.getContext("2d");

                    if (!context) {
                        reject(
                            new Error(
                                "No se pudo preparar la imagen."
                            )
                        );

                        return;
                    }

                    context.drawImage(
                        image,
                        0,
                        0,
                        width,
                        height
                    );

                    const optimizedImage =
                        canvas.toDataURL(
                            "image/webp",
                            0.82
                        );

                    resolve(optimizedImage);
                };

                image.onerror = () => {
                    reject(
                        new Error(
                            "La imagen seleccionada está dañada."
                        )
                    );
                };

                image.src = fileReader.result;
            };

            fileReader.onerror = () => {
                reject(
                    new Error(
                        "No fue posible leer la imagen."
                    )
                );
            };

            fileReader.readAsDataURL(file);
        });
    }

    removeSelectedImage() {
        this.selectedImage = null;

        this.elements.imageInput.value = "";
        this.elements.avatarImage.src = "";

        this.elements.avatarImage.classList.add(
            "hidden"
        );

        this.elements.avatarInitials.classList.remove(
            "hidden"
        );

        this.elements.removeImageButton.classList.add(
            "hidden"
        );

        this.updateAvatarInitials();
    }

    updateAvatarInitials() {
        if (this.selectedImage) {
            return;
        }

        const title =
            this.elements.title.value.trim();

        if (!title) {
            this.elements.avatarInitials.textContent =
                "?";

            return;
        }

        const words = title
            .split(/\s+/)
            .filter(Boolean);

        const initials = words
            .slice(0, 2)
            .map((word) =>
                word.charAt(0).toUpperCase()
            )
            .join("");

        this.elements.avatarInitials.textContent =
            initials || "?";
    }

    updateAvatarColor() {
        const color =
            this.elements.color.value;

        this.elements.avatarPreview.style.setProperty(
            "--preview-avatar-color",
            color
        );

        this.elements.colorValue.textContent =
            color.toUpperCase();
    }

    updateNotesCounter() {
        this.elements.notesCounter.textContent =
            String(this.elements.notes.value.length);
    }

    handleDocumentKeydown(event) {
        const formIsOpen =
            !this.elements.formView.classList.contains(
                "hidden"
            );

        if (!formIsOpen) {
            return;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            this.requestClose();
        }
    }

    resetForm() {
        this.elements.form.reset();

        this.currentMode = "create";
        this.currentIdentifierId = null;
        this.selectedImage = null;

        this.elements.color.value = "#4f8cff";
        this.elements.colorValue.textContent =
            "#4F8CFF";

        this.elements.avatarPreview.style.setProperty(
            "--preview-avatar-color",
            "#4f8cff"
        );

        this.elements.avatarInitials.textContent = "?";
        this.elements.avatarInitials.classList.remove(
            "hidden"
        );

        this.elements.avatarImage.src = "";
        this.elements.avatarImage.classList.add(
            "hidden"
        );

        this.elements.removeImageButton.classList.add(
            "hidden"
        );

        this.elements.notesCounter.textContent = "0";

        this.hideMessage();
        this.clearAllFieldErrors();
        this.setSavingState(false);
    }

    setSavingState(isSaving) {
        this.isSaving = isSaving;

        this.elements.saveButton.disabled =
            isSaving;

        this.elements.cancelButton.disabled =
            isSaving;

        this.elements.closeButton.disabled =
            isSaving;

        this.elements.saveButtonText.textContent =
            isSaving
                ? "Cifrando y guardando..."
                : this.currentMode === "edit"
                    ? "Guardar cambios"
                    : "Guardar identificador";
    }

    markFieldAsInvalid(field) {
        field.classList.add("input-error");
        field.setAttribute("aria-invalid", "true");
    }

    clearFieldError(field) {
        field.classList.remove("input-error");
        field.removeAttribute("aria-invalid");
    }

    clearAllFieldErrors() {
        const fields = [
            this.elements.title,
            this.elements.website
        ];

        for (const field of fields) {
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
}

export const identifierFormController =
    new IdentifierFormController();