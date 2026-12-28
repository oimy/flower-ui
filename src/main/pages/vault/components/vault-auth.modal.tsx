import Modal from '@components/modal';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import VaultAuthPartial from '../partials/vault-auth.partial';

export default function VaultAuthModal() {
    const isOpen = useVaultTokenStore((state) => state.isLoginModalOpen);
    const closeLoginModal = useVaultTokenStore((state) => state.closeLoginModal);

    return (
        <Modal isOpen={isOpen} label="Vault 로그인" onClose={closeLoginModal}>
            <VaultAuthPartial onCancel={closeLoginModal} />
        </Modal>
    );
}
