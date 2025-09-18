import { Component, OnInit, Input, EventEmitter, Output } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { formatCurrency } from '@angular/common';
import { Router } from '@angular/router';
import { MatStepper } from '@angular/material/stepper';
import * as _ from 'underscore';
import { finalize } from 'rxjs/operators';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ImageUploadRestrictions, SubsidySupplement, OxygenAndEnternalFeedingSupplementIds } from 'src/shared/constants/constant';
import moment from 'moment';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { RegX } from 'src/shared/utilities/regex.common';

@Component({
    selector: 'app-client-aged-care-form',
    templateUrl: './client-aged-care-form.component.html',
    styleUrls: ['./client-aged-care-form.component.scss']
})
export class ClientAgedCareFormComponent implements OnInit {

    @Input() clientId: any;
    @Input() tabIndex: number;
    @Input() formHeaderId: number;
    @Input() formHeaderAnswersId: number;
    @Input() clientType: any;
    @Input() subsidiaries: any[];
    @Input() maritalStatuses: any[];
    @Input() genderStatuses: any[];
    @Input() referenceDataList: any;
    @Input() participatioContributionCategory: any;

    @Output() clientCreated = new EventEmitter<any>();

    public clientInfoForm: UntypedFormGroup;
    public otherInfoForm: UntypedFormGroup;
    public subsidyAndSupplementForm: UntypedFormGroup;
    public imageRestrictions: string = ImageUploadRestrictions;
    public imageUrl: string = null;
    public clientDynamicForm: UntypedFormGroup;
    public filteredSubsidiaryList = [];
    public eventSubsidiaries: any[] = [];
    public userList: any[] = [];
    public payload: any = {};
    public isSubsidyLevel: boolean = false;
    public selectedSubsidiary: any = null;
    public selectedSubsidyLevel: any = null;
    public selectedMMMClassification: any = null;
    public selectedARIARates: any = null;
    public clientDetails: any;
    public isDCVSupplementChecked: boolean = false;
    public isEACHDSupplementChecked: boolean = false;
    public isOxygenSupplementChecked: boolean = false;
    public isEnternalFeedingBolusSupplementChecked: boolean = false;
    public isEnternalFeedingNonBolusSupplementChecked: boolean = false;
    public oaefSupplementsHasError: boolean = false;
    public showBillingConfigForm: boolean = false;
    public minDate: Date = moment(new Date().setHours(0, 0, 0, 0)).utcOffset(0, false).toDate();
    public minSuppEffectiveDate: Date = moment(new Date().setHours(0, 0, 0, 0)).utcOffset(0, false).toDate();
    public todayDate: Date = moment(new Date().setHours(0, 0, 0, 0)).utcOffset(0, false).toDate();
    public maxDate = new Date();
    public allSubsidiaryList: any;
    public isEmailEditAllowed: boolean = false;
    defaultSubsidiary = {
        name: "----- Select Subsidiary -----",
        value: null
    };
    subsidyLevelDefault = {
        name: "----- Select Subsidy Level -----",
        value: 0
    };
    mmmClassificationDefault = {
        name: "----- Select MMM Classification -----",
        value: 0
    };
    ariaRatesDefault = {
        name: "----- Select ARIA Score -----",
        value: 0
    };
    defaultCaseManager = {
        fullName: "----- Select Case Manager -----",
        id: null
    };
    defaultMaritalStatus = {
        name: "----- Select Marital Status -----",
        value: null
    };
    defaultGenderStatus = {
        name: "----- Select Gender -----",
        value: null
    };
    public caseManagers: Array<{ text: string, value: string, email: string }> = [];
    public filteredCaseManagers: Array<{ text: string, value: string, email: string }> = [];
    selectedCaseManager: any;
    maxValue: number = 1000000000;
    minValue: number = -1000000000;
    subsidyRMaxValue: number = 99999.99;
    subsidyRMinValue: number = -99999.99;
    itfRMaxValue: number = 99999.99;
    itfRMinValue: number = -99999.99;
    public isFormSubmitted: boolean = false;

    constructor(
        public config: Configuration,
        private router: Router,
        private _dataService: DataService,
        private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService,
        private permissionsService: NgxPermissionsService

    ) {
        this.imageRestrictions = config.imageUploadRestrictions;
        const originalDay = this.minDate.getDate();
        const daysToAdd = 1;
        const newDay = originalDay - daysToAdd;
        this.minDate.setDate(newDay);
    }

    ngOnInit(): void {
        this.initializeFormControls();
        if (this.clientId) {
            this.getClientDetail();
        }
        this.allSubsidiaryList = this.subsidiaries
        // this.maxDate.setDate(this.maxDate.getDate() - 1);
        this.isEmailEditAllowed = this.permissionsService.getPermission(PermissionList.EditlLoggingEmail) ? true : false;
        
    }

