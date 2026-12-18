import {
    ComponentFixture,
    TestBed,
    discardPeriodicTasks,
    fakeAsync,
    tick,
} from '@angular/core/testing';
import { of } from 'rxjs';
import { DeploymentsService } from '@app/modules/deployments/services/deployments-service/deployments.service';
import { McpsService } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { Deployment } from '@app/shared/interfaces/deployment.interface';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';
import { mockedSnackbarService } from '@app/shared/services/snackbar/snackbar-service.mock';
import { testProviders } from '@app/shared/testing/test-providers';
import { GenaiAssetsListComponent } from './genai-assets-list.component';
import { DeploymentsTableComponent } from '@app/shared/components/deployments-table/deployments-table.component';
import { By } from '@angular/platform-browser';

describe('GenaiAssetsListComponent', () => {
    let component: GenaiAssetsListComponent;
    let fixture: ComponentFixture<GenaiAssetsListComponent>;
    let deploymentsService: {
        getTools: jest.Mock;
        deleteToolByUUID: jest.Mock;
    };
    let mcpsService: {
        getUserMcpsSummary: jest.Mock;
        deleteUserMcp: jest.Mock;
    };

    const llmDeployment: Deployment = {
        job_ID: 'llm-deployment',
        status: 'running',
        owner: 'test@example.com',
        title: 'Test LLM',
        datacenter: 'ai-ifca',
        docker_image: 'ai4oshub/ai4os-llm:latest',
        submit_time: '2025-01-01 10:00:00',
        main_endpoint: 'api',
        tool_name: 'ai4os-llm',
    };
    const otherToolDeployment: Deployment = {
        ...llmDeployment,
        job_ID: 'other-tool-deployment',
        title: 'Other tool',
        tool_name: 'ai4os-cvat',
    };

    beforeEach(async () => {
        deploymentsService = {
            getTools: jest
                .fn()
                .mockReturnValue(of([llmDeployment, otherToolDeployment])),
            deleteToolByUUID: jest
                .fn()
                .mockReturnValue(of({ status: 'success' })),
        };
        mcpsService = {
            getUserMcpsSummary: jest.fn().mockReturnValue(of([])),
            deleteUserMcp: jest.fn().mockReturnValue(of({ status: 'success' })),
        };

        await TestBed.configureTestingModule({
            imports: [GenaiAssetsListComponent],
            providers: [
                ...testProviders,
                { provide: DeploymentsService, useValue: deploymentsService },
                { provide: McpsService, useValue: mcpsService },
                { provide: SnackbarService, useValue: mockedSnackbarService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GenaiAssetsListComponent);
        component = fixture.componentInstance;
    });

    it('should show only ai4os-llm deployments in the LLM table', fakeAsync(() => {
        fixture.detectChanges();
        component.ngOnInit();
        tick(1);

        expect(component).toBeTruthy();
        expect(deploymentsService.getTools).toHaveBeenCalled();
        expect(component.llmsDataset).toHaveLength(1);
        expect(component.llmsDataset[0].uuid).toBe('llm-deployment');
        expect(component.llmsDataset[0].name).toBe('Test LLM');

        component.ngOnDestroy();
        discardPeriodicTasks();
    }));

    it('uses the MCP API identity and nested deployment fields in the table', fakeAsync(() => {
        mcpsService.getUserMcpsSummary.mockReturnValue(
            of([
                {
                    id: 'litellm-server-id',
                    name: 'com.example/weather',
                    title: 'Weather MCP',
                    description: 'Weather tools',
                    version: '1.2.0',
                    litellm: { status: 'healthy' },
                    source: {
                        type: 'registry',
                        id: 'com.example/weather',
                        status: 'active',
                        url: null,
                    },
                    deployment: {
                        type: 'remote',
                        id: null,
                        status: null,
                        healthy: null,
                    },
                    created_at: '2026-12-01T10:00:00Z',
                },
            ])
        );

        component.getMCPsList();
        tick(1);

        expect(component.mcpsDataset).toHaveLength(1);
        expect(component.mcpsDataset[0]).toMatchObject({
            uuid: 'litellm-server-id',
            name: 'Weather MCP',
            status: 'healthy',
            containerName: 'com.example/weather',
        });
        expect(component.mcpsDataset[0].creationTime).toBeTruthy();

        component.ngOnDestroy();
        discardPeriodicTasks();
    }));

    it('uses the MCP detail route and delete title for MCPs, and deployment route for LLMs', fakeAsync(() => {
        fixture.detectChanges();
        tick(1);

        const tables = fixture.debugElement.queryAll(
            By.directive(DeploymentsTableComponent)
        );
        const detailRouteBases = tables.map(
            (table) => table.componentInstance.detailRouteBase
        );

        expect(detailRouteBases).toEqual([
            '/tasks/genai/llm',
            '/tasks/genai/mcp',
        ]);
        expect(tables[0].componentInstance.deploymentType).toBe('tool');
        expect(tables[1].componentInstance.deploymentType).toBe('mcp');
        expect(tables[1].componentInstance.deleteConfirmationTitle).toBe(
            'DEPLOYMENTS.DELETE.TITLE.MCP'
        );

        component.ngOnDestroy();
        discardPeriodicTasks();
    }));
});
