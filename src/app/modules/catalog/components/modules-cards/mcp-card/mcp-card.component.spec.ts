import { ComponentFixture, TestBed } from '@angular/core/testing';
import { McpCardComponent } from './mcp-card.component';
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '@app/core/services/auth/auth.service';
import { mockedAuthService } from '@app/core/services/auth/auth-service.mock';
import { testProviders } from '@testing/test-providers';
import { By } from '@angular/platform-browser';
import { UiChipComponent } from '@app/shared/components/ui/ui-chip/ui-chip.component';
import { Router } from '@angular/router';
import { UiCardComponent } from '@app/shared/components/ui/ui-card/ui-card.component';
import { MatTooltip } from '@angular/material/tooltip';

describe('McpCardComponent', () => {
    let component: McpCardComponent;
    let fixture: ComponentFixture<McpCardComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [McpCardComponent, TranslatePipe, TranslateDirective],
            providers: [
                ...testProviders,
                { provide: AuthService, useValue: mockedAuthService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(McpCardComponent);
        component = fixture.componentInstance;
        component.type = 'platform-wide';
        component.mcp = {
            id: 'test-mcp',
            name: 'test-mcp',
            title: 'Test MCP',
            description: 'Test MCP',
            version: null,
            litellm: { status: 'healthy' },
            source: {
                type: 'unknown',
                id: null,
                status: null,
                url: null,
            },
            deployment: {
                type: 'remote',
                id: null,
                status: null,
                healthy: null,
            },
            created_at: null,
        };
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('does not show a status chip for healthy MCPs', () => {
        const statusChips = fixture.debugElement
            .queryAll(By.directive(UiChipComponent))
            .filter((chip) => chip.componentInstance.text === 'healthy');

        expect(statusChips).toHaveLength(0);
    });

    it('shows an unhealthy status and disables the MCP card with a tooltip', () => {
        fixture.componentRef.setInput('mcp', {
            ...component.mcp,
            litellm: { status: 'unhealthy' },
        });
        fixture.detectChanges();

        const statusChip = fixture.debugElement
            .queryAll(By.directive(UiChipComponent))
            .find((chip) => chip.componentInstance.text === 'unhealthy');
        const card = fixture.debugElement.query(By.directive(UiCardComponent));
        const cardTooltip = fixture.debugElement
            .queryAll(By.directive(MatTooltip))
            .find((tooltip) => tooltip.nativeElement.tagName === 'APP-UI-CARD');

        expect(statusChip).toBeDefined();
        expect(component.isDisabled).toBe(true);
        expect(component.tooltipText).toBe('CATALOG.MCPS.UNAVAILABLE');
        expect(card.componentInstance.disabled).toBe(true);
        expect(cardTooltip?.injector.get(MatTooltip).disabled).toBe(false);
    });

    it('disables self-deployed MCPs until the user is authorized', () => {
        component.type = 'self-deployed';
        component.isAuthorized = false;

        expect(component.isDisabled).toBe(true);
    });

    it('shows self_deployed MCPs as Deployable', () => {
        fixture.componentRef.setInput('mcp', {
            ...component.mcp,
            deployment: {
                ...component.mcp.deployment,
                type: 'self_deployed',
            },
        });
        fixture.detectChanges();

        const [deploymentTypeChip] = fixture.debugElement.queryAll(
            By.directive(UiChipComponent)
        );

        expect(deploymentTypeChip.componentInstance.text).toBe(
            'CATALOG.MCPS.DEPLOYABLE'
        );
    });

    it('passes the selected Registry MCP to its deployment form', () => {
        const router = TestBed.inject(Router);
        const navigate = jest.spyOn(router, 'navigate').mockResolvedValue(true);
        component.type = 'self-deployed';
        component.isAuthorized = true;
        component.mcp = {
            ...component.mcp,
            id: 'litellm-weather-id',
            name: 'weather',
            title: 'Weather MCP',
            source: {
                ...component.mcp.source,
                type: 'registry',
                id: 'com.example/weather',
            },
            deployment: {
                ...component.mcp.deployment,
                type: 'self_deployed',
            },
        };

        component.loadMcp();

        expect(navigate).toHaveBeenCalledWith(
            ['catalog/mcps/ai4os-mcp/deploy'],
            {
                state: {
                    mcpId: 'com.example/weather',
                    mcpTitle: 'Weather MCP',
                },
            }
        );
    });
});
