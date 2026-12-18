import { MediaMatcher } from '@angular/cdk/layout';
import {
    ChangeDetectorRef,
    Component,
    OnInit,
    OnDestroy,
    ChangeDetectionStrategy,
    inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BreadcrumbComponent } from 'xng-breadcrumb';
import { McpDeployment } from '@app/shared/interfaces/mcp.interface';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';
import { UiLoaderComponent } from '@app/shared/components/ui/ui-loader/ui-loader.component';
import { UiBannerComponent } from '@app/shared/components/ui/ui-banner/ui-banner.component';
import { UiCardComponent } from '@app/shared/components/ui/ui-card/ui-card.component';
import {
    ChipVariant,
    UiChipComponent,
} from '@app/shared/components/ui/ui-chip/ui-chip.component';
import {
    UiTabsComponent,
    Tab,
} from '@app/shared/components/ui/ui-tabs/ui-tabs.component';

@Component({
    selector: 'app-mcp-deployment-detail',
    standalone: true,
    templateUrl: './mcp-deployment-detail.component.html',
    styleUrl: './mcp-deployment-detail.component.scss',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        TranslatePipe,
        BreadcrumbComponent,
        UiLoaderComponent,
        UiBannerComponent,
        UiCardComponent,
        UiChipComponent,
        UiTabsComponent,
        DatePipe,
    ],
})
export class McpDeploymentDetailComponent implements OnInit, OnDestroy {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly snackbarService = inject(SnackbarService);
    translateService = inject(TranslateService);
    changeDetectorRef = inject(ChangeDetectorRef);
    media = inject(MediaMatcher);

    constructor() {
        this.mobileQuery = this.media.matchMedia('(max-width: 650px)');
        this._mobileQueryListener = () =>
            this.changeDetectorRef.detectChanges();
        this.mobileQuery.addEventListener('change', this._mobileQueryListener);
    }

    uuid = '';
    mcp: McpDeployment | undefined;
    isLoading = false;

    mobileQuery: MediaQueryList;
    private readonly _mobileQueryListener: () => void;

    get tabs(): Tab[] {
        return [{ id: 'overview', label: 'DEPLOYMENTS.OVERVIEW.TITLE' }];
    }

    activeTabId = 'overview';
    private requestedTabId: string | null = null;

    onTabChange(tabId: string): void {
        this.activeTabId = tabId;
        this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { tab: tabId === 'overview' ? null : tabId },
            queryParamsHandling: 'merge',
            replaceUrl: true,
        });
    }

    private applyRequestedTab(): void {
        if (
            this.requestedTabId &&
            this.tabs.some((t) => t.id === this.requestedTabId)
        ) {
            this.activeTabId = this.requestedTabId;
        }
        this.requestedTabId = null;
    }

    ngOnInit(): void {
        this.uuid = this.route.snapshot.paramMap.get('uuid') ?? '';
        this.requestedTabId = this.route.snapshot.queryParamMap.get('tab');

        if (!this.uuid) {
            return;
        }

        this.isLoading = true;
        const resolvedMcp = this.resolveMcpFromNavigationOrCache(this.uuid);

        if (!resolvedMcp) {
            this.snackbarService.openError("Couldn't find the requested MCP.");
            this.isLoading = false;
            return;
        }

        this.handleMcpLoaded(resolvedMcp);
        this.isLoading = false;
    }

    ngOnDestroy(): void {
        this.mobileQuery.removeEventListener(
            'change',
            this._mobileQueryListener
        );
    }

    private resolveMcpFromNavigationOrCache(
        uuid: string
    ): McpDeployment | undefined {
        const navState = this.router.currentNavigation()?.extras.state as
            { mcp?: McpDeployment } | undefined;
        const historyState = history.state as
            { mcp?: McpDeployment } | undefined;

        if (navState?.mcp?.id === uuid) {
            return navState.mcp;
        }
        if (historyState?.mcp?.id === uuid) {
            return historyState.mcp;
        }

        try {
            const rawCache = sessionStorage.getItem('mcps_summary_map');
            if (!rawCache) {
                return undefined;
            }
            const parsed = JSON.parse(rawCache) as Record<
                string,
                McpDeployment
            >;
            return parsed[uuid];
        } catch {
            return undefined;
        }
    }

    private handleMcpLoaded(mcp: McpDeployment): void {
        this.mcp = {
            ...mcp,
            description:
                mcp.description && mcp.description.trim() !== ''
                    ? mcp.description
                    : '-',
        };
        this.applyRequestedTab();
    }

    getStatusChipVariant(): ChipVariant {
        const status = this.mcp?.litellm?.status;
        const statusMap: Record<string, ChipVariant> = {
            healthy: 'success-solid',
            reachable: 'primary-solid',
            unhealthy: 'danger-solid',
            unknown: 'default-solid',
        };
        return status
            ? (statusMap[status] ?? 'secondary-1-solid')
            : 'secondary-1-solid';
    }
}
