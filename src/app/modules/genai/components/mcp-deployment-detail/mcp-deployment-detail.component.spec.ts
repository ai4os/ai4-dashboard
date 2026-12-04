import {
    ComponentFixture,
    TestBed,
    discardPeriodicTasks,
    fakeAsync,
    tick,
} from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { McpsService } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';
import { testProviders } from '@app/shared/testing/test-providers';
import { of, throwError } from 'rxjs';
import { McpDeploymentDetailComponent } from './mcp-deployment-detail.component';

describe('McpDeploymentDetailComponent', () => {
    let component: McpDeploymentDetailComponent;
    let fixture: ComponentFixture<McpDeploymentDetailComponent>;
    let getUserMcpsSummary: jest.Mock;
    let openError: jest.Mock;
    const uuid = 'litellm-server-id';

    const mcp = {
        id: 'litellm-server-id',
        name: 'com.example/weather',
        title: 'Weather MCP',
        description: 'Weather tools',
        version: '1.2.0',
        litellm: { status: 'healthy' as const },
        source: {
            type: 'registry' as const,
            id: 'com.example/weather',
            status: 'active' as const,
            url: null,
        },
        deployment: {
            type: 'remote' as const,
            id: null,
            status: null,
            healthy: null,
        },
        created_at: '2026-12-01T10:00:00Z',
    };

    beforeEach(async () => {
        TestBed.overrideComponent(McpDeploymentDetailComponent, {
            set: {
                template: '<div>{{ mcp?.title }} {{ mcp?.source?.id }}</div>',
            },
        });

        getUserMcpsSummary = jest.fn().mockReturnValue(of([mcp]));
        openError = jest.fn();

        await TestBed.configureTestingModule({
            imports: [McpDeploymentDetailComponent],
            providers: [
                ...testProviders,
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: {
                            paramMap: {
                                get: (name: string) =>
                                    name === 'uuid' ? uuid : null,
                            },
                            queryParamMap: { get: () => null },
                        },
                    },
                },
                { provide: McpsService, useValue: { getUserMcpsSummary } },
                { provide: SnackbarService, useValue: { openError } },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(McpDeploymentDetailComponent);
        component = fixture.componentInstance;
    });

    it('stops loading and stores details after the MCP is loaded', fakeAsync(() => {
        component.ngOnInit();
        tick(1);

        expect(getUserMcpsSummary).toHaveBeenCalledTimes(1);
        expect(component.mcp).toEqual(mcp);
        expect(component.isLoading).toBe(false);
        fixture.destroy();
        discardPeriodicTasks();
    }));

    it('reports an MCP that is missing from the user list', fakeAsync(() => {
        getUserMcpsSummary.mockReturnValue(of([]));

        component.ngOnInit();
        tick(1);

        expect(component.mcp).toBeUndefined();
        expect(component.isLoading).toBe(false);
        expect(openError).toHaveBeenCalledWith(
            "Couldn't find the requested MCP."
        );
        fixture.destroy();
        discardPeriodicTasks();
    }));

    it('stops loading and reports errors from the MCP API', fakeAsync(() => {
        getUserMcpsSummary.mockReturnValue(
            throwError(() => new Error('API error'))
        );

        component.ngOnInit();
        tick(1);

        expect(component.mcp).toBeUndefined();
        expect(component.isLoading).toBe(false);
        expect(openError).toHaveBeenCalledWith(
            "Couldn't load MCP details. Please try again later."
        );
        fixture.destroy();
        discardPeriodicTasks();
    }));
});