    initializeFormControls() {
        this.clientInfoForm = new UntypedFormGroup({
            profilePicture: new UntypedFormControl(null),
            firstName: new UntypedFormControl(null, [Validators.required, Validators.maxLength(50)]),
            lastName: new UntypedFormControl(null, [Validators.required, Validators.maxLength(50)]),
            dob: new UntypedFormControl(null),
            email: new UntypedFormControl(null, [Validators.email]),
            mobile: new UntypedFormControl(null, [Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
            genderStatus: new UntypedFormControl(null, [Validators.required]),
            maritalStatus: new UntypedFormControl(null),
            subsidiary: new UntypedFormControl(null, [Validators.required]),
            caseManager: new UntypedFormControl(null, [Validators.required]),
            cdcNumber: new UntypedFormControl(null, [Validators.required, Validators.maxLength(15), Validators.minLength(10), Validators.pattern(/^(?!^[a-zA-Z]+$)([a-zA-Z][a-zA-Z0-9\_\-]+)|[0-9]+$/)]),
            onboardingDate: new UntypedFormControl(
                { value: this.todayDate, disabled: false },
                [this.futureDateValidator]
            ),
            offboardingDate: new UntypedFormControl(null)
        },
            {
                validators: [this.offboardingAfterOnboardingValidator()]
            });          
        this.otherInfoForm = new UntypedFormGroup({
            governmentFunds: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValue), Validators.min(this.minValue), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
            providerFunds: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValue), Validators.min(this.minValue), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
            assistiveTechnologyFund: new UntypedFormControl(null, [
                Validators.required,
                Validators.max(15000),
                Validators.min(this.minValue),
                Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)
            ]),
            homeModificationFund: new UntypedFormControl(null, [
                Validators.required,
                Validators.max(15000),
                Validators.min(this.minValue),
                Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)
            ]),
            dailyContributionRate: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValue), Validators.min(this.minValue), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
            coContributionCap: new UntypedFormControl(null, [Validators.required, Validators.max(this.maxValue), Validators.min(this.minValue), Validators.pattern(/^(-?\d+(\.\d{1,2})?)?$/)]),
            participantContributionCategory: new UntypedFormControl(null, [Validators.required]),
            participantContributionCategoryUpdatedDate: new UntypedFormControl({ value: null, disabled: false }, [Validators.required]),
            managementFee: new UntypedFormControl(null, [Validators.required, Validators.max(100), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            managementFeeEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required]),
            itfDeductions: new UntypedFormControl(null, [Validators.max(this.maxValue), Validators.min(this.minValue), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            itfDeductionsEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [this.conditionalITFDeductionValidator]),
            subsidyReduction: new UntypedFormControl(null, [Validators.max(this.subsidyRMaxValue), Validators.min(this.subsidyRMinValue), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            subsidyReductionEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [this.conditionalSubsidyValidator]),
            itfReduction: new UntypedFormControl(null, [Validators.max(this.itfRMaxValue), Validators.min(this.itfRMinValue), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
            itfReductionEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [this.conditionalITFValidator])
        });

        this.subsidyAndSupplementForm = new UntypedFormGroup({
            subsidyLevel: new UntypedFormControl(null, [Validators.required]),
            clientLevelEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required]),
            dcvSupplement: new UntypedFormControl(false),
            dcvSupplementEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required]),
            eachad: new UntypedFormControl(false),
            eachadEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required]),
            oxygenSupplement: new UntypedFormControl(false),
            enternalFeedingBolusSupplement: new UntypedFormControl(false),
            enternalFeedingNonBolusSupplement: new UntypedFormControl(false),
            oaefSupplementsEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required]),
            mmmClassification: new UntypedFormControl(null),
            mmmClassificationEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required]),
            ariaRates: new UntypedFormControl(null),
            ariaRatesEffectiveDate: new UntypedFormControl({ value: null, disabled: true }, [Validators.required])
        });

        this.clientDynamicForm = new UntypedFormGroup({});
    }

    setClientDetails() {
        this.clientInfoForm.patchValue({
            firstName: this.clientDetails.firstName,
            lastName: this.clientDetails.lastName,
            email: this.clientDetails.email,
            mobile: this.clientDetails.mobile,
            genderStatus: this.clientDetails.genderId ? (this.clientDetails.genderId).toString() : this.defaultGenderStatus.value,
            maritalStatus: this.clientDetails.maritalStatusId ? (this.clientDetails.maritalStatusId).toString() : this.defaultMaritalStatus.value
        });

        this.clientInfoForm.controls.onboardingDate.setValue(new Date(this.clientDetails.onboardingDate));
        if (this.clientDetails.offboardingDate) {
            this.clientInfoForm.controls.offboardingDate.setValue(new Date(this.clientDetails.offboardingDate));
        }
        this.clientDetails.dateOfBirth ? this.clientInfoForm.controls.dob.setValue(new Date(this.clientDetails.dateOfBirth)) : null;

        this.otherInfoForm.patchValue({
            cdcNumber: this.clientDetails.cdcNumber,
            managementFee: this.clientDetails.managementFeePercentage,
            governmentFunds: this.clientDetails.governmentFunds,
            providerFunds: this.clientDetails.providerFunds,
            managementFeeEffectiveDate: this.clientDetails.managementFeeEffectiveDate ? new Date(this.clientDetails.managementFeeEffectiveDate) : null,
            itfDeductions: this.clientDetails.itfDeductions,
            itfDeductionsEffectiveDate: this.clientDetails.itfDeductionsEffectiveDate ? new Date(this.clientDetails.itfDeductionsEffectiveDate) : null,
            subsidyReduction: this.clientDetails.subsidyReduction ? this.clientDetails.subsidyReduction : null,
            subsidyReductionEffectiveDate: (this.clientDetails.subsidyReduction && this.clientDetails.subsidyReductionEffectiveDate) ? new Date(this.clientDetails.subsidyReductionEffectiveDate) : null,
            itfReduction: this.clientDetails.itfReduction ? this.clientDetails.itfReduction : null,
            itfReductionEffectiveDate: (this.clientDetails.itfReduction && this.clientDetails.itfReductionEffectiveDate) ? new Date(this.clientDetails.itfReductionEffectiveDate) : null,
            subsidiary: this.clientDetails.assignedSubsidiaries[0] ? this.clientDetails.assignedSubsidiaries[0].toString() : this.defaultSubsidiary.value,
        });

        this.imageUrl = this.clientDetails.imageUrl ? this.clientDetails.imageUrl : null;

        this.clientDetails.clientSupplementDetails.forEach(detail => {
            if (detail.subsidySupplementGroupCode === SubsidySupplement.HomeCareSubsidyRatesLevel) {
                let subsidyRatesLevel = this.referenceDataList.homeCareSubsidyRatesLevel.filter(data => Number(data.value) === detail.subsidySupplementId);
                this.subsidyLevelDefault = subsidyRatesLevel[0];
                this.subsidyAndSupplementForm.controls.subsidyLevel.setValue(subsidyRatesLevel[0].value);
                this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.DementiaCognitionAndVeteransSupplement) {
                this.isDCVSupplementChecked = detail.value == "1" ? true : false;
                this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.EACHDTopUpSupplement) {
                this.isEACHDSupplementChecked = detail.value == "1" ? true : false;
                this.subsidyAndSupplementForm.controls.eachadEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.OxygenAndEnternalFeedingSupplements) {
                if (detail.subsidySupplementId === OxygenAndEnternalFeedingSupplementIds.Oxygen) {
                    this.isOxygenSupplementChecked = detail.value == "1" ? true : false;
                } else if (detail.subsidySupplementId === OxygenAndEnternalFeedingSupplementIds.EnternalFeedingBolusSupplement) {
                    this.isEnternalFeedingBolusSupplementChecked = detail.value == "1" ? true : false;
                } else if (detail.subsidySupplementId === OxygenAndEnternalFeedingSupplementIds.EnternalFeedingNonBolusSupplement) {
                    this.isEnternalFeedingNonBolusSupplementChecked = detail.value == "1" ? true : false;
                }
                this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.HomeCareViabilitySupplement) {
                let homeCareViabilitySupplement = this.referenceDataList.homeCareViabilitySupplement.filter(data => Number(data.value) === detail.subsidySupplementId);
                this.mmmClassificationDefault = homeCareViabilitySupplement[0];
                this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.setValue(new Date(detail.effectiveDate));
            } else if (detail.subsidySupplementGroupCode === SubsidySupplement.ARIARates) {
                let ariaRates = this.referenceDataList.ariaRates.filter(data => Number(data.value) === detail.subsidySupplementId);
                this.ariaRatesDefault = ariaRates[0];
                this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.setValue(new Date(detail.effectiveDate));
            }
        });

        //Set Case Manger dropdown
        this.getUserList(parseInt(this.clientDetails?.assignedSubsidiaries[0]));
        this.minSuppEffectiveDate.setDate(this.minDate.getDate());
        if (this.clientDetails.clientSupplementDetails.length !== 0) {
            this.disableFields();
        }
        this.clientInfoForm?.controls?.onboardingDate?.disable();
    }

    disableFields(): void {
        this.otherInfoForm.controls.governmentFunds.disable();
        this.otherInfoForm.controls.providerFunds.disable();
        this.otherInfoForm.controls.managementFee.disable();
        this.otherInfoForm.controls.managementFeeEffectiveDate.disable();
        this.otherInfoForm.controls.itfDeductions.disable();
        this.otherInfoForm.controls.itfDeductionsEffectiveDate.disable();
        this.otherInfoForm.controls.subsidyReduction.disable();
        this.otherInfoForm.controls.subsidyReductionEffectiveDate.disable();
        this.otherInfoForm.controls.itfReduction.disable();
        this.otherInfoForm.controls.itfReductionEffectiveDate.disable();
        this.subsidyAndSupplementForm.controls.subsidyLevel.disable();
        this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.disable();
        this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.disable();
        this.subsidyAndSupplementForm.controls.eachadEffectiveDate.disable();
        this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.disable();
        this.subsidyAndSupplementForm.controls.mmmClassification.disable();
        this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.disable();
        this.subsidyAndSupplementForm.controls.ariaRates.disable();
        this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.disable();
    }

    getClientDetail(): void {
        this.blockUIService.startBlockUILoader();
        const url = this.config.clientController + this.config.ageCareClient;

        let params: any = {
            id: this.clientId
        };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    this.blockUIService.stopBlockUILoader();
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.clientDetails = data.returnObject;
                            this.setClientDetails();
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    clearForms(): void {
        this.clientInfoForm.reset();
        this.otherInfoForm.reset();
        this.subsidyAndSupplementForm.reset();
        this.selectedCaseManager = null;
    }

    textFieldChange(event, type) {
        this.otherInfoForm.get(type).markAsTouched();
        if (event.target.value) {
            this.otherInfoForm.get(type).enable();
        } else {
            this.otherInfoForm.get(type).disable();
            this.otherInfoForm.get(type).reset();
        }
    }

    clientEffectiveDateToggle(event) {
        if (event > 0) {
            this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.enable()
        } else {
            this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.disable();
            this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.reset();
        }
    }

    dcvToggle(event) {
        this.subsidyAndSupplementForm.controls.dcvSupplement.markAsTouched();
        if (event.checked) {
            this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.enable();
            this.subsidyAndSupplementForm.controls.dcvSupplement.setValue(true);
        } else {
            this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.disable();
            this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.reset();
            this.subsidyAndSupplementForm.controls.dcvSupplement.setValue(false);
        }
    }

    eachdToggle(event) {
        this.subsidyAndSupplementForm.controls.eachad.markAsTouched();
        if (event.checked) {
            this.subsidyAndSupplementForm.controls.eachadEffectiveDate.enable();
            this.subsidyAndSupplementForm.controls.eachad.setValue(true);
        } else {
            this.subsidyAndSupplementForm.controls.eachadEffectiveDate.disable();
            this.subsidyAndSupplementForm.controls.eachadEffectiveDate.reset();
            this.subsidyAndSupplementForm.controls.eachad.setValue(false);
        }
    }

    oxygenSupplementToggle(event) {
        this.subsidyAndSupplementForm.controls.oxygenSupplement.setValue(event.checked ? true : false);
        this.oefEffectiveDateToggle();
    }

    enternalFeedingBolusToggle(event) {
        this.subsidyAndSupplementForm.controls.enternalFeedingBolusSupplement.setValue(event.checked ? true : false);
        this.oefEffectiveDateToggle();
    }

    enternalFeedingNonBolusToggle(event) {
        this.subsidyAndSupplementForm.controls.enternalFeedingNonBolusSupplement.setValue(event.checked ? true : false);
        this.oefEffectiveDateToggle();
    }

    oefEffectiveDateToggle() {
        if (this.subsidyAndSupplementForm.controls.oxygenSupplement.value || this.subsidyAndSupplementForm.controls.enternalFeedingBolusSupplement.value ||
            this.subsidyAndSupplementForm.controls.enternalFeedingNonBolusSupplement.value) {
            this.oaefSupplementsHasError = false;
            this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.enable();
        } else {
            this.oaefSupplementsHasError = true;
            this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.reset();
            this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.disable();
        }
    }

    mmmClassificationSelectionChange(event) {
        if (event && Number(event) > 0) {
            this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.enable();
        } else {
            this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.reset();
            this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.disable();
        }
    }

    ariaRatesSelectionChange(event) {
        if (event && Number(event) > 0) {
            this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.enable();
        } else {
            this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.reset();
            this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.disable();
        }
    }

    uploadFile(event) {

        const files: FileList = event.target.files;

        if (files.length > 0)
            this.readFile(files[0]);

        // Clear the input
        event.target.value = null;

    }

    readFile(file) {

        var readerUrl = new FileReader();

        readerUrl.onload = function (e) {
            this.imageUrl = e.target.result;
        }.bind(this);

        readerUrl.readAsDataURL(file);

        var fileData = new Blob([file]);

        var reader = new FileReader();

        reader.readAsArrayBuffer(fileData);
        reader.onload = function (e) {
            var binary = "";
            var bytes = new Uint8Array(<ArrayBuffer>reader.result);
            var length = bytes.byteLength;
            for (var i = 0; i < length; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            const fileDetail: any = {
                file: btoa(binary),
                originalFileName: file.name,
                fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                fileSize: file.size,
                fileName: file.name,
                fileType: file.type
            };
            this.clientInfoForm.controls.profilePicture.setValue(fileDetail);

        }.bind(this);
    }

    goBack(stepper: MatStepper) {
        stepper.previous();
    }

    goForward(stepper, isSave: boolean = false) {
        if (stepper.selectedIndex === 1 || stepper === 1) {
            if (this.clientInfoForm.controls.genderStatus.value <= 0) {
                this.clientInfoForm.controls.genderStatus.setErrors({ required: true });
            }
            if (this.clientInfoForm.controls.subsidiary.value <= 0) {
                this.clientInfoForm.controls.subsidiary.setErrors({ required: true });
            }
            this.clientInfoForm.controls.dob.markAsTouched();
            this.clientInfoForm.controls.firstName.markAsTouched();
            this.clientInfoForm.controls.lastName.markAsTouched();
            this.clientInfoForm.controls.email.markAsTouched();
            this.clientInfoForm.controls.mobile.markAsTouched();
            this.clientInfoForm.controls.genderStatus.markAsTouched();
            this.clientInfoForm.controls.subsidiary.markAsTouched();
            this.clientInfoForm.controls.cdcNumber.markAsTouched();
            if (!(this.clientInfoForm.valid && !isSave)) {
                this.notificationService.error("Invalid General form values");
            }
        } else if(stepper.selectedIndex === 2 || stepper === 2)
        {
             if (!this.clientId || this.clientDetails?.clientSupplementDetails?.length === 0) {
                this.subsidyAndSupplementForm.controls.subsidyLevel.markAsTouched();
                this.subsidyAndSupplementForm.controls.mmmClassification.markAsTouched();
                this.subsidyAndSupplementForm.controls.ariaRates.markAsTouched();
                if (this.subsidyAndSupplementForm.controls.subsidyLevel.value || this.subsidyAndSupplementForm.controls.subsidyLevel.value != null) {
                    this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.markAsTouched();
                }
                if (this.subsidyAndSupplementForm.controls.dcvSupplement.value) {
                    this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.markAsTouched();
                }
                if (this.subsidyAndSupplementForm.controls.eachad.value) {
                    this.subsidyAndSupplementForm.controls.eachadEffectiveDate.markAsTouched();
                }
                if (this.subsidyAndSupplementForm.controls.oxygenSupplement.value || this.subsidyAndSupplementForm.controls.enternalFeedingBolusSupplement.value || this.subsidyAndSupplementForm.controls.enternalFeedingNonBolusSupplement.value) {
                    this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.markAsTouched();
                }
                if (this.subsidyAndSupplementForm.controls.subsidyLevel.value <= 0) {
                    this.subsidyAndSupplementForm.controls.subsidyLevel.setErrors({ required: true });
                }
                if (this.subsidyAndSupplementForm.controls.mmmClassification.value <= 0) {
                    this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.setErrors({ required: true });
                }
                if (this.subsidyAndSupplementForm.controls.ariaRates.value <= 0) {
                    this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.setErrors({ required: true });
                }
                if (!this.subsidyAndSupplementForm.valid && !isSave) {
                    this.notificationService.error("Invalid Subsidy & Supplement form values");
                }
            }
        }
        else if (stepper.selectedIndex === 3 || stepper === 3) {
            this.otherInfoForm.controls.managementFeeEffectiveDate.markAsTouched();
            this.otherInfoForm.controls.managementFeeEffectiveDate.updateValueAndValidity();
            this.otherInfoForm.controls.itfDeductionsEffectiveDate.markAsTouched();
            this.otherInfoForm.controls.itfDeductionsEffectiveDate.updateValueAndValidity();
            this.otherInfoForm.controls.subsidyReductionEffectiveDate.markAsTouched();
            this.otherInfoForm.controls.subsidyReductionEffectiveDate.updateValueAndValidity();
            this.otherInfoForm.controls.itfReductionEffectiveDate.markAsTouched();
            this.otherInfoForm.controls.itfReductionEffectiveDate.updateValueAndValidity();
            if (isSave) {
                this.isFormSubmitted = true;
                //Payload for Create or Update Client
                this.preparePayload();
                if (this.clientInfoForm.valid && this.otherInfoForm.valid && this.subsidyAndSupplementForm.valid && this.clientDynamicForm.valid) {
                    this.clientId > 0 ? this.updateClientDetail() : this.saveClientDetail();
                } else {
                    this.notificationService.error("Invalid form values");
                }
            }
        }

        stepper.next();
    }

    preparePayload() {
        //General Tab Payload
        if (this.clientInfoForm.controls.profilePicture.value) {
            this.payload.fileDetail = this.clientInfoForm.controls.profilePicture.value;
        }
        this.payload.firstName = this.clientInfoForm.controls.firstName.value;
        this.payload.lastName = this.clientInfoForm.controls.lastName.value;
        this.payload.dateOfBirth = this.clientInfoForm.controls.dob.value ? moment(this.clientInfoForm.controls.dob.value).utcOffset(0, true).format() : null;
        this.payload.email = this.clientInfoForm.controls.email.value ? this.clientInfoForm.controls.email.value : null;
        this.payload.mobile = this.clientInfoForm.controls.mobile.value ? this.clientInfoForm.controls.mobile.value : null;
        this.payload.isLoginEnabled = false;
        this.payload.cdcNumber = this.clientInfoForm.controls.cdcNumber.value;
        this.payload.governmentFunds = this.otherInfoForm.controls.governmentFunds.value;
        this.payload.providerFunds = this.otherInfoForm.controls.providerFunds.value;
        this.payload.managementFeePercentage = this.otherInfoForm.controls.managementFee.value;
        this.payload.managementFeeEffectiveDate = moment(this.otherInfoForm.controls.managementFeeEffectiveDate.value).utcOffset(0, true).format();
        this.payload.itfDeductions = this.otherInfoForm.controls.itfDeductions.value;
        this.payload.itfDeductionsEffectiveDate = this.otherInfoForm.controls.itfDeductionsEffectiveDate.value !== null ? moment(this.otherInfoForm.controls.itfDeductionsEffectiveDate.value).utcOffset(0, true).format() : null;
        this.payload.subsidyReduction = this.otherInfoForm.controls.subsidyReduction.value ? this.otherInfoForm.controls.subsidyReduction.value : null;
        this.payload.subsidyReductionEffectiveDate = (this.otherInfoForm.controls.subsidyReduction.value && this.otherInfoForm.controls.subsidyReductionEffectiveDate.value) ? moment(this.otherInfoForm.controls.subsidyReductionEffectiveDate.value).utcOffset(0, true).format() : null;
        this.payload.itfReduction = this.otherInfoForm.controls.itfReduction.value ? this.otherInfoForm.controls.itfReduction.value : null;
        this.payload.itfReductionEffectiveDate = (this.otherInfoForm.controls.itfReduction.value && this.otherInfoForm.controls.itfReductionEffectiveDate.value) ? moment(this.otherInfoForm.controls.itfReductionEffectiveDate.value).utcOffset(0, true).format() : null;
        this.payload.genderId = this.clientInfoForm.controls.genderStatus.value ? parseInt(this.clientInfoForm.controls.genderStatus.value) : null;
        this.payload.maritalStatusId = this.clientInfoForm.controls.maritalStatus.value ? parseInt(this.clientInfoForm.controls.maritalStatus.value) : null;
        this.payload.assignedSubsidiaries = this.clientInfoForm.controls.subsidiary.value ? [parseInt(this.clientInfoForm.controls.subsidiary.value)] : [];
        this.payload.onboardingDate = moment(this.clientInfoForm.controls.onboardingDate.value).utcOffset(0, true).format(); 
        this.payload.offboardingDate = this.clientInfoForm.controls.offboardingDate.value ? moment(this.clientInfoForm.controls.offboardingDate.value).utcOffset(0, true).format() : null;
        this.payload.assistiveTechnologyFund = this.otherInfoForm.controls.assistiveTechnologyFund.value;
        this.payload.homeModificationFund = this.otherInfoForm.controls.homeModificationFund.value;
        this.payload.dailyContributionRate = this.otherInfoForm.controls.dailyContributionRate.value;
        this.payload.coContributionCap = this.otherInfoForm.controls.coContributionCap.value;
        this.payload.clientContributionCategoryId = this.otherInfoForm.controls.participantContributionCategory.value;
        this.payload.clientContributionCategoryEffectiveDate = this.otherInfoForm.controls.participantContributionCategoryUpdatedDate.value?? moment(this.otherInfoForm.controls.participantContributionCategoryUpdatedDate.value).utcOffset(0, true).format();
        
        if (this.selectedCaseManager) {
            this.payload.caseManagerId = parseInt(this.selectedCaseManager.value);
        }

        if (!this.clientId || this.clientDetails?.clientSupplementDetails?.length === 0) {
            //Subsidy and Supplements Tab Payload
            let subsidySupplement = this.referenceDataList.homeCareSubsidyRatesLevel.filter(data => data.value === this.subsidyAndSupplementForm.controls.subsidyLevel.value);
            let dcvSupplement = this.referenceDataList.dementiaCognitionAndVeteransSupplement.filter(data => data.name === subsidySupplement[0]?.name);
            let oxygenSupplement = this.referenceDataList.oxygenAndEnternalFeedingSupplements.filter(data => data.name === "Oxygen supplement");
            let enternalFeedingBolusSupplement = this.referenceDataList.oxygenAndEnternalFeedingSupplements.filter(data => data.name === "Enteral feeding supplement - Bolus");
            let enternalFeedingNonBolusSupplement = this.referenceDataList.oxygenAndEnternalFeedingSupplements.filter(data => data.name === "Enteral feeding supplement - Non-bolus");

            this.payload.clientSupplementDetails = [];
            if (this.subsidyAndSupplementForm.controls.subsidyLevel.value && this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.HomeCareSubsidyRatesLevel,
                    subsidySupplementId: parseInt(this.subsidyAndSupplementForm.controls.subsidyLevel.value),
                    value: "1",
                    effectiveDate: moment(this.subsidyAndSupplementForm.controls.clientLevelEffectiveDate.value).utcOffset(0, true).format()
                });
            }

            if (this.subsidyAndSupplementForm.controls.dcvSupplement.value && this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.DementiaCognitionAndVeteransSupplement,
                    subsidySupplementId: parseInt(dcvSupplement[0]?.value),
                    value: "1",
                    effectiveDate: moment(this.subsidyAndSupplementForm.controls.dcvSupplementEffectiveDate.value).utcOffset(0, true).format()
                });
            }

            if (this.subsidyAndSupplementForm.controls.eachad.value && this.subsidyAndSupplementForm.controls.eachadEffectiveDate.value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.EACHDTopUpSupplement,
                    subsidySupplementId: parseInt(this.referenceDataList.eachdTopUpSupplement[0]?.value),
                    value: "1",
                    effectiveDate: moment(this.subsidyAndSupplementForm.controls.eachadEffectiveDate.value).utcOffset(0, true).format()
                });
            }

            if ((this.subsidyAndSupplementForm.controls.oxygenSupplement.value || this.subsidyAndSupplementForm.controls.enternalFeedingBolusSupplement.value ||
                this.subsidyAndSupplementForm.controls.enternalFeedingNonBolusSupplement.value) && this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.value) {
                const groupCode = SubsidySupplement.OxygenAndEnternalFeedingSupplements;
                const oaefSupp = [
                    {
                        subsidySupplementGroupCode: groupCode,
                        subsidySupplementId: parseInt(oxygenSupplement[0]?.value),
                        value: this.subsidyAndSupplementForm.controls.oxygenSupplement.value ? "1" : "0",
                        effectiveDate: moment(this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.value).utcOffset(0, true).format()
                    },
                    {
                        subsidySupplementGroupCode: groupCode,
                        subsidySupplementId: parseInt(enternalFeedingBolusSupplement[0]?.value),
                        value: this.subsidyAndSupplementForm.controls.enternalFeedingBolusSupplement.value ? "1" : "0",
                        effectiveDate: moment(this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.value).utcOffset(0, true).format()
                    },
                    {
                        subsidySupplementGroupCode: groupCode,
                        subsidySupplementId: parseInt(enternalFeedingNonBolusSupplement[0]?.value),
                        value: this.subsidyAndSupplementForm.controls.enternalFeedingNonBolusSupplement.value ? "1" : "0",
                        effectiveDate: moment(this.subsidyAndSupplementForm.controls.oaefSupplementsEffectiveDate.value).utcOffset(0, true).format()
                    }
                ];

                this.payload.clientSupplementDetails = [...this.payload.clientSupplementDetails, ...oaefSupp];
            }

            if (this.subsidyAndSupplementForm.controls.mmmClassification.value && this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.HomeCareViabilitySupplement,
                    subsidySupplementId: parseInt(this.subsidyAndSupplementForm.controls.mmmClassification.value),
                    value: "1",
                    effectiveDate: moment(this.subsidyAndSupplementForm.controls.mmmClassificationEffectiveDate.value).utcOffset(0, true).format()
                });
            }

            if (this.subsidyAndSupplementForm.controls.ariaRates.value && this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.value) {
                this.payload.clientSupplementDetails.push({
                    subsidySupplementGroupCode: SubsidySupplement.ARIARates,
                    subsidySupplementId: parseInt(this.subsidyAndSupplementForm.controls.ariaRates.value),
                    value: "1",
                    effectiveDate: moment(this.subsidyAndSupplementForm.controls.ariaRatesEffectiveDate.value).utcOffset(0, true).format()
                });
            }
        }

        //Other Tab Payload
        let dynamicFormData = this.prepareDynamicFormData();
        this.payload = {
            ...this.payload,
            ...dynamicFormData,
        };
    }

    public updateClientDetails(step) {
        if (this.clientInfoForm.valid && this.otherInfoForm.valid && this.subsidyAndSupplementForm.valid && this.clientDynamicForm.valid) {
            this.preparePayload();
            this.updateClientDetail();
        } else {
            this.goForward(step, false);
        }
    }

    updateClientDetail() {
        this.blockUIService.startBlockUILoader();
        const url = this.config.clientController + this.config.ageCareClient;

        this._dataService.put<any>(url, this.payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    this.blockUIService.stopBlockUILoader();
                    if (!data.isError) {
                        this.notificationService.sucess();
                        if (!_.isEmpty(data.returnObject) && data.returnObject.id != undefined && data.returnObject.id > 0) {
                            this.clientCreated.emit();
                        }
                    } else {
                        data?.messages[0]?.description ? this.notificationService.error(data?.messages[0]?.description) : this.notificationService.error(null);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    saveClientDetail() {
        this.blockUIService.startBlockUILoader();
        const url = this.config.clientController + this.config.ageCareClient;

        this._dataService.add<any>(url, this.payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    this.blockUIService.stopBlockUILoader();
                    if (!data.isError) {
                        this.notificationService.sucess();
                        if (!_.isEmpty(data.returnObject) && data.returnObject.id != undefined && data.returnObject.id > 0) {
                            this.router.navigate([`./dashboard/client/manage/${data.returnObject.id}`]);
                            this.clientCreated.emit();
                        }
                    } else {
                        data?.messages[0]?.description ? this.notificationService.error(data?.messages[0]?.description) : this.notificationService.error(null);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }


    prepareDynamicFormData() {
        const obj = this.clientDynamicForm.getRawValue();
        const dynamicFormData = obj;
        dynamicFormData.formHeaderSection.forEach(section => {
            section.formHeaderViewSectionComponent.forEach(component => {
                component.branchingSectionComponents = [];
            });
        });
        var saveDataObj = {};
        saveDataObj = dynamicFormData;

        saveDataObj['formHeaderAnswersId'] = this.formHeaderAnswersId;
        saveDataObj['formHeaderView'] = {};
        saveDataObj['formHeaderView']['id'] = saveDataObj['id'] ? saveDataObj['id'] : 0;
        saveDataObj['formHeaderView']['formHeaderId'] = saveDataObj['formHeaderId'];
        saveDataObj['formHeaderView']['formHeaderSection'] = saveDataObj['formHeaderSection'];
        let userAttributes: any = [];
        let userAttribute: any = {};
        saveDataObj['daysOfWeek'] = saveDataObj['daysOfWeek'] ? saveDataObj['daysOfWeek'].toString() : "";
        if (this.clientId > 0) {
            saveDataObj['id'] = this.clientId
            userAttribute.userId = this.clientDetails.userId;
        }
        userAttributes.push(userAttribute);
        return saveDataObj;
    }

    getUserList(subsidiaryId: number) {
        this.blockUIService.startBlockUILoader();
        const url = this.config.userController + this.config.getClientSubsidiaryUsers;
        const params: any = { subsidiaryId: subsidiaryId, userTypeId: 3 };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject.users;
                        if (!_.isEmpty(response)) {
                            this.userList = response;
                            this.caseManagers = this.userList.map(user => ({
                                text: user.fullName,
                                value: user.id.toString(),
                                email: user.email
                            }));
                            this.filteredCaseManagers = this.caseManagers;
                            //set case manager in Edit mode
                            if (this.clientId) {
                                var casemangId = this.clientDetails.caseManagerId;
                                this.selectedCaseManager = this.filteredCaseManagers.find(r => r.value == casemangId.toString());
                                this.clientInfoForm.controls.caseManager.patchValue(this.selectedCaseManager.text);
                            } else if (data.returnObject.viewAsCaseManager) {
                                this.selectedCaseManager = this.caseManagers[0];
                                this.clientInfoForm.controls.caseManager.patchValue(this.caseManagers[0].text);
                            }
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    onSubsidiaryChange(data: any) {
        this.clientInfoForm.controls.caseManager.reset();
        this.selectedCaseManager = null,
            this.userList = [];
        this.getUserList(Number(data));
    }

    public caseMangerFilter(value: any): void {
        this.filteredCaseManagers = this.caseManagers.filter(
            (s) => s.text.toLowerCase().includes(value.toLowerCase())
        );
    }

    public selectCaseManager(value: any) {
        this.selectedCaseManager = this.filteredCaseManagers.find(r => r.text == value);
    }

    public numberOnly(event) {
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode !== 46) {
            return false;
        }
        return true;
    }

    handleFilterSubsidiary(value) {
        this.subsidiaries = this.allSubsidiaryList.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    clientSupplementAndIdCheck() {
        return !this.clientId || this.clientDetails?.clientSupplementDetails?.length === 0;
    }

    conditionalSubsidyValidator(control: UntypedFormControl): { [key: string]: any } | null {
        const dependentControlValue = control.parent?.get('subsidyReduction')?.value;
        if (dependentControlValue) {
            return Validators.required(control);
        }
        return null;
    }

    conditionalITFDeductionValidator(control: UntypedFormControl): { [key: string]: any } | null {
        const dependentControlValue = control.parent?.get('itfDeductions')?.value;
        if (dependentControlValue) {
            return Validators.required(control);
        }
        return null;
    }

    conditionalITFValidator(control: UntypedFormControl): { [key: string]: any } | null {
        const dependentControlValue = control.parent?.get('itfReduction')?.value;
        if (dependentControlValue) {
            return Validators.required(control);
        }
        return null;
    }

    public futureDateValidator(control: AbstractControl): ValidationErrors | null {
        const selectedDate = new Date(control.value);
        const today = new Date();

        selectedDate.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);

        return selectedDate > today ? { futureDateNotAllowed: true } : null;
    }

    public offboardingAfterOnboardingValidator(): ValidatorFn {
        return (formGroup: AbstractControl): ValidationErrors | null => {
            const onboardingControl = formGroup.get('onboardingDate');
            const offboardingControl = formGroup.get('offboardingDate');

            if (!onboardingControl || !offboardingControl) return null;

            const onboarding = onboardingControl.value;
            const offboarding = offboardingControl.value;

            if (!onboarding || !offboarding) {
                offboardingControl.setErrors(null);
                return null;
            }

            const onboardingDate = new Date(onboarding);
            const offboardingDate = new Date(offboarding);

            if (offboardingDate >= onboardingDate) {
                offboardingControl.setErrors(null);
                return null;
            } else {
                offboardingControl.setErrors({ offboardingBeforeOnboarding: true });
                return null;
            }
        };
    }
}
