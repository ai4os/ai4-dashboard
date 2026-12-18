import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    inject,
    OnDestroy,
    OnInit,
} from '@angular/core';
import { UiBannerComponent } from '@app/shared/components/ui/ui-banner/ui-banner.component';
import { DeploymentsTableComponent } from '@app/shared/components/deployments-table/deployments-table.component';
import { MediaMatcher } from '@angular/cdk/layout';
import {
    deploymentStatusColumn,
    deploymentCreationTimeColumn,
    deploymentActionsColumn,
    deploymentContainerColumn,
    deploymentNameColumn,
} from '@app/shared/components/deployments-table/deployment-table-columns';
import { UiTableColumn } from '@app/shared/components/ui/ui-table/ui-table.component';
import {
    Deployment,
    DeploymentTableRow,
} from '@app/shared/interfaces/deployment.interface';
import { pollWhileActive } from '@app/shared/utils/pollWhileActive';
import { TranslatePipe } from '@ngx-translate/core';
import { Subject } from 'rxjs';
import { McpDeployment } from '@app/shared/interfaces/mcp.interface';
import { formatDate } from '@app/shared/utils/formatDate';
import { mcpNameColumn, mcpTitleColumn } from '../genai-assets-table-columns';
import { McpsService } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';
import { DeploymentsService } from '@app/modules/deployments/services/deployments-service/deployments.service';

@Component({
    selector: 'app-genai-assets-list',
    imports: [UiBannerComponent, DeploymentsTableComponent, TranslatePipe],
    templateUrl: './genai-assets-list.component.html',
    styleUrl: './genai-assets-list.component.scss',
    changeDetection: ChangeDetectionStrategy.Eager,
})
export class GenaiAssetsListComponent implements OnInit, OnDestroy {
    private readonly mcpsService = inject(McpsService);
    private readonly deploymentsService = inject(DeploymentsService);
    private readonly snackbarService = inject(SnackbarService);
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly media = inject(MediaMatcher);

    constructor() {
        this.mobileQuery = this.media.matchMedia('(max-width: 650px)');
        this._mobileQueryListener = () =>
            this.changeDetectorRef.detectChanges();
        this.mobileQuery.addEventListener('change', this._mobileQueryListener);
    }

    mcpColumns: UiTableColumn<DeploymentTableRow>[] = [
        mcpTitleColumn,
        mcpNameColumn,
        deploymentStatusColumn,
        deploymentCreationTimeColumn,
        deploymentActionsColumn,
    ];

    llmColumns: UiTableColumn<DeploymentTableRow>[] = [
        deploymentNameColumn,
        deploymentStatusColumn,
        deploymentContainerColumn,
        {
            key: 'gpus',
            label: 'DEPLOYMENTS.GPUS',
            align: 'center',
            width: '120px',
        },
        {
            key: 'power_w',
            label: 'POWER (W)',
            align: 'center',
            sortable: true,
            width: '120px',
        },
        {
            key: 'energy_wh',
            label: 'ENERGY (Wh)',
            align: 'center',
            sortable: true,
            width: '120px',
        },
        {
            key: 'carbon_g',
            label: 'CARBON (g)',
            align: 'center',
            sortable: true,
            width: '120px',
        },
        {
            key: 'water_l',
            label: 'WATER (L)',
            align: 'center',
            sortable: true,
            width: '120px',
        },
        deploymentCreationTimeColumn,
        deploymentActionsColumn,
    ];

    readonly llmDetailRouteBase = '/tasks/genai/llm';
    readonly mcpDetailRouteBase = '/tasks/genai/mcp';

    isLLMsTableLoading = false;
    isMCPsTableLoading = false;

    llmsDataset: DeploymentTableRow[] = [];
    mcpsDataset: DeploymentTableRow[] = [];

    mobileQuery: MediaQueryList;
    private readonly _mobileQueryListener: () => void;
    private readonly unsub = new Subject<void>();

    ngOnInit(): void {
        this.llmsDataset = [];
        this.mcpsDataset = [];
        this.getLLMsList();
        this.getMCPsList();
    }

