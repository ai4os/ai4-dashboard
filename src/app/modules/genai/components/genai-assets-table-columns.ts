import { UiTableColumn } from '@app/shared/components/ui/ui-table/ui-table.component';
import { DeploymentTableRow } from '@app/shared/interfaces/deployment.interface';

export const mcpTitleColumn: UiTableColumn<DeploymentTableRow> = {
    key: 'name',
    label: 'GENAI.NAME',
    minWidth: '230px',
    sticky: true,
    sortable: true,
};

export const mcpNameColumn: UiTableColumn<DeploymentTableRow> = {
    key: 'containerName',
    label: 'GENAI.MCP',
    minWidth: '230px',
};
