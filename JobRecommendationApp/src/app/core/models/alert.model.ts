export type AlertType = 
| 'success'
| 'error'
| 'warning'
| 'info'
| 'question';

export interface ConfirmOptions {
    title: string;
    text?: string;
    confirmText?: string;
    cancelText?: string;
    icon?: AlertType;
}