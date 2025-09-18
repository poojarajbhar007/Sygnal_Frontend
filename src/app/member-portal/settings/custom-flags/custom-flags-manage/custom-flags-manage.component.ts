import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import * as _ from 'underscore';
import { finalize } from 'rxjs/operators';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
    selector: 'custom-flags-manage',
    templateUrl: './custom-flags-manage.component.html'
})

export class CustomFlagsCreateComponent implements OnInit {

    private formControlNames = ['name', 'isActive'];
    public customFlagsForm: UntypedFormGroup;
    public isViewMode: string = 'false';
    public customFlagId: number;
    private languageFile: any;
    public formHeading: string;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService, private _dialogRef: MatDialogRef<CustomFlagsCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {

        this.initializeFormControls();
        this.customFlagId = this.data.id !== null ? this.data.id : 0 ;
        this.isViewMode = this.data.isView;

        if (this.customFlagId) {
            this.loadCustomFlagsDetails();
        }
        this.formHeading = this.customFlagId ? this.languageFile.default.App.Dashboard.CustomFlags.EditCustomFlags : this.languageFile.default.App.Dashboard.CustomFlags.CreateCustomFlags;

        if (this.isViewMode == 'true')
            this.customFlagsForm.disable();
    }

    private initializeFormControls() {

        this.customFlagsForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName == 'isActive')
                this.customFlagsForm.addControl(controlName, new UntypedFormControl(true, [Validators.required]));
            else
                this.customFlagsForm.addControl(controlName, new UntypedFormControl('', [Validators.required]));
        }, this);

    }

    loadCustomFlagsDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.customFlagController + 'GetById';

        var params: any = { customFlagId: this.customFlagId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindSavedData(data.returnObject);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    bindSavedData(data: any) {
        this.customFlagsForm.patchValue(data);
    }

    saveCustomFlags() {
        this.formHandlerService.formValidation(this.customFlagsForm);

        if (this.customFlagsForm.valid) {

            var saveObj = this.customFlagsForm.getRawValue();
            saveObj['id'] = this.customFlagId == null ? 0 : Number(this.customFlagId);
            const url = this.configs.customFlagController + 'Save';
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {                                                        
                            if (this.customFlagId == null) {
                                this.notificationService.sucess();
                                this.customFlagId = data.returnObject.id;
                            }
                            else{
                                this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                            }
                            this._dialogRef.close(true);
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });
        }
    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}