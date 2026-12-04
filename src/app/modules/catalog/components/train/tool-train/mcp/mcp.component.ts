import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    OnInit,
    ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { McpsService } from '@app/modules/catalog/services/mcps-service/mcps.service';
import { McpConfiguration } from '@app/shared/interfaces/mcp.interface';
import {
    ModuleGeneralConfiguration,
    ModuleHardwareConfiguration,
    TrainModuleRequest,
} from '@app/shared/interfaces/module.interface';
import { SnackbarService } from '@app/shared/services/snackbar/snackbar.service';
import { switchMap } from 'rxjs';
import {
    GeneralConfFormComponent,
    ShowGeneralFormField,
} from '../../../conf-forms/general-conf-form/general-conf-form.component';
import {
    HardwareConfFormComponent,
    ShowHardwareField,
} from '../../../conf-forms/hardware-conf-form/hardware-conf-form.component';
import { StepperFormComponent } from '../../stepper-form/stepper-form.component';

@Component({
    selector: 'app-mcp',
    templateUrl: './mcp.component.html',
    styleUrl: './mcp.component.scss',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        StepperFormComponent,
        ReactiveFormsModule,
        GeneralConfFormComponent,
        HardwareConfFormComponent,
    ],
})
export class McpComponent implements OnInit {
    private readonly mcpsService = inject(McpsService);
    private readonly formBuilder = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly snackbarService = inject(SnackbarService);
    private readonly destroyRef = inject(DestroyRef);

    private readonly navigationState =
        this.router.lastSuccessfulNavigation()?.extras.state;
    readonly mcpId = this.navigationState?.['mcpId'] as string | undefined;
    title = (this.navigationState?.['mcpTitle'] as string | undefined) ?? 'MCP';

    readonly step1Title = 'CATALOG.CONF-FORMS.GENERAL.TITLE';
    readonly step2Title = 'CATALOG.CONF-FORMS.HARDWARE.TITLE';

    showHelp = false;
    showLoader = false;

    readonly generalConfForm: FormGroup = this.formBuilder.group({});
    readonly hardwareConfForm: FormGroup = this.formBuilder.group({});

    generalConfDefaultValues!: ModuleGeneralConfiguration;
    hardwareConfDefaultValues!: ModuleHardwareConfiguration;

    readonly showGeneralFields: ShowGeneralFormField = {
        descriptionInput: false,
        serviceToRunChip: false,
        titleInput: true,
        co2EmissionsInput: false,
        serviceToRunPassInput: false,
        dockerImageInput: false,
        dockerTagSelect: false,
        infoButton: false,
        datacenterSelect: false,
    };

    readonly showHardwareFields: ShowHardwareField = {
        cpu_num: true,
        ram: true,
        disk: true,
        gpu_num: false,
        gpu_type: false,
    };

    ngOnInit(): void {
        this.loadConfiguration();
    }

    private loadConfiguration(): void {
        const parentParams = this.route.parent?.params;
        if (!parentParams) {
            return;
        }

        parentParams
            .pipe(
                switchMap(() => {
                    this.showLoader = true;
                    return this.mcpsService.getMcpConfiguration();
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: (configuration: McpConfiguration) => {
                    this.generalConfDefaultValues = configuration.general;
                    this.hardwareConfDefaultValues = configuration.hardware;
                    this.showLoader = false;
                },
                error: () => {
                    this.snackbarService.openError(
                        "Couldn't load the MCP configuration. Please try again later."
                    );
                    this.showLoader = false;
                },
            });
    }

    showHelpButtonChange(checked: boolean): void {
        this.showHelp = checked;
    }

    @ViewChild(HardwareConfFormComponent)
    hardwareConfFormCmp!: HardwareConfFormComponent;
    @ViewChild(GeneralConfFormComponent)
    generalConfFormCmp!: GeneralConfFormComponent;

    onSubmit(): void {
        this.showLoader = true;

        const request: TrainModuleRequest = {
            general: {
                ...this.generalConfFormCmp.getPayload(),
                mcp_id: this.mcpId,
            },
            hardware: this.hardwareConfFormCmp.getPayload(),
        };

        this.mcpsService.deployUserMcp('self_deployed', request).subscribe({
            next: () => {
                this.showLoader = false;
                this.router.navigate(['/tasks/genai']).then((navigated) => {
                    if (navigated) {
                        this.snackbarService.openSuccess(
                            `${this.mcpId} deployment started. This may take some time.`
                        );
                    }
                });
            },
            error: () => {
                this.showLoader = false;
                this.snackbarService.openError(
                    `Error while deploying MCP "${this.mcpId}"`
                );
            },
        });
    }
}
