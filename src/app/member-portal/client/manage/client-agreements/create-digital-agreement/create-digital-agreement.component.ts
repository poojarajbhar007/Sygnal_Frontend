import { Component, OnInit } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { UntypedFormGroup, UntypedFormControl, UntypedFormBuilder, UntypedFormArray } from '@angular/forms';
import { DataService } from 'src/shared/services/global/data.service';
import { ActivatedRoute, Router } from '@angular/router';
import { Configuration } from 'src/shared/utilities/configuration';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { MatDialog } from '@angular/material/dialog';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { CalendarService } from 'src/shared/services/global/calendar.service';
import { DateAdapter } from '@angular/material/core';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { AgreementHeader } from 'src/app/member-portal/agreement/agreement-manage/models/agreement-header.model';
import { AgreementStatusType, ClientTypes, DateFormat } from 'src/shared/constants/constant';
import { AgreementStatus } from 'src/app/member-portal/agreement/agreement-manage/models/agreement-status.model';
import * as _ from 'underscore';
import { User } from 'src/shared/models/user-model-general';
import { finalize } from 'rxjs/operators';


@Component({
    selector: 'app-create-digital-agreement',
    templateUrl: './create-digital-agreement.component.html',
    styleUrls: ['./create-digital-agreement.component.scss'],
})
export class CreateDigitalAgreementComponent implements OnInit {
    receivedObject: any;
    public manageAgreementForm: UntypedFormGroup;
    formHeaderId: number;
    formHeaderAnswersId: number = 0;
    formHeader: any;
    isSaveClicked = false;
    public dynamicForm: UntypedFormGroup;
    public clientTypes: LookupDetails[];
    agreementId: number;
    currentAgreement: AgreementHeader = new AgreementHeader();
    public clientHeaderObj = {};
    loggedInUser: string;
    minEndDate: Date;
    currentClientName: string;
    private languageFileObject: any;

    agreementDataLoaded: boolean = false;
    clientId: number;
    payload: any;
    agreementCreated: any;
    clientUserId: any;
    viewMode: boolean = false;
    clientTypeId: number;
    agreementLocationsId: any;
    agreementStates: any;
    public digitalDoctypeId;
    public viewDialog;
    public isAgreementViewable: boolean = false;
    constructor(
        private _dataService: DataService,
        private route: ActivatedRoute,
        private router: Router,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public dialog: MatDialog,
        private formBuilder: UntypedFormBuilder,
        private formHandlerService: FormHandlerService,
        private calendar: CalendarService,
        private dateAdapter: DateAdapter<Date>,
        private dialogComponent: MatDialog
    ) {
        this.languageFileObject = this.configService.languageFileObject;
        this.dateAdapter.setLocale(DateFormat);

    }

    ngOnInit(): void {
        this.route.paramMap.subscribe(params => {
            const encodedData = params.get('id');
            if (encodedData) {
                const decodedData = JSON.parse(decodeURIComponent(encodedData));
                this.receivedObject = decodedData;
                this.clientId = this.receivedObject.clientId
                this.agreementId = this.receivedObject.agreementId
                this.clientUserId = this.receivedObject.clientUserId
                this.viewMode = this.receivedObject.viewMode
                this.clientTypeId = this.receivedObject.clientTypeId
                this.viewDialog = this.receivedObject.viewDialog
                this.isAgreementViewable = this.receivedObject.isAgreementViewable
            }
        });
        this.initializeFormControls();
        if (this.agreementId > 0)
            this.getAgreement();
        else {
            this.getClientAgreementType();
        }
        this.currentAgreement.user = new User();
        this.currentAgreement.agreementStatus = new AgreementStatus();
    }

    private initializeFormControls() {
        this.manageAgreementForm = new UntypedFormGroup({});
    }

