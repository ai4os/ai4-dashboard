import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GenaiAssetsListComponent } from './components/genai-assets-list/genai-assets-list.component';
import { DeploymentDetailComponent } from '../deployments/components/deployment-detail/deployment-detail.component';
import { McpDeploymentDetailComponent } from './components/mcp-deployment-detail/mcp-deployment-detail.component';

const routes: Routes = [
    {
        path: '',
        component: GenaiAssetsListComponent,
        data: {
            breadcrumb: 'GenAI Assets',
        },
    },
    {
        path: 'mcp/:uuid',
        component: McpDeploymentDetailComponent,
        data: { breadcrumb: 'MCPs' },
    },
    {
        path: 'llm/:uuid',
        component: DeploymentDetailComponent,
        data: { breadcrumb: 'LLMs', type: 'tool' },
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class GenAiRoutingModule {}
