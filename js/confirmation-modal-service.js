class ConfirmationModalService {
    constructor() {
        this.elements = {};
        this.resolvePromise = null;
        this.isOpen = false;
        this.isProcessing = false;
        this.previouslyFocusedElement = null;
        this.currentMode = "confirm";
    }

    initialize() {
        this.captureElements();
        this.attachEvents();
    }

    captureElements() {
        this.elements = {
            overlay:
                document.getElementById(
                    "confirmationModal"
                ),

            container:
                document.getElementById(
                    "confirmationModalContainer"
                ),

            icon:
                document.getElementById(
                    "confirmationModalIcon"
                ),

            title:
                document.getElementById(
                    "confirmationModalTitle"
                ),

            message:
                document.getElementById(
                    "confirmationModalMessage"
                ),

            detail:
                document.getElementById(
                    "confirmationModalDetail"
                ),

            inputContainer:
                document.getElementById(
                    "confirmationModalInputContainer"
                ),

            inputLabel:
                document.getElementById(
                    "confirmationModalInputLabel"
                ),

            input:
                document.getElementById(
                    "confirmationModalInput"
                ),

            cancelButton:
                document.getElementById(
                    "confirmationCancelButton"
                ),

            acceptButton:
                document.getElementById(
                    "confirmationAcceptButton"
                )
        };
    }

    attachEvents() {
        this.elements.cancelButton.addEventListener(
            "click",
            () => this.resolve(false)
        );

        this.elements.acceptButton.addEventListener(
            "click",
            () => this.resolve(true)
        );

        this.elements.overlay.addEventListener(
            "click",
            (event) => {
                if (
                    event.target ===
                    this.elements.overlay
                ) {
                    this.resolve(false);
                }
            }
        );

        document.addEventListener(
            "keydown",
            (event) => {
                if (!this.isOpen) {
                    return;
                }

                if (event.key === "Escape") {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    this.resolve(false);
                }
            },
            true
        );
    }

    confirm({
        title = "Confirmar acción",
        message = "¿Deseas continuar?",
        detail = "",
        icon = "⚠️",
        variant = "warning",
        acceptText = "Confirmar",
        cancelText = "Cancelar"
    } = {}) {
        this.currentMode = "confirm";

        if (this.isOpen) {
            this.close(false);
        }

        this.previouslyFocusedElement =
            document.activeElement;

        this.elements.title.textContent =
            title;

        this.elements.message.textContent =
            message;

        this.elements.icon.textContent =
            icon;

        this.elements.acceptButton.textContent =
            acceptText;

        this.elements.cancelButton.textContent =
            cancelText;

        this.elements.container.dataset.variant =
            variant;

        this.elements.detail.textContent =
            detail;

        this.elements.detail.classList.toggle(
            "hidden",
            !detail
        );

        this.elements.inputContainer.classList.add(
            "hidden"
        );

        this.elements.input.value = "";
        this.elements.overlay.classList.remove(
            "hidden"
        );

        document.body.classList.add("no-scroll");

        this.isOpen = true;
        this.isProcessing = false;

        this.setProcessing(false);

        window.setTimeout(() => {
            this.elements.cancelButton.focus();
        }, 40);

        return new Promise((resolve) => {
            this.resolvePromise = resolve;
        });
    }

    prompt({
        title = "Ingresar valor",
        message = "Ingresa el valor solicitado.",
        detail = "",
        icon = "🔐",
        variant = "warning",
        acceptText = "Aceptar",
        cancelText = "Cancelar",
        label = "Valor",
        placeholder = "Ingresa el valor",
        defaultValue = "",
        inputType = "password"
    } = {}) {
        this.currentMode = "prompt";

        if (this.isOpen) {
            this.close(false);
        }

        this.previouslyFocusedElement =
            document.activeElement;

        this.elements.title.textContent =
            title;

        this.elements.message.textContent =
            message;

        this.elements.icon.textContent =
            icon;

        this.elements.acceptButton.textContent =
            acceptText;

        this.elements.cancelButton.textContent =
            cancelText;

        this.elements.container.dataset.variant =
            variant;

        this.elements.detail.textContent =
            detail;

        this.elements.detail.classList.toggle(
            "hidden",
            !detail
        );

        this.elements.inputLabel.textContent =
            label;

        this.elements.input.type = inputType;
        this.elements.input.placeholder =
            placeholder;
        this.elements.input.value = defaultValue;
        this.elements.inputContainer.classList.remove(
            "hidden"
        );

        this.elements.overlay.classList.remove(
            "hidden"
        );

        document.body.classList.add("no-scroll");

        this.isOpen = true;
        this.isProcessing = false;

        this.setProcessing(false);

        window.setTimeout(() => {
            this.elements.input.focus();
            this.elements.input.select();
        }, 40);

        return new Promise((resolve) => {
            this.resolvePromise = (
                result,
                enteredValue = null
            ) => {
                const finalValue =
                    result === true
                        ? enteredValue ??
                          this.elements.input.value ??
                          ""
                        : null;

                this.elements.input.value = "";
                resolve(finalValue);
            };
        });
    }

    resolve(result) {
        if (
            !this.isOpen ||
            this.isProcessing
        ) {
            return;
        }

        this.close(result);
    }

    close(result = false) {
        const promiseResolver =
            this.resolvePromise;

        const enteredValue =
            this.elements.input?.value ?? "";

        this.elements.overlay.classList.add(
            "hidden"
        );

        this.elements.inputContainer.classList.add(
            "hidden"
        );

        this.elements.input.value = "";
        this.elements.input.placeholder = "";

        document.body.classList.remove("no-scroll");

        this.isOpen = false;
        this.isProcessing = false;
        this.currentMode = "confirm";

        this.setProcessing(false);

        this.resolvePromise = null;

        if (promiseResolver) {
            promiseResolver(result, enteredValue);
        }

        if (
            this.previouslyFocusedElement &&
            typeof this.previouslyFocusedElement
                .focus === "function"
        ) {
            this.previouslyFocusedElement.focus();
        }

        this.previouslyFocusedElement = null;
    }

    setProcessing(isProcessing) {
        this.isProcessing = isProcessing;

        this.elements.acceptButton.disabled =
            isProcessing;

        this.elements.cancelButton.disabled =
            isProcessing;
    }

    forceClose() {
        if (!this.isOpen) {
            return;
        }

        this.close(false);
    }
}

export const confirmationModalService =
    new ConfirmationModalService();
