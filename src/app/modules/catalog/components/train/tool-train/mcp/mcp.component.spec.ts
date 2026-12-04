import { ComponentFixture, TestBed } from '@angular/core/testing';
import { McpComponent } from './mcp.component';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { McpsService } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';
import { of } from 'rxjs';
import { testProviders } from '@app/shared/testing/test-providers';
import { MockStepperFormComponent } from '@app/shared/mocks/stepper-form.component.mock';
import { StepperFormComponent } from '../../stepper-form/stepper-form.component';

const mcpConfiguration = {
    general: {
        mcp_id: {
            name: 'MCP Registry ID',
            value: '',
            description: 'Official Registry identifier',
        },
    },
    hardware: {
        cpu_num: {
            name: 'Number of CPUs',
            value: 1,
            range: [1, 10],
            description: 'CPU allocation',
        },
        ram: {
            name: 'RAM memory (in MB)',
            value: 1024,
            range: [512, 40000],
            description: 'Memory allocation',
        },
        disk: {
            name: 'Disk memory (in MB)',
            value: 2048,
            range: [1000, 50000],
            description: 'Disk allocation',
        },
    },
};

describe('McpComponent', () => {
    let component: McpComponent;
    let fixture: ComponentFixture<McpComponent>;
    const mcpsService = {
        getUserMcpConfiguration: jest
            .fn()
            .mockReturnValue(of(mcpConfiguration)),
        deployUserMcp: jest.fn(),
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [McpComponent, RouterModule.forRoot([])],
            providers: [
                ...testProviders,
                { provide: McpsService, useValue: mcpsService },
                {
                    provide: SnackbarService,
                    useValue: {
                        openError: jest.fn(),
                        openSuccess: jest.fn(),
                    },
                },
                {
                    provide: ActivatedRoute,
                    useValue: {
                        parent: {
                            params: of({ id: 'ai4os-mcp' }),
                        },
                    },
                },
            ],
        })
            .overrideComponent(McpComponent, {
                remove: { imports: [StepperFormComponent] },
                add: { imports: [MockStepperFormComponent] },
            })
            .compileComponents();

        fixture = TestBed.createComponent(McpComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('loads the MCP ID and hardware defaults from the MCP configuration API', () => {
        expect(mcpsService.getUserMcpConfiguration).toHaveBeenCalled();
        expect(component.generalConfDefaultValues.mcp_id?.value).toBe('');
        expect(component.hardwareConfDefaultValues.cpu_num.value).toBe(1);
        expect(component.hardwareConfDefaultValues.ram.value).toBe(1024);
        expect(component.hardwareConfDefaultValues.disk.value).toBe(2048);
    });

    it('sends the entered title with the MCP deployment request', () => {
        Object.defineProperty(component, 'mcpId', { value: 'registry/server' });
        Object.defineProperty(component, 'generalConfFormCmp', {
            value: {
                getPayload: jest
                    .fn()
                    .mockReturnValue({ title: 'Custom MCP title' }),
            },
        });
        Object.defineProperty(component, 'hardwareConfFormCmp', {
            value: {
                getPayload: jest
                    .fn()
                    .mockReturnValue({ cpu_num: 2, ram: 2048 }),
            },
        });
        mcpsService.deployUserMcp.mockReturnValue(of({}));

        component.onSubmit();

        expect(mcpsService.deployUserMcp).toHaveBeenCalledWith(
            'self_deployed',
            expect.objectContaining({
                general: expect.objectContaining({
                    title: 'Custom MCP title',
                    mcp_id: 'registry/server',
                }),
            })
        );
    });
});
