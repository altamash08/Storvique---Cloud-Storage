import { Modal } from "./Modal";
import { Button } from "./Button";
import { AlertCircleIcon } from "lucide-react";

export function ConfirmDialog({
    isOpen,
    onClose,
    onConfirm,
    title = "Are you sure?",
    message = "This action cannot be undone.",
    confirmText = "Delete",
    confirmVariant = "danger",
    isLoading = false,
}) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="flex items-center gap-4 mb-6">
                <div className="bg-black text-white p-2.5 border-2 border-black shrink-0">
                    <AlertCircleIcon className="size-6" />
                </div>
                <div className="text-sm font-medium uppercase tracking-wide">
                    <p className="text-gray-800 leading-relaxed">{message}</p>
                </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t-4 border-black">
                <Button variant="ghost" onClick={onClose} disabled={isLoading}>
                    Cancel
                </Button>
                <Button variant={confirmVariant} onClick={onConfirm} isLoading={isLoading}>
                    {confirmText}
                </Button>
            </div>
        </Modal>
    );
}
