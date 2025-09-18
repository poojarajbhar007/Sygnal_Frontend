import { OnInit, Component } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import * as _ from 'underscore';
import { finalize, take } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { DatePipe } from '@angular/common';
import { Constants } from '../../../../shared/constants/constant'

@Component({
    selector: 'agreement-form',
    templateUrl: './agreement-form.component.html'
})

export class AgreementFormComponent implements OnInit {

    public formGroup: UntypedFormGroup;
    public agreementFormGroup: UntypedFormGroup;
    public isViewMode: boolean = false;
    public agreementFormId: string;
    public formId: string;
    private agreementHeaderId: string;
    private originalAgreementFormId: number;
    public userId: number;
    public formAnswerDetailsId: number;
    public isFormSubmitted: boolean = false;
    public isSaveClicked = false;
    public isToBeReviewed: boolean = false;
    public isReviewedRequired: boolean = false;
    public isReviewAllowed: boolean = false;
    public minDate: Date;
    private languageFileObject: any;
    public isRevieweNow: boolean = true;
    public isRevieweSave: boolean = false;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService, private confirmationDialog: MatDialog,
        public datepipe: DatePipe, private configService: Configuration
    ) {
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {

        const today = new Date();
        this.minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        this.formGroup = new UntypedFormGroup({});
        this.agreementFormGroup = new UntypedFormGroup({
            isReviewRequired: new UntypedFormControl(false),
            reviewDueDate: new UntypedFormControl('')
        });

        this.route.params.subscribe(params => {
            this.agreementFormId = params['agreementFormId'];
            this.agreementHeaderId = params['agreementId'];
            this.formAnswerDetailsId = params['formAnswerId'] ? params['formAnswerId'] : 0;
            this.formId = params['formId'];
            this.userId = params['userId'];
            this.originalAgreementFormId = this.originalAgreementFormId ? this.originalAgreementFormId : (params['originalAgreementFormId'] ? params['originalAgreementFormId'] : 0);

        })
        if (this.agreementFormId !== '') { //|| this.formAnswerDetailsId !== 0
            this.isViewMode = true;
            this.changeFormEnableStatus();
        }

        this.loadAgreementFormDetails();

        this.agreementFormGroup.get('isReviewRequired').valueChanges.subscribe(val => {
            if (val) {
                this.agreementFormGroup.get('reviewDueDate').setValidators(Validators.required);
                this.isReviewedRequired = true;
            }
            else {
                this.isReviewedRequired = false;
                this.agreementFormGroup.get('reviewDueDate').clearValidators();
                this.agreementFormGroup.get('reviewDueDate').setValue(null);
                this.agreementFormGroup.get('reviewDueDate').updateValueAndValidity();
            }
        });
    }

    loadAgreementFormDetails() {

        if (this.agreementFormId !== undefined && this.agreementFormId !== null && this.agreementFormId !== '') {

            this.blockUIService.startBlockUILoader();

            const url = this.configs.agreementFormsController;
            const params = { agreementHeaderFormId: this.agreementFormId };

            this._dataService.getAllByGet<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            if (!_.isEmpty(data.returnObject)) {
                                this.isFormSubmitted = data.returnObject.isSubmit;
                                this.isReviewAllowed = data.returnObject.isReviewRequired;
                                data.returnObject.reviewDueDate = new Date(data.returnObject.reviewDueDate);
                                this.agreementFormGroup.patchValue(data.returnObject);
                                if (this.isFormSubmitted) {
                                    this.isViewMode = true;
                                    this.changeFormEnableStatus();
                                }
                            }
                        }
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });
        }
    }

    cancel() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.agreementFormsController + 'Cancel';
        const params = { agreementHeaderFormId: this.agreementFormId, formHeaderAnswerId: this.formAnswerDetailsId };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.notificationService.sucess(); }
                    else { this.notificationService.error(data.messages[0].description); }
                    setTimeout(function () { window.location.reload(); }, 500);
                }
            }, error => () => { console.log('error'); this.notificationService.error(null); });
    }


    changeFormEnableStatus(isEdit = false) {
        if (isEdit) this.isViewMode = false;
        if (this.isViewMode) {
            this.formGroup.disable();
            this.agreementFormGroup.disable();
        }
        else {
            this.formGroup.enable();
            this.agreementFormGroup.enable();
        }
    }

    bindDataToBeSaved(saveData: any, isSubmitted: boolean) {
        var saveDataObj = {};
        var formReviewedDetails = this.agreementFormGroup.getRawValue();
        var reviewDueDate = formReviewedDetails['reviewDueDate'] ? (this.datepipe.transform(formReviewedDetails['reviewDueDate'], Constants.DATE_FMT_SERVER)) : null;

        saveDataObj['agreementHeaderFormDetails'] = {
            'agreementFormUniqueId': this.agreementFormId, 'isSubmit': isSubmitted, 'agreementHeaderId': Number(this.agreementHeaderId),
            'reviewDueDate': reviewDueDate, 'isReviewRequired': formReviewedDetails['isReviewRequired']
        };
        if (saveData) {
            saveData['formHeaderId'] = Number(saveData.formHeaderId);
            saveData['id'] = Number(this.formAnswerDetailsId);
        }

        const dynamicFormData = saveData;
        dynamicFormData.formHeaderSection.forEach(section => {
            section.formHeaderViewSectionComponent.forEach(component => {
                component.branchingSectionComponents = [];
            });
        });

        saveDataObj['dynamicFormResponse'] = dynamicFormData;

        saveDataObj['isToBeReviewed'] = this.isToBeReviewed;

        saveDataObj['agreementHeaderFormReviewedDetails'] = { 'agreementHeaderFormUniqueId': this.agreementFormId, 'reviewDueDate': reviewDueDate, 'originalAgreementFormHeaderId': Number(this.originalAgreementFormId) };
        return saveDataObj;
    }

    saveAgreementFormDetails(isSubmitted: boolean) {

       if(!this.agreementFormGroup.get('reviewDueDate').value && this.isReviewedRequired == true)
        {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.AgreementList.RequiredDueDateMsg);
            return;
        }
        this.isSaveClicked = true;
        //if (this.agreementFormId || (this.formGroup.dirty || this.agreementFormGroup.dirty)) {
        if (isSubmitted) {
            this.formHandlerService.formValidation(this.agreementFormGroup);
            this.formValidation(this.formGroup);
        }
        if (!isSubmitted || (this.formGroup.valid && this.agreementFormGroup.valid)) {

            this.blockUIService.startBlockUILoader();
            var formData = this.formGroup.getRawValue();
            var dataToBeSaved = this.bindDataToBeSaved(formData, isSubmitted);

            const url = this.configs.agreementFormsController;
            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;
                    if (data !== null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            if (isSubmitted) { window.location.reload(); }
                            else { this.agreementFormId = data.returnObject?.agreementHeaderFormDetails?.agreementFormUniqueId; }


                            this.isViewMode = data.returnObject.agreementHeaderFormDetails.isSubmit;
                            this.isFormSubmitted = data.returnObject.agreementHeaderFormDetails.isSubmit;
                            this.changeFormEnableStatus();


                            //if (this.agreementFormId === null || (this.isFormSubmitted && data.returnObject.isToBeReviewed)) {
                            if (this.agreementFormId === undefined || this.agreementFormId === null)
                                this.originalAgreementFormId = data.returnObject?.agreementHeaderFormDetails?.agreementHeaderFormId;
                            else
                                if (data.returnObject?.agreementHeaderFormReviewedDetails.originalAgreementFormHeaderId !== 0) {
                                    this.originalAgreementFormId = data.returnObject?.agreementHeaderFormReviewedDetails.originalAgreementFormHeaderId;
                                }
                                else {
                                    this.originalAgreementFormId = data.returnObject?.agreementHeaderFormDetails?.agreementHeaderFormId;
                                }


                            this.agreementFormId = data.returnObject?.agreementHeaderFormDetails.agreementFormUniqueId;
                            this.formAnswerDetailsId = data.returnObject?.dynamicFormResponse.id;
                            this.isReviewAllowed = data.returnObject?.agreementHeaderFormDetails.isReviewRequired;
                            //set original aggreeemnent form id
                            this.navigateToRoute(true);
                            //}
                            //else {
                            //    this.navigateToRoute(true);
                            //}


                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }

                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });
        }
        //}
        //else if(!this.formGroup.dirty && !this.agreementFormGroup.dirty) {
        //    this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.NoChangesFoundMessage, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Warning });            
        //}
        
    }

    navigateToRoute(isReRoute?: boolean) {
        if (isReRoute) {
            this.router.navigate(['./dashboard/agreement/agreement-form', this.agreementHeaderId, this.userId, this.formId, this.agreementFormId, this.formAnswerDetailsId, Number(this.originalAgreementFormId)]);
            if (this.isToBeReviewed) {
                this.isToBeReviewed = false;
                setTimeout(function () { window.location.reload(); }, 2000);
            }
        }
        else
            this.router.navigate(['./dashboard/agreement/agreement-forms-register', { agreementId: this.agreementHeaderId, userId: this.userId }]);
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    reviewConfirmation() {
        const modelObject = {
            message: "Are you sure you want to Review this form?",
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.isViewMode = false;
                this.changeFormEnableStatus();
                this.isToBeReviewed = true;
                this.agreementFormGroup.get('isReviewRequired').patchValue(false);
                this.agreementFormGroup.get('reviewDueDate').patchValue(false);
                this.formGroup.get('isReview')?.setValue(true);
            }
        });
    }

    reviewNow() {
       
                
                this.isViewMode = false;
                this.changeFormEnableStatus();
                this.isToBeReviewed = true;
                this.agreementFormGroup.get('isReviewRequired').patchValue(false);
                this.agreementFormGroup.get('reviewDueDate').patchValue(false);
                this.formGroup.get('isReview')?.setValue(true);
                //this.agreementFormGroup.get('reviewnow').disable();
                this.isRevieweNow = false;
                this.isRevieweSave = true;
                //this.formGroup.disable();
                //this.agreementFormGroup.disable();
               
       
    }

}