    getLLMsList() {
        this.isLLMsTableLoading = true;
        pollWhileActive(
            () => this.deploymentsService.getTools(),
            this.unsub
        ).subscribe((tools: Deployment[]) => {
            const updatedLLMsDataset: DeploymentTableRow[] = [];
            this.isLLMsTableLoading = false;

            tools
                .filter((tool) => tool.tool_name === 'ai4os-llm')
                .forEach((tool) => {
                    const row: DeploymentTableRow = {
                        uuid: tool.job_ID,
                        name: tool.title,
                        status: tool.status,
                        containerName: tool.docker_image,
                        gpus: tool.resources?.gpu_num ?? '-',
                        creationTime: formatDate(tool.submit_time),
                        endpoints: tool.endpoints,
                        mainEndpoint: tool.main_endpoint,
                        datacenter: tool.datacenter,
                    };
                    if (tool.error_msg) {
                        row.error_msg = tool.error_msg;
                    }
                    updatedLLMsDataset.push(row);
                });

            if (
                JSON.stringify(this.llmsDataset) !==
                JSON.stringify(updatedLLMsDataset)
            ) {
                this.llmsDataset = updatedLLMsDataset;
            }
        });
    }

    removeLlm(uuid: string) {
        this.deploymentsService.deleteToolByUUID(uuid).subscribe({
            next: (response) => {
                if (response?.status === 'success') {
                    this.llmsDataset = this.llmsDataset.filter(
                        (deployment) => deployment.uuid !== uuid
                    );
                    this.snackbarService.openSuccess(
                        'Successfully deleted llm with uuid: ' + uuid
                    );
                } else {
                    this.snackbarService.openError(
                        'Error deleting llm with uuid: ' + uuid
                    );
                }
            },
            error: () => {
                this.snackbarService.openError(
                    'Error deleting llm with uuid: ' + uuid
                );
            },
        });
    }

    /**     MCPS METHODS     **/
    private readonly mcpById = new Map<string, McpDeployment>();

    getMCPsList() {
        this.isMCPsTableLoading = true;
        pollWhileActive(
            () => this.mcpsService.getUserMcpsSummary(),
            this.unsub
        ).subscribe((mcpsList: McpDeployment[]) => {
            const updatedMCPsDataset: DeploymentTableRow[] = [];
            this.mcpById.clear();
            this.isMCPsTableLoading = false;

            mcpsList.forEach((mcp: McpDeployment) => {
                this.mcpById.set(mcp.id, mcp);

                const row: DeploymentTableRow = {
                    uuid: mcp.id,
                    name: mcp.title,
                    status:
                        mcp.deployment.status ??
                        mcp.litellm.status ??
                        undefined,
                    containerName: mcp.name,
                    creationTime: mcp.created_at
                        ? formatDate(mcp.created_at)
                        : '',
                };
                updatedMCPsDataset.push(row);
            });

            sessionStorage.setItem(
                'mcps_summary_map',
                JSON.stringify(Object.fromEntries(this.mcpById))
            );

            if (
                JSON.stringify(this.mcpsDataset) !==
                JSON.stringify(updatedMCPsDataset)
            ) {
                this.mcpsDataset = updatedMCPsDataset;
            }
        });
    }

    removeMcp(id: string) {
        const title = this.mcpsDataset.find((mcp) => mcp.uuid === id)!.name;
        this.mcpsService.deleteUserMcp(id).subscribe({
            next: () => {
                this.mcpsDataset = this.mcpsDataset.filter(
                    (mcp) => mcp.uuid !== id
                );
                this.snackbarService.openSuccess(
                    'Successfully deleted MCP with ID: ' + title
                );
            },
            error: () => {
                this.snackbarService.openError(
                    'Error deleting MCP with ID: ' + title
                );
            },
        });
    }

    /**     SHARED METHODS     **/
    ngOnDestroy(): void {
        this.unsub.next();
        this.unsub.complete();
    }
}
