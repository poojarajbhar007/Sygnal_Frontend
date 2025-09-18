import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { NgxPermissionsModule } from 'ngx-permissions';
import { KendoModule } from './kendo-module';
import { MaterialModule } from './meterial-module';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

@NgModule({
    imports: [
        CommonModule, KendoModule, MaterialModule, TranslateModule, NgxPermissionsModule, FlexLayoutModule, FormsModule, ReactiveFormsModule
    ],
    declarations: [],
    exports: [
        CommonModule, KendoModule, MaterialModule, TranslateModule, NgxPermissionsModule, FlexLayoutModule, FormsModule, ReactiveFormsModule
    ],
    providers: []
})
export class GenericSharedModule {

}