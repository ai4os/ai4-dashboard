import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    DestroyRef,
    inject,
    Input,
    OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatTooltip } from '@angular/material/tooltip';
import { AuthService } from '@app/core/services/auth/auth.service';
import { UiCardComponent } from '@app/shared/components/ui/ui-card/ui-card.component';
import { UiChipComponent } from '@app/shared/components/ui/ui-chip/ui-chip.component';
import { McpType, McpSummary } from '@app/shared/interfaces/mcp.interface';
import { TranslatePipe } from '@ngx-translate/core';
import { MarkdownComponent } from 'ngx-markdown';
import { MatIcon } from '@angular/material/icon';
import { UiButtonComponent } from '@app/shared/components/ui/ui-button/ui-button.component';
import { environment } from '@environments/environment';
import { Router } from '@angular/router';
import { ConditionalTooltipDirective } from '@app/shared/directives/conditional-tooltip.directive';
import { McpsService } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { TrainModuleRequest } from '@app/shared/interfaces/module.interface';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';

@Component({
    selector: 'app-mcp-card',
    templateUrl: './mcp-card.component.html',
    styleUrl: './mcp-card.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatTooltip,
        MarkdownComponent,
        UiCardComponent,
        UiChipComponent,
        TranslatePipe,
        MatIcon,
        UiButtonComponent,
        ConditionalTooltipDirective,
    ],
})
export class McpCardComponent implements OnInit {
    private readonly mcpsService = inject(McpsService);
    private readonly snackbarService = inject(SnackbarService);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly changeDetectorRef = inject(ChangeDetectorRef);

    @Input({ required: true }) type!: McpType;
    @Input({ required: true }) mcp!: McpSummary;

    isAuthorized = false;

    get status(): string | null {
        return this.mcp.litellm.status ?? this.mcp.source.status;
    }

    get logoSrc(): string {
        return `../../../assets/images/mcps/${this.mcp.name}.svg`;
    }

    get isHealthy(): boolean {
        return this.status !== 'unhealthy';
    }

    get isDisabled(): boolean {
        return (
            (this.type === 'self-deployed' && !this.isAuthorized) ||
            !this.isHealthy
        );
    }

    get tooltipText(): string {
        if (!this.isHealthy) {
            return 'CATALOG.MCPS.UNAVAILABLE';
        }
        if (this.type === 'self-deployed' && !this.isAuthorized) {
            return 'CATALOG.COMMON.UNAUTHORIZED';
        }
        return '';
    }

    get deploymentTypeLogo(): string {
        switch (this.mcp.deployment.type) {
            case 'remote':
                return 'cloud';
            case 'self_deployed':
                return 'rocket_launch';
            default:
                return 'help';
        }
    }

    ngOnInit(): void {
        this.authService.userProfile$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((profile) => {
                if (profile) {
                    this.isAuthorized =
                        this.authService.isAuthenticated() &&
                        profile.isAuthorized;
                    this.changeDetectorRef.markForCheck();
                }
            });
    }

    loadMcp(): void {
        if (this.isDisabled) {
            return;
        }

        // platform-wide
        if (this.type === 'platform-wide') {
            const baseUrl =
                environment.name === 'prod'
                    ? 'https://genai.cloud.ai4eosc.eu'
                    : 'https://genai.dev.ai4eosc.eu';

            // TODO: check if this url is ready when uploading to production
            const url = `${baseUrl}/chat?model=${encodeURIComponent(this.mcp.id)}`;
            window.open(url);
        } else {
            // self-deployed
            const mcpType = this.mcp.deployment.type;
            const registryId = this.mcp.source.id ?? this.mcp.name;
            const request: TrainModuleRequest = {
                general: {
                    mcp_id: registryId,
                },
            };

            const title = this.mcp.title ?? this.mcp.id;

            if (mcpType === 'self_deployed') {
                // deployable
                this.router.navigate(['catalog/mcps/ai4os-mcp/deploy'], {
                    state: {
                        mcpId: registryId,
                        mcpTitle: this.mcp.title,
                    },
                });
            } else {
                // remote or hybrid
                this.router.navigate(['/tasks/genai']);
                this.mcpsService.deployUserMcp(mcpType, request).subscribe({
                    next: () => {
                        this.snackbarService.openSuccess(
                            `${title} deployment started. This may take some time.`
                        );
                    },
                    error: () =>
                        this.snackbarService.openError(
                            'Error while deploying ' + title
                        ),
                });
            }
        }
    }
}
