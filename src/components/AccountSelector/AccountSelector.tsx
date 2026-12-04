import * as C from '../../components';

type AccountSelectorProps = {
    loadingAccount: boolean;
    accountError: string;
    accounts: { account_id: string; company_name: string }[];
    selectedAccountId: string;
    changeAccount: (accountId: string) => void;
};

export const AccountSelector = ({
    loadingAccount,
    accountError,
    accounts,
    selectedAccountId,
    changeAccount,
}: AccountSelectorProps) => {
    const selectedAccount = accounts.find((account) => account.account_id === selectedAccountId)
        ?? accounts[0];

    return (
        <C.Box
            title={accounts.length === 1 ? 'Selected account' : 'Select an account'}
            description={accounts.length > 1 ? "Select the account you want to use across the app" : undefined}
        >
            {loadingAccount ? (
                <C.Loader />
            ) : accountError ? (
                <C.Typography text={accountError} variant="caption" />
            ) : accounts.length === 0 ? (
                <C.Typography text="Seems like there are no accounts available." variant="caption" />
            ) : accounts.length > 1 ? (
                <C.Selector
                    options={accounts.map((account) => ({
                        label: `${account.account_id} - ${account.company_name}`,
                        value: account.account_id,
                    }))}
                    value={selectedAccountId}
                    onValueChange={changeAccount}
                />
            ) : (
                <C.Typography
                    text={selectedAccount
                        ? `${selectedAccount.account_id} · ${selectedAccount.company_name}`
                        : 'Seems like there are no accounts available.'}
                    variant="caption"
                />
            )}
        </C.Box>
    );
};

export default AccountSelector;