    getClientAgreementType() {
        const url = this.configService.agreementController + "getClientAgreementType/" + this.clientId;
        var params: any = {
        };
        this._dataService
            .getAllByGet<any>(url, params)
            .subscribe(data => {
                if (data != null && !_.isEmpty(data.returnObject)) {
                    this.formHeaderId = data.returnObject.HccTFormHeaderId == null ? 0 : parseInt(data.returnObject.HccTFormHeaderId);
                    this.agreementDataLoaded = true;
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }


    sectionArray(): UntypedFormArray {
        return this.manageAgreementForm.get('formHeaderSection') as UntypedFormArray

    }
    componentArray(sectionIndex: number): UntypedFormArray {
        return this.sectionArray().at(sectionIndex).get('formHeaderViewSectionComponent') as UntypedFormArray
    }
    clearForms(): void {
        var formsections = this.manageAgreementForm.value.formHeaderSection.length
        for (let i = 0; i < formsections; i++) {
            var formarr = this.componentArray(i)
            for (let i = 0; i < formarr.controls.length; i++) {
                var newFormGrp = formarr.controls[i];
                var id = newFormGrp.value.formHeaderSectionComponentId.toString();
                var newFormArr = newFormGrp.get(id) as UntypedFormArray
                newFormArr.reset();
            }
        }
    }

    saveAgreement() {
        const model = this.manageAgreementForm.getRawValue();
        this.isSaveClicked = true;

        if (this.manageAgreementForm.valid) {

            this.blockUIService.startBlockUILoader();

            const actionUrl = this.configService.agreementController + "SaveAgreement"
            let agreementHeader: AgreementHeader = JSON.parse(JSON.stringify(this.currentAgreement));
            agreementHeader.agreementStatus = null;

            agreementHeader.user = null;
            agreementHeader.userId = this.clientUserId;

            let formValues: AgreementHeader = this.manageAgreementForm.getRawValue();
            const dynamicFormData = this.formHandlerService.refineFormData(formValues);

            agreementHeader.formHeaderView = dynamicFormData;
            if (agreementHeader.formHeaderView)
                agreementHeader.formHeaderView.id = this.formHeaderAnswersId;

            agreementHeader.clientTypeId = formValues.clientTypeId == undefined ? this.clientTypeId : formValues.clientTypeId;

            agreementHeader.startDate = this.receivedObject.startDate;
            agreementHeader.endDate = this.receivedObject.endDate;
            if (this.clientTypeId == ClientTypes.ndis) {
                agreementHeader.statesId = this.receivedObject.stateId.value;
                agreementHeader.agreementLocationId = this.receivedObject.agreementLocationsId.value;
            }

            if (this.clientTypeId == ClientTypes.cdc && this.receivedObject.endDate == "Invalid date") {
                agreementHeader.endDate = null;
            }
            agreementHeader.formHeaderAnswersId = this.formHeaderAnswersId === 0 ? null : this.formHeaderAnswersId;


            this._dataService.getAllByPost<any>(actionUrl, agreementHeader)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;
                    if (data != null) {

                        if (!data.isError) {
                            if (this.agreementId === undefined) {
                                this.agreementId = data.returnObject.id;

                            }

                            this.agreementId = data.returnObject.id;
                            this.currentAgreement = data.returnObject;
                            this.formHeaderAnswersId = this.currentAgreement.formHeaderAnswersId === null ? data.returnObject.formHeaderAnswersId : this.currentAgreement.formHeaderAnswersId;
                            this.manageAgreementForm.patchValue(this.currentAgreement);
                            this.notificationService.sucess(null);
                            this.redirectAfterSave();
                        }
                        else {
                            this.notificationService.error("Sorry template is not available");
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                },
                    error => {
                        this.notificationService.error(null);
                    });
        }
        else {
            this.validateAllFormFields(this.manageAgreementForm);
        }
    }



    validateAllFormFields(formGroup: UntypedFormGroup) {
        Object.keys(formGroup.controls).forEach(field => {
            const control = formGroup.get(field);
            if (control instanceof UntypedFormControl) {
                control.markAsTouched({ onlySelf: true });
            } else if (control instanceof UntypedFormGroup) {
                this.validateAllFormFields(control);
            }
        });
    }

    agreementComplete() {
        if (this.manageAgreementForm.valid) {
            this.currentAgreement.agreementStatusId = AgreementStatusType.AgreementComplete;
            this.saveAgreement();
        }
        else {
            this.validateAllFormFields(this.manageAgreementForm);
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllRequiredField, title: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllHeader });
        }
    }

    getAgreement() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.agreementController + this.configService.getAgreement;
        const params = { 'id': this.agreementId };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.currentAgreement = data.returnObject;
                        this.formHeaderAnswersId = this.currentAgreement.formHeaderAnswersId ? this.currentAgreement.formHeaderAnswersId : 0;
                        this.getGetFormHeader();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
        if (this.viewDialog) {
            this.digitalDoctypeId = 2; // Digital Agreement
        }
        else {
            this.digitalDoctypeId = 0; // set 0 for route parameters
        }
    }
    navigateToPreviousStage() {
        this.router.navigate([`./dashboard/client/manage/${this.clientId}`, { isBack: true, tabIndex: 6, doctypeId:this.digitalDoctypeId, agreementId: this.agreementId}]);
    }
    redirectAfterSave() {
        this.router.navigate([`./dashboard/client/manage/${this.clientId}`, { tabIndex: 6 }]);
    }
    getGetFormHeader() {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getFormHeader;
        const params: any = {
            "agreementHeaderId": this.agreementId || 0,
            "formCategoryId": 1 //Agreement
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.formHeader = data.returnObject;
                        this.formHeaderId = data.returnObject.id;
                        this.agreementDataLoaded = true;

                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

}



