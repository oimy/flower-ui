export const getTokenHeader = (token: string) => {
    return { 'X-Vault-Token': token };
};
