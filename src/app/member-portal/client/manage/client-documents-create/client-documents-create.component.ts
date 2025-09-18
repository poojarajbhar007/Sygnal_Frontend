import { Component, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { AbstractControl, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, ValidatorFn, Validators } from '@angular/forms';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { ChangeStatusDialogComponent } from 'src/app/member-portal/incidents/incidents-create/change-status-dialog/change-status-dialog.component';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { Configuration } from 'src/shared/utilities/configuration';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { MatDialog } from '@angular/material/dialog';
import { DataService } from 'src/shared/services/global/data.service';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';
import { SharedCustomComponentsModule } from 'src/app/member-portal/components/shared-custom-components.module';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentStatus } from 'src/shared/constants/constant';
import moment from 'moment';

@Component({
    selector: 'app-client-documents-create',
    standalone: true,
    imports: [GenericSharedModule, SharedPipeModule, SharedCustomComponentsModule],
    templateUrl: './client-documents-create.component.html',
    styleUrl: './client-documents-create.component.scss'
})
export class ClientDocumentsCreateComponent {

    public isViewMode: boolean = false;
    public documentId: any;
    public clientId: number;
    public documentForm: UntypedFormGroup;
    public clientDocumentPrimaryForm: UntypedFormGroup;
    public clientList: LookupDetails[];
    public documentHeaderStatusList: LookupDetails[];
    public formAnswerDetailsId: number = 0;
    public primaryFormId: number = 0;
    public primaryFormDetailId: number = 0;
    public isSaveClicked: boolean = false;
    public isClosed: boolean = false;
    public documentHeaderStatusId: number = DocumentStatus.UnderReview;
    public changeStatusAllowed: boolean = false;
    private languageFileObject: any;
    public id = 0;
    public formStatus;
    public documentStatus = DocumentStatus;
    public formGroup: UntypedFormGroup;
    public todayDate: Date = moment(new Date().setHours(0, 0, 0, 0)).utcOffset(0, false).toDate();
    @ViewChild('multiselect') public multiselect: MultiSelectComponent;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configService: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private configs: Configuration, private fb: UntypedFormBuilder, private confirmationDialog: MatDialog,
    ) {
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {
            this.primaryFormId = this.primaryFormId ? this.primaryFormId : (params['formId'] ? params['formId'] : 0);
            this.documentId = params['documentId'] ? params['documentId'] : 0;
            this.clientId = params['clientId'] ? params['clientId'] : 0
            this.id = params['formHeaderAnswerId'] ? params['formHeaderAnswerId'] : 0;
        })

        this.getReferenceData();

        this.clientDocumentPrimaryForm = new UntypedFormGroup({});
        this.documentForm = this.fb.group({
        });
        this.formGroup = new UntypedFormGroup(
            {
                reviewerActionDueDate: new UntypedFormControl("", [Validators.required])
            },
            { validators: this.dateValidation() }
        );
        if (this.documentId > 0) {
            this.isViewMode = true;
            this.changeFormEnableStatus();
        }

        this.loadClientDocumentDetails();
        this.handlePermission();
    }

    getReferenceData() {
        var documentRefData = this.route.snapshot.data['referenceData']['returnObject'];
        if (documentRefData && documentRefData !== null) {
            this.documentHeaderStatusList = _.sortBy(_.where(documentRefData, { typeId: ReferenceDataTypes.DOCUMENT_HEADER_STATUS }) as IReferenceData[], 'name');
        }
    }

    public isItemSelected(itemValue: string, controlName: string): boolean {
        if (this.documentForm.get(controlName).value)
            return this.documentForm.get(controlName).value?.some(item => item.referenceId === itemValue);
        else
            return null;
    }

    bindInitialFormData(clientDocumentDetails: any) {
        if (clientDocumentDetails) {
            this.formGroup.controls.reviewerActionDueDate.patchValue(new Date(clientDocumentDetails.reviewDueDate));
            if (clientDocumentDetails.dynamicFormId) {
                this.primaryFormDetailId = clientDocumentDetails.dynamicFormDetailId;
                this.primaryFormId = clientDocumentDetails.dynamicFormId;
                this.documentHeaderStatusId = clientDocumentDetails.clientDocumentHeaderStatusId;
                const matchedStatus = this.documentHeaderStatusList.find(
                    s => s.value == clientDocumentDetails.clientDocumentHeaderStatusId
                );

                this.formStatus = matchedStatus ? matchedStatus.name : null;
                if (clientDocumentDetails.clientDocumentHeaderStatusId == DocumentStatus.Retired) {
                    this.isClosed = true;
                    this.isViewMode = true;
                    this.changeFormEnableStatus();
                }

            }
        }
        else {
            const matchedStatus = this.documentHeaderStatusList.find(
                s => s.value == DocumentStatus.UnderReview
            );

            this.formStatus = matchedStatus ? matchedStatus.name : null;
        }
    }

    loadClientDocumentDetails() {

        this.blockUIService.startBlockUILoader();

        const url = this.configs.clientController + this.configs.getClientDocumentDetails + "?clientDocumentHeaderId=" + parseInt(this.documentId, 10);
        this._dataService.getAllByGet<any>(url, null)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindInitialFormData(data.returnObject.savedClientDocumentDetails);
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

    bindDataToBeSaved(saveData: any) {
        let saveDataObj: any = {};
        saveData['id'] = this.documentId ? this.documentId : 0;
        saveDataObj = saveData;
        const dynamicFormData = this.formHandlerService.refineFormData(this.clientDocumentPrimaryForm.getRawValue());
        saveDataObj['dynamicFormResponse'] = dynamicFormData;
        saveDataObj['clientId'] = this.clientId;
        saveDataObj['reviewDueDate'] = moment(this.formGroup.get('reviewerActionDueDate')?.value).utcOffset(0, true).format();
        return saveDataObj;
    }

    saveDocumentDetails(isSubmitted: boolean) {
        this.isSaveClicked = true;
        this.formGroup.get('reviewerActionDueDate')?.markAsTouched();
        this.formHandlerService.formValidation(this.documentForm);
        if (this.documentForm.valid && this.clientDocumentPrimaryForm.valid && this.formGroup.valid) {

            this.blockUIService.startBlockUILoader();
            var formData = this.documentForm.getRawValue();

            var dataToBeSaved = this.bindDataToBeSaved(formData);

            const url = this.configs.clientController + this.configs.saveClientDocumentDetails;
            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;

                    if (data !== null) {
                        if (!data.isError) {
                            if (!_.isEmpty(data.returnObject)) {
                                this.notificationService.sucess();
                                if (this.documentId == 0) {
                                    this.documentId = data.returnObject.id;
                                    this.primaryFormDetailId = data.returnObject.dynamicFormDetailId;
                                    this.primaryFormId = data.returnObject.dynamicFormId;
                                }
                                this.isViewMode = true;
                                this.changeFormEnableStatus();
                                this.navigateToRoute(true);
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
        else {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.ClientDocuments.MissingMandatoryFields);
        }
        this.formValidation(this.clientDocumentPrimaryForm);
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    changeFormEnableStatus() {
        if (this.isViewMode) {
            this.formGroup.disable();
            this.documentForm.disable();
            this.clientDocumentPrimaryForm.disable();
        }
        else {
            this.formGroup.enable();
            this.documentForm.enable();
            this.clientDocumentPrimaryForm.enable();
        }
    }

    navigateToRoute(isReRoute?: boolean) {
        if (isReRoute) {
            this.router.navigate(
                ['/dashboard/client/manage/client-document-create', this.clientId, this.primaryFormId, this.documentId, this.primaryFormDetailId]
            );
        } else {
            this.router.navigate([`/dashboard/client/manage/${this.clientId}`]);
        }
    }

    changeStatus() {

        if (this.documentId > 0) {
            const dialogRef = this.confirmationDialog.open(ChangeStatusDialogComponent, {
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            });
            dialogRef.componentInstance.isClientDoc = true;
            dialogRef.componentInstance.headerId = this.documentId;
            dialogRef.componentInstance.headerStatusList = this.documentHeaderStatusList.filter(
                status => status.value != DocumentStatus.Retired
            );
            dialogRef.componentInstance.selectedStatus = this.documentHeaderStatusId;
            dialogRef.componentInstance.formHeaderid = this.primaryFormId;
            dialogRef.disableClose = true;
            dialogRef.afterClosed().subscribe(result => {
                this.documentHeaderStatusId = dialogRef.componentInstance.selectedStatus;
                const matchedStatus = this.documentHeaderStatusList.find(
                    s => s.value == this.documentHeaderStatusId
                );

                this.formStatus = matchedStatus ? matchedStatus.name : null;

                if (result == DocumentStatus.Retired) {
                    this.isClosed = true;
                    this.isViewMode = true;
                    this.changeFormEnableStatus();
                }
                else {
                    this.isClosed = false;
                }
            });

        }
    }

    handlePermission() {

        this.permissionsService.hasPermission(PermissionList.ManageDocument).then((success) => {
            if (!success) {
                this.changeStatusAllowed = true;
            }
            else
                this.changeStatusAllowed = true;
        })
    }

    showConfirmationDialog(isSave: any) {
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, {
            data: {
                message: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDocuments.SaveConfirmatiomMsg,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result === true) {
                this.saveDocumentDetails(isSave);
            }
        });
    }

    navigateToPreviousStage() {
        this.router.navigate([`./dashboard/client/manage/${this.clientId}`, { isBack: true, tabIndex: 7}]);
    }

    private dateValidation(): ValidatorFn {
        return (formGroup: AbstractControl) => {
            const reviewerActionDueDate = formGroup.get('reviewerActionDueDate')?.value;
            if (reviewerActionDueDate) {
                if (reviewerActionDueDate < this.todayDate) {
                    return { offBoardingInvalid: true };
                }
                return null;
            };
        }
    }
}
