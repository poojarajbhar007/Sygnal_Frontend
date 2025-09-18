import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DropDownsModule } from '@progress/kendo-angular-dropdowns';
import { GetDisplayValuePipe } from '../pipe/derive-display-content.service';
import { BlockUiComponent } from './block-ui/block-ui.component';
import { ButtonComponent } from './button/button.component';
import { ConfirmationDialogComponent } from './confirmation-dialog/confirmation-dialog.component';
import { CustomDropdownFilterComponent } from './custom-dropdown-filter.component';
import { FileUploadComponent } from './file-upload/file-upload.component';
import { InputNumericComponent } from './input-numeric/input-numeric.component';
import { InputTextComponent } from './input-text/input-text.component';
import { MaterialModule } from '../modules/meterial-module';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        DropDownsModule,
        MaterialModule
    ],
    declarations: [
        BlockUiComponent,
        ButtonComponent,
        ConfirmationDialogComponent,
        FileUploadComponent,
        InputNumericComponent,
        InputTextComponent,
        CustomDropdownFilterComponent,
        GetDisplayValuePipe
    ],
    exports: [
        BlockUiComponent,
        ButtonComponent,
        ConfirmationDialogComponent,
        FileUploadComponent,
        InputNumericComponent,
        InputTextComponent,
        CustomDropdownFilterComponent,
        GetDisplayValuePipe
    ],
    providers: []
})
export class CustomComponentsModule {

}