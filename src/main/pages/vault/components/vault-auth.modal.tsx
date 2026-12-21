import Modal from '@components/modal';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import VaultAuthPartial from './vault-auth.partial';

export default function VaultAuthModal() {
    const isOpen = useVaultTokenStore((state) => state.isLoginModalOpen);
    const closeLoginModal = useVaultTokenStore((state) => state.closeLoginModal);

    const handleClose = () => {
        closeLoginModal();
        window.history.back();
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose}>
            <VaultAuthPartial onSuccess={closeLoginModal} />
        </Modal>
    );
}
