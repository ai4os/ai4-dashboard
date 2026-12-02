import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
    McpRegistryPage,
    McpSummary,
} from '@app/shared/interfaces/mcp.interface';
import { catchError, map, of, Subject, switchMap, tap } from 'rxjs';
import {
    MCP_REGISTRY_PAGE_SIZE,
    McpsService,
} from '../services/mcps-service/mcps.service';

export type McpSelfError = 'failed';

interface SelfQuery {
    page: number;
    search: string;
}

interface SelfResult extends McpRegistryPage {
    error: McpSelfError | null;
}

@Injectable({ providedIn: 'root' })
export class McpsStore {
    private readonly mcpsService = inject(McpsService);

    private readonly _platformMcps = signal<McpSummary[]>([]);
    private readonly _platformLoading = signal(false);
    private readonly _platformError = signal(false);
    private loaded = false;
    private loadGeneration = 0;

    private readonly _selfDeployedMcps = signal<McpSummary[]>([]);
    private readonly _selfQuery = signal<SelfQuery>({ page: 0, search: '' });
    private readonly _selfTotal = signal(0);
    private readonly _selfLoading = signal(false);
    private readonly _selfError = signal<McpSelfError | null>(null);
    private readonly selfRequest$ = new Subject<SelfQuery>();

    readonly platformMcps = this._platformMcps.asReadonly();
    readonly platformLoading = this._platformLoading.asReadonly();
    readonly platformError = this._platformError.asReadonly();

    readonly selfDeployedMcps = this._selfDeployedMcps.asReadonly(); // Only the page currently shown, not the whole catalog
    readonly selfPage = computed(() => this._selfQuery().page);
    readonly selfTotal = this._selfTotal.asReadonly();
    readonly selfLoading = this._selfLoading.asReadonly();
    readonly selfError = this._selfError.asReadonly();

    constructor() {
        this.selfRequest$
            .pipe(
                tap((query) => {
                    this._selfQuery.set(query);
                    this._selfLoading.set(true);
                    this._selfError.set(null);
                }),
                switchMap(({ page, search }) =>
                    this.mcpsService
                        .getSelfDeployedMcpsPage(
                            page * MCP_REGISTRY_PAGE_SIZE,
                            search
                        )
                        .pipe(
                            map((result): SelfResult => ({
                                ...result,
                                error: null,
                            })),
                            catchError((_error: HttpErrorResponse) =>
                                of<SelfResult>({
                                    mcps: [],
                                    total: 0,
                                    error: 'failed',
                                })
                            )
                        )
                )
            )
            .subscribe(({ mcps, total, error }) => {
                this._selfDeployedMcps.set(mcps);
                this._selfTotal.set(total);
                this._selfError.set(error);
                this._selfLoading.set(false);
            });
    }

    ensureLoaded(): void {
        if (this.loaded || this._platformLoading()) return;
        this.fetchPlatform();
    }

    forceReload(): void {
        this.loaded = false;
        this._platformMcps.set([]);
        this.fetchPlatform();
        this.retrySelfDeployedLoad();
    }

    searchSelf(search: string): void {
        this.selfRequest$.next({ page: 0, search });
    }

    goToSelfPage(page: number): void {
        this.selfRequest$.next({ ...this._selfQuery(), page });
    }

    retrySelfDeployedLoad(): void {
        this.selfRequest$.next(this._selfQuery());
    }

    retryPlatformLoad(): void {
        this.fetchPlatform();
    }

    private fetchPlatform(): void {
        const generation = ++this.loadGeneration;
        this._platformLoading.set(true);
        this._platformError.set(false);

        this.mcpsService.getPlatformMcpsSummary().subscribe({
            next: (platform) => {
                if (generation !== this.loadGeneration) return;
                this._platformMcps.set(platform);
                this.loaded = true;
                this._platformLoading.set(false);
            },
            error: () => {
                if (generation !== this.loadGeneration) return;
                this._platformLoading.set(false);
                this._platformError.set(true);
            },
        });
    }
}
