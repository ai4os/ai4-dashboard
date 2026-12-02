import { UiTableColumn } from '@app/shared/components/ui/ui-table/ui-table.component';
import { DeploymentTableRow } from '@app/shared/interfaces/deployment.interface';

export const mcpIdColumn: UiTableColumn<DeploymentTableRow> = {
    key: 'name',
    label: 'GENAI.ID',
    sticky: true,
    sortable: true,
    minWidth: '200px',
};

export const mcpNameColumn: UiTableColumn<DeploymentTableRow> = {
    key: 'containerName',
    label: 'GENAI.MCP-NAME',
    minWidth: '230px',
};
