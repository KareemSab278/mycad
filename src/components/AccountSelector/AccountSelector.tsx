import * as C from '../../components';

type MachineFilterEntry = {
    account: { account_id: string; company_name: string };
    machine: { model_code: string };
};

type AccountSelectorProps = {
    mode?: 'accounts';
    loadingAccount: boolean;
    accountError: string;
    accounts: { account_id: string; company_name: string }[];
    selectedAccountId: string;
    changeAccount: (accountId: string) => void;
} | {
    mode: 'machines';
    machines: MachineFilterEntry[];
    showFilters: boolean;
    selectedAccount: string;
    setSelectedAccount: (accountId: string) => void;
    selectedModel: string;
    setSelectedModel: (model: string) => void;
};

export const AccountSelector = (props: AccountSelectorProps) => {
    if (props.mode === 'machines') {
        const accounts = [...new Map(
            props.machines.map(({ account }) => [account.account_id, account]),
        ).values()];
        const modelFilters = [...new Set(
            props.machines.map(({ machine }) => machine.model_code.trim() || 'Unknown model'),
        )].sort((first, second) => first.localeCompare(second));

        return props.showFilters ? (
            <C.Box title="Select an Account or Model">
                {accounts.length > 1 && (
                    <C.Selector
                        label="Filter by account"
                        placeholder="All accounts"
                        options={[
                            { label: 'All accounts', value: '' },
                            ...accounts.map((account) => ({
                                label: `${account.account_id} - ${account.company_name}`,
                                value: account.account_id,
                            })),
                        ]}
                        value={props.selectedAccount}
                        onValueChange={props.setSelectedAccount}
                    />
                )}

                {modelFilters.length > 1 && (
                    <C.Selector
                        label="Filter by model"
                        placeholder="All models"
                        options={[
                            { label: 'All models', value: '' },
                            ...modelFilters.map((model) => ({ label: model, value: model })),
                        ]}
                        value={props.selectedModel}
                        onValueChange={props.setSelectedModel}
                    />
                )}
            </C.Box>
        ) : null;
    }

    const { loadingAccount, accountError, accounts, selectedAccountId, changeAccount } = props;

    return (
        <C.Box title="Select an account">
            {loadingAccount ? (
                <C.Loader />
            ) : accountError ? (
                <C.Typography text={accountError} variant="caption" />
            ) : accounts.length === 0 ? (
                <C.Typography text="No linked business accounts were found." variant="caption" />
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
                    text={`${accounts[0].account_id} · ${accounts[0].company_name}`}
                    variant="caption"
                />
            )}
        </C.Box>
    );
};

export default AccountSelector;