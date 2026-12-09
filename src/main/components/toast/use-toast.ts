import { toast } from './toast-api';
import type { ToastApi } from './toast-api';

export function useToast(): ToastApi {
    return toast;
}
