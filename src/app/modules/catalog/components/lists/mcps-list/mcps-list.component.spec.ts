import { ComponentFixture, TestBed } from '@angular/core/testing';
import { McpsListComponent } from './mcps-list.component';
import { McpsStore } from '@app/modules/catalog/store/mcps.store';
import { AuthService } from '@app/core/services/auth/auth.service';
import { mockedAuthService } from '@app/core/services/auth/auth-service.mock';
import { testProviders } from '@testing/test-providers';
import { signal } from '@angular/core';
import { fakeAsync, tick } from '@angular/core/testing';

describe('McpsListComponent', () => {
    let component: McpsListComponent;
    let fixture: ComponentFixture<McpsListComponent>;
    const store = {
        platformMcps: signal([
            {
                id: 'mcp-1',
                name: 'platform-mcp',
                title: 'Platform Title',
                description: 'Platform MCP',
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
            },
        ]).asReadonly(),
        selfDeployedMcps: signal([
            {
                id: 'mcp-2',
                name: 'self-mcp',
                title: 'Self Title',
                description: 'Self-deployed MCP',
                version: null,
                litellm: { status: null },
                source: {
                    type: 'registry',
                    id: 'self-mcp',
                    status: 'active',
                    url: null,
                },
                deployment: {
                    type: 'self_deployed',
                    id: null,
                    status: null,
                    healthy: null,
                },
                created_at: null,
            },
        ]).asReadonly(),
        platformLoading: signal(false).asReadonly(),
        platformError: signal(false).asReadonly(),
        selfPage: signal(0).asReadonly(),
        selfTotal: signal(40).asReadonly(),
        selfLoading: signal(false).asReadonly(),
        selfError: signal(null).asReadonly(),
        ensureLoaded: jest.fn(),
        searchSelf: jest.fn(),
        goToSelfPage: jest.fn(),
        retrySelfDeployedLoad: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        await TestBed.configureTestingModule({
            imports: [McpsListComponent],
            providers: [
                ...testProviders,
                { provide: McpsStore, useValue: store },
                { provide: AuthService, useValue: mockedAuthService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(McpsListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('loads the first self-deployed page on init', () => {
        expect(store.searchSelf).toHaveBeenCalledTimes(1);
        expect(store.searchSelf).toHaveBeenCalledWith('');
    });

    it('shows the server page and total on the self-deployed tab', () => {
        component.onTabSelected('self-deployed');

        expect(component.pagedElements().map((mcp) => mcp.id)).toEqual([
            'mcp-2',
        ]);
        expect(component.resultsFound()).toBe(40);
    });

    it('asks the store for another self-deployed page', () => {
        component.onTabSelected('self-deployed');

        component.onPageChange({ pageIndex: 2, pageSize: 16, length: 40 });

        expect(store.goToSelfPage).toHaveBeenCalledWith(2);
    });

    it('ignores tab ids that are not configured', () => {
        component.onTabSelected('unknown');

        expect(component.activeTab()).toBe('platform-wide');
    });

    it('filters platform MCPs in the browser', fakeAsync(() => {
        component.filtersForm.controls.search.setValue('platform title');
        tick(250);
        expect(component.pagedElements().map((mcp) => mcp.id)).toEqual([
            'mcp-1',
        ]);

        component.filtersForm.controls.search.setValue('platform-mcp');
        tick(250);
        expect(component.pagedElements().map((mcp) => mcp.id)).toEqual([
            'mcp-1',
        ]);

        component.filtersForm.controls.search.setValue('nothing');
        tick(250);
        expect(component.pagedElements()).toEqual([]);
    }));

    it('only sends searches of 3 or more characters', fakeAsync(() => {
        component.filtersForm.controls.search.setValue(' github ');
        tick(250);
        expect(store.searchSelf).toHaveBeenLastCalledWith('github');

        component.filtersForm.controls.search.setValue('gi');
        tick(250);
        expect(store.searchSelf).toHaveBeenLastCalledWith('');
    }));
});
