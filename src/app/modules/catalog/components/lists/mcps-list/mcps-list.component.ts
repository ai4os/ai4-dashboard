import { BreakpointObserver } from '@angular/cdk/layout';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatToolbar } from '@angular/material/toolbar';
import { McpsStore } from '@app/modules/catalog/store/mcps.store';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map, startWith } from 'rxjs';
import { UiTextFieldComponent } from '@app/shared/components/ui/ui-text-field/ui-text-field.component';
import { UiLoaderComponent } from '@app/shared/components/ui/ui-loader/ui-loader.component';
import { UiBannerComponent } from '@app/shared/components/ui/ui-banner/ui-banner.component';
import { McpCardComponent } from '../../modules-cards/mcp-card/mcp-card.component';
import {
    Tab,
    UiTabsComponent,
} from '@app/shared/components/ui/ui-tabs/ui-tabs.component';
import { McpType } from '@app/shared/interfaces/mcp.interface';
import { MCP_REGISTRY_PAGE_SIZE } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { UiButtonComponent } from '@app/shared/components/ui/ui-button/ui-button.component';

const MOBILE_BREAKPOINT = '(max-width: 600px)';
const SEARCH_DEBOUNCE_MS = 250;
const MIN_SEARCH_LENGTH = 3; // The API rejects shorter search terms with a 422

@Component({
    selector: 'app-mcps-list',
    imports: [
        MatIcon,
        MatPaginator,
        MatToolbar,
        UiTextFieldComponent,
        TranslatePipe,
        UiLoaderComponent,
        ReactiveFormsModule,
        UiBannerComponent,
        McpCardComponent,
        UiTabsComponent,
        UiButtonComponent,
    ],
    templateUrl: './mcps-list.component.html',
    styleUrl: './mcps-list.component.scss',
    changeDetection: ChangeDetectionStrategy.Eager,
})
export class McpsListComponent implements OnInit {
    readonly store = inject(McpsStore);
    private readonly fb = inject(FormBuilder);
    private readonly breakpointObserver = inject(BreakpointObserver);
    private readonly destroyRef = inject(DestroyRef);

    // Page index of the platform-wide tab
    readonly pageIndex = signal(0);
    readonly pageSize = MCP_REGISTRY_PAGE_SIZE;
    readonly activeTab = signal<McpType>('platform-wide');

    readonly filtersForm = this.fb.nonNullable.group({
        search: '',
    });

    readonly isMobile = toSignal(
        this.breakpointObserver
            .observe(MOBILE_BREAKPOINT)
            .pipe(map((state) => state.matches)),
        { initialValue: this.breakpointObserver.isMatched(MOBILE_BREAKPOINT) }
    );

    private readonly searchTerm = toSignal(
        this.filtersForm.controls.search.valueChanges.pipe(
            debounceTime(SEARCH_DEBOUNCE_MS),
            startWith(this.filtersForm.controls.search.value)
        ),
        { initialValue: this.filtersForm.controls.search.value }
    );

    readonly platformLoading = this.store.platformLoading;
    readonly platformError = this.store.platformError;

    readonly isSelfTab = computed(() => this.activeTab() === 'self-deployed');
    readonly isSelfLoading = computed(
        () => this.isSelfTab() && this.store.selfLoading()
    );
    readonly selfError = computed(() =>
        this.isSelfTab() ? this.store.selfError() : null
    );
    readonly showMinSearchHint = computed(() => {
        const { length } = this.searchTerm().trim();
        return this.isSelfTab() && length > 0 && length < MIN_SEARCH_LENGTH;
    });

    // Platform-wide MCPs are few, so they are filtered in the browser.
    readonly filteredPlatformMcps = computed(() => {
        const search = this.searchTerm().trim().toLowerCase();

        return this.store.platformMcps().filter((mcp) => {
            const matchesSearch =
                !search ||
                mcp.id?.toLowerCase().includes(search) ||
                mcp.name.toLowerCase().includes(search) ||
                mcp.title?.toLowerCase().includes(search) ||
                mcp.description?.toLowerCase().includes(search) ||
                mcp.source.id?.toLowerCase().includes(search);
            return matchesSearch;
        });
    });

    readonly resultsFound = computed(() =>
        this.isSelfTab()
            ? this.store.selfTotal()
            : this.filteredPlatformMcps().length
    );

    readonly currentPageIndex = computed(() =>
        this.isSelfTab() ? this.store.selfPage() : this.pageIndex()
    );

    readonly pagedElements = computed(() => {
        // The API already returns a single filtered page.
        if (this.isSelfTab()) return this.store.selfDeployedMcps();

        const start = this.pageIndex() * this.pageSize;
        return this.filteredPlatformMcps().slice(start, start + this.pageSize);
    });

    get tabs(): Tab[] {
        return [
            {
                id: 'platform-wide',
                label: 'CATALOG.MCPS.PLATFORM-WIDE-TAB',
                icon: 'cloud',
            },
            {
                id: 'self-deployed',
                label: 'CATALOG.MCPS.SELF-DEPLOYED-TAB',
                icon: 'dns',
            },
        ];
    }

    onTabSelected(tabId: string): void {
        if (tabId !== 'platform-wide' && tabId !== 'self-deployed') return;

        this.activeTab.set(tabId);
        this.pageIndex.set(0);

        console.log(this.pagedElements());
    }

    onPageChange(event: PageEvent): void {
        if (this.isSelfTab()) {
            this.store.goToSelfPage(event.pageIndex);
        } else {
            this.pageIndex.set(event.pageIndex);
        }
    }

    retrySelfDeployedLoad(): void {
        this.store.retrySelfDeployedLoad();
    }

    retryPlatformLoad(): void {
        this.store.retryPlatformLoad();
    }

    ngOnInit(): void {
        const search$ = this.filtersForm.controls.search.valueChanges;

        search$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.pageIndex.set(0));

        search$
            .pipe(
                debounceTime(SEARCH_DEBOUNCE_MS),
                map((value) => value.trim()),
                map((term) => (term.length >= MIN_SEARCH_LENGTH ? term : '')),
                startWith(''),
                distinctUntilChanged(),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((term) => this.store.searchSelf(term));

        this.store.ensureLoaded();
    }
}
