import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, ViewChild, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { finalize, switchMap, delay, tap, map } from 'rxjs/operators';
import * as _ from 'underscore';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import * as _lodash from 'lodash';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { from } from 'rxjs';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';

@Component({
    selector: 'client-type-create',
    templateUrl: './client-type-create.component.html'
})

export class ClientTypeCreateComponent implements OnInit {

    private formControlNames = ['name', 'formTypes'];
    public clientTypeForm: UntypedFormGroup;
    public isViewMode: boolean = false;
    public clientTypeDetails: any;
    public clientTypeId: number;
    public agreementFormTypeList= [];
    public filteredAgreementFormTypeList= [];
    public value: any;
    private languageFile: any;
    public formHeading: string;
    @ViewChild('multiselect') public multiselect: MultiSelectComponent;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService,
        private customFieldDialog: MatDialog, private _dialogRef: MatDialogRef<ClientTypeCreateComponent>, private globalSharedService: GlobalSharedService,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngAfterViewInit() {
    }

    ngOnInit(): void {

        this.initializeFormControls();
        this.clientTypeId = this.data.clientTypeId !== null ? this.data.clientTypeId : 0;
        this.formHeading = this.clientTypeId ? this.languageFile.default.App.Dashboard.ClientType.EditClientType : this.languageFile.default.App.Dashboard.ClientType.CreateClientType;
        if(this.clientTypeId) {
            this.loadClientTypeDetails();
        }
    }

    private initializeFormControls() {

        this.clientTypeForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {

            this.clientTypeForm.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
        }, this);
    }

    loadClientTypeDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.clientTypeController + 'GetClientTypeById';
        var params: any = {
            clientTypeId: this.clientTypeId == null ? 0 : this.clientTypeId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data
                        if (!_.isEmpty(data.returnObject)) {
                            this.clientTypeDetails = data.returnObject;
                            this.getReferenceData();
                            this.bindInitialFormData(this.clientTypeDetails);
                        }
                    }
                    this.blockUIService.stopBlockUILoader();
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }


    getReferenceData() {
        var referenceData = this.clientTypeDetails.referenceData;

        this.agreementFormTypeList = referenceData;
        //this.filteredAgreementFormTypeList = referenceData;
    }

    bindInitialFormData(data: any) {
       
        if (!_.isEmpty(data)) {
            if (!_.isEmpty(data.clientTypeDetails)) {
                this.clientTypeForm.patchValue(data.clientTypeDetails);

                if (!_.isEmpty(data.clientTypeDetails?.agreementFormTypeDetailsList)) {
                    var savedFormTypes = [];
                    _.each(data.clientTypeDetails.agreementFormTypeDetailsList, function (formType, i) {
                        var filteredClientType = this.agreementFormTypeList.filter(f => f.value == formType.formHeaderId.toString());
                        if (filteredClientType.length > 0) {
                            var obj = { value: String(formType.formHeaderId), name: filteredClientType[0].name };

                            savedFormTypes.push(obj);
                        }
                    }, this);
                    this.clientTypeForm.get('formTypes').patchValue(savedFormTypes);

                }
            }
        }
    }

    public isItemSelected(itemValue: string): boolean {
        return this.clientTypeForm.get('formTypes').value?.some(item => item.value === itemValue);
    }

    bindDataToBeSaved(saveData: any) {
        var saveDataObj = {};

        saveData['id'] = this.clientTypeId == null ? 0 : Number(this.clientTypeId);

        var agreementFormTypes: any[] = [];
        _.each(saveData['formTypes'], function (formType, i) {
            var obj = {
                formHeaderId: Number(formType['value'])
            };
            agreementFormTypes.push(obj);
        });

        saveData['agreementFormTypeDetailsList'] = agreementFormTypes;
        saveDataObj['clientTypeDetails'] = saveData;

        return saveDataObj;
    }

    public saveClientTypeDetails() {

        this.formHandlerService.formValidation(this.clientTypeForm);
        if (this.clientTypeForm.valid) {
            this.blockUIService.startBlockUILoader();
            var saveObj = this.clientTypeForm.getRawValue();

            var dataToBeSaved = this.bindDataToBeSaved(saveObj);
            const url = this.configs.clientTypeController + 'SaveClientTypeDetails';
            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});

                            if (this.clientTypeId == null) {
                                this.clientTypeId = data.returnObject?.clientTypeDetails?.id;
                            }                       
                            this._dialogRef.close(true);
                            this.globalSharedService.initClientTypeUpdated(true);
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
            this.router.navigate(['./dashboard/settings/client-type/add', { clientTypeId: this.clientTypeId }]);
        else
            this.router.navigate(['./dashboard/settings/client-type']);
    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}