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
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
    selector: 'item-type-create',
    templateUrl: './item-type-create.component.html'
})

export class ItemTypeCreateComponent implements OnInit {

    private formControlNames = ['name', 'isActive'];
    public itemTypeForm: UntypedFormGroup;
    public itemTypeId: number;
    private languageFile: any;
    public formHeading: string;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService, private _dialogRef: MatDialogRef<ItemTypeCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.itemTypeId = this.data.itemTypeId ? this.data.itemTypeId : null;
        this.initializeFormControls();
        if (this.itemTypeId) {
            this.loadItemTypeDetails();
        }
        this.formHeading = this.itemTypeId ? this.languageFile.default.App.Dashboard.ItemType.EditItemType : this.languageFile.default.App.Dashboard.ItemType.CreateItemType;

        if (this.data.isViewMode == 'true') {
            this.itemTypeForm.disable();
        }
    }

    private initializeFormControls() {

        this.itemTypeForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName == 'isActive')
                this.itemTypeForm.addControl(controlName, new UntypedFormControl(true, [Validators.required]));
            else
                this.itemTypeForm.addControl(controlName, new UntypedFormControl('', [Validators.required]));
        }, this);
        
    }
   
    loadItemTypeDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.itemBuilderController + 'GetItemTypeById';

        var params: any = { itemTypeId: this.itemTypeId };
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
        this.itemTypeForm.patchValue({
            name: data.name,
            isActive: data.isActive
        });
    }

    saveItemType() {
        this.formHandlerService.formValidation(this.itemTypeForm);

        if (this.itemTypeForm.valid) {
            this.blockUIService.startBlockUILoader();
            var saveObj = this.itemTypeForm.getRawValue();
            saveObj['id'] = this.itemTypeId == null ? 0 : Number(this.itemTypeId);
            const url = this.configs.itemBuilderController +'SaveItemTypeDetails';
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {                            
                            if (this.itemTypeId == null) {
                                this.notificationService.sucess();
                                this.itemTypeId = data.returnObject.id;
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

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/settings/item-type/add', { itemTypeId: this.itemTypeId, isView: false }]);
        else
            this.router.navigate(['./dashboard/settings/item-type']);
    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}