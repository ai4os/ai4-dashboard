import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GenAiRoutingModule } from './genai-routing.module';
import { GenaiAssetsListComponent } from './components/genai-assets-list/genai-assets-list.component';

@NgModule({
    imports: [CommonModule, GenAiRoutingModule, GenaiAssetsListComponent],
})
export class GenAiModule {}
