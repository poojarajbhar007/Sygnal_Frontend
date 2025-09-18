import { NgModule } from '@angular/core';
import { ButtonsModule, ChipModule } from '@progress/kendo-angular-buttons';
import { ChartsModule } from '@progress/kendo-angular-charts';
import { DateInputsModule } from '@progress/kendo-angular-dateinputs';
import { DialogModule } from '@progress/kendo-angular-dialog';
import { DropDownsModule } from '@progress/kendo-angular-dropdowns';
import { EditorModule } from '@progress/kendo-angular-editor';
import { ExcelModule, GridModule } from '@progress/kendo-angular-grid';
import { InputsModule } from '@progress/kendo-angular-inputs';
import { IntlModule } from '@progress/kendo-angular-intl';
import { LabelModule } from '@progress/kendo-angular-label';
import { LayoutModule } from "@progress/kendo-angular-layout";
import { MenuModule } from '@progress/kendo-angular-menu';
import { PagerModule } from '@progress/kendo-angular-pager';
import { PDFExportModule } from '@progress/kendo-angular-pdf-export';
import { PopupModule } from '@progress/kendo-angular-popup';
import { SchedulerModule } from '@progress/kendo-angular-scheduler';
import { TooltipModule, TooltipsModule } from "@progress/kendo-angular-tooltip";
import { TreeListModule } from '@progress/kendo-angular-treelist';
import { UploadsModule } from '@progress/kendo-angular-upload';


const kendoModules: any[] = [
    GridModule,
    DropDownsModule,
    UploadsModule,
    ExcelModule,
    DateInputsModule,
    PopupModule,
    IntlModule,
    EditorModule,
    SchedulerModule,
    ChipModule,
    ButtonsModule,
    DialogModule,
    PagerModule,
    LabelModule,
    PDFExportModule,
    InputsModule,
    LayoutModule,
    TooltipsModule,
    TooltipModule,
    MenuModule,
    ChartsModule,
    TreeListModule
];

@NgModule({
    imports: kendoModules,
    exports: kendoModules
})

export class KendoModule { }