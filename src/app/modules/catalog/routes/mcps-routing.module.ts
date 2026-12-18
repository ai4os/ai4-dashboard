import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { McpsListComponent } from '../components/lists/mcps-list/mcps-list.component';
import { AuthenticationGuard } from '@app/core/guards/authentication.guard';
import { ModuleDetailViewComponent } from '../views/module-detail-view/module-detail-view.component';
import { ToolTrainComponent } from '../views/tool-train-view/tool-train.component';

const routes: Routes = [
    {
        path: '',
        component: McpsListComponent,
        data: { breadcrumb: 'MCPs' },
    },
    {
        path: ':id',
        component: ModuleDetailViewComponent,
        data: { breadcrumb: { skip: true } },
        children: [
            {
                path: 'deploy',
                canActivate: [AuthenticationGuard],
                component: ToolTrainComponent,
                data: { breadcrumb: 'Deploy' },
            },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class McpsRoutingModule {}
