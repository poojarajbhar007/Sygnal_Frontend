import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { MatStepper } from '@angular/material/stepper';
import { formatCurrency } from '@angular/common';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ImageUploadRestrictions } from 'src/shared/constants/constant';
import { Router } from '@angular/router';
import moment from 'moment';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { RegX } from 'src/shared/utilities/regex.common';

@Component({
    selector: 'app-client-private-form',
    templateUrl: './client-private-form.component.html',
    styleUrls: ['./client-private-form.component.scss']
})
export class ClientPrivateFormComponent implements OnInit {

    @Input() clientId: number;
    @Input() tabIndex: number;
    @Input() formHeaderId: number;
    @Input() formHeaderAnswersId: number;
    @Input() subsidiaries: any[];
    @Input() maritalStatuses: any[];
    @Input() clientType: any;
    @Input() genderStatuses: any[];
    @Input() clientCategories: any[];

    @Output() clientCreated = new EventEmitter<any>();
    allPrivateClientCategory : any[];
    filterPrivateClientCategory : any[];
    clientInfoForm: UntypedFormGroup;
    otherInfoForm: UntypedFormGroup;
    imageRestrictions: string = ImageUploadRestrictions;
    imageUrl: string = null;
    clientDynamicForm: UntypedFormGroup;
    payload: any = {};
    clientDetails: any;
    showBillingConfigForm: boolean = false;
    defaultSubsidiary = {
        name: "----- Select Subsidiary -----",
        value: null
    };
    defaultMaritalStatus = {
        name: "----- Select Marital Status -----",
        value: null
    };
    defaultGenderStatus = {
        name: "----- Select Gender -----",
        value: null
    };
    defaultClientCategory = {
        name: "----- Select Category -----",
        value: null
    };
    public maxDate = new Date();

    public caseManagers: Array<{ text: string, value: string, email: string }> = [];
    public filteredCaseManagers: Array<{ text: string, value: string, email: string }> = [];
    selectedCaseManager: any;
    public userList: any[] = [];
    public allSubsidiaryList;
    maxValue: number = 1000000000;
    minValue: number = -1000000000;
    public isEmailEditAllowed: boolean = false;
    public avoidChars = ["e", "E"];
    public allClientCategories;
    public todayDate: Date = moment(new Date().setHours(0, 0, 0, 0)).utcOffset(0, false).toDate();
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
    }

    ngOnInit(): void {
        this.initializeFormControls();
        if (this.clientId) {
            this.getClientDetail();
        }
        this.allSubsidiaryList = this.subsidiaries;
        //Filter Id is 2 for Private Client Type Category.
        this.allPrivateClientCategory = this.clientCategories.filter(cat=>cat.filterId === 2 || cat.order === 0);
        this.filterPrivateClientCategory = this.allPrivateClientCategory;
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
            mobile: new UntypedFormControl(null, [Validators.maxLength(10),Validators.minLength(10), Validators.pattern(/^[0-9]\d*$/)]),
            genderStatus: new UntypedFormControl(null, [Validators.required]),
            maritalStatus: new UntypedFormControl(null),
            clientCategory: new UntypedFormControl(null, [Validators.required]),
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
            subsidiary: new UntypedFormControl(null, [Validators.required]),
            caseManager: new UntypedFormControl(null, [Validators.required]),
            privateNumber: new UntypedFormControl(null, [Validators.maxLength(20), Validators.pattern(/^(?!^[a-zA-Z]+$)([a-zA-Z][a-zA-Z0-9\_\-]+)|[0-9]+$/)]),
            governmentFunds: new UntypedFormControl(null, [Validators.max(this.maxValue), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
        });

        this.clientDynamicForm = new UntypedFormGroup({});
    }

    getClientDetail(): void {
        this.blockUIService.startBlockUILoader();
        const url = this.config.clientController + this.config.privateClient;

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

    setClientDetails() {
        this.clientInfoForm.patchValue({
            firstName: this.clientDetails.firstName,
            lastName: this.clientDetails.lastName,
            email: this.clientDetails.email,
            mobile: this.clientDetails.mobile,
            genderStatus: this.clientDetails.genderId ? (this.clientDetails.genderId).toString() : this.defaultGenderStatus.value,
            maritalStatus: this.clientDetails.maritalStatusId ? (this.clientDetails.maritalStatusId).toString() : this.defaultMaritalStatus.value,
            clientCategory: this.clientDetails.clientCategoryId ? (this.clientDetails.clientCategoryId).toString() : this.defaultClientCategory.value
        });
        this.clientInfoForm.controls.onboardingDate.setValue(new Date(this.clientDetails.onboardingDate));
        if (this.clientDetails.offboardingDate) {
            this.clientInfoForm.controls.offboardingDate.setValue(new Date(this.clientDetails.offboardingDate));
        }
        this.clientDetails.dateOfBirth ? this.clientInfoForm.controls.dob.setValue(new Date(this.clientDetails.dateOfBirth)) : null;

        this.otherInfoForm.patchValue({
            subsidiary: this.clientDetails.assignedSubsidiaries[0] ? this.clientDetails.assignedSubsidiaries[0].toString() : this.defaultSubsidiary.value,
            privateNumber: this.clientDetails?.privateNumber,
            governmentFunds: this.clientDetails.governmentFunds
        });

        this.imageUrl = this.clientDetails.imageUrl ? this.clientDetails.imageUrl : null;

        //Set Case Manager dropdown
        this.getUserList(parseInt(this.clientDetails?.assignedSubsidiaries[0]));

        if (this.clientDetails.governmentFunds != null){
            this.disableFields();
        }
        if (!this.isEmailEditAllowed) {
            this.clientInfoForm.controls.email.disable();
        }
        if(this.clientId > 0){
            this.otherInfoForm.controls.governmentFunds.setErrors(null);            
            this.otherInfoForm.updateValueAndValidity();
        }
        this.clientInfoForm?.controls?.onboardingDate?.disable();
    }

    disableFields(): void {
        //use this function to disable any field  
        this.otherInfoForm.controls.governmentFunds.disable();      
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

    clearForms(): void {
        this.clientInfoForm.reset();
        this.otherInfoForm.reset();
        this.selectedCaseManager = null;
    }

    goForward(stepper, isSave: boolean = false) {
        if (stepper.selectedIndex === 1 || stepper === 1) {
            if (this.clientInfoForm.controls.genderStatus.value <= 0) {
                this.clientInfoForm.controls.genderStatus.setErrors({ required: true });
            }
            if (this.otherInfoForm.controls.subsidiary.value <= 0) {
                this.otherInfoForm.controls.subsidiary.setErrors({ required: true });
            }
            if (this.clientInfoForm.controls.clientCategory.value <= 0) {
                this.clientInfoForm.controls.clientCategory.setErrors({ required: true });
            }
            this.clientInfoForm.controls.dob.markAsTouched();
            this.clientInfoForm.controls.genderStatus.markAsTouched();
            this.clientInfoForm.controls.clientCategory.markAsTouched();
            this.otherInfoForm.controls.subsidiary.markAsTouched();
            this.otherInfoForm.controls.privateNumber.markAsTouched();
            if ((!this.clientInfoForm.valid || !this.otherInfoForm.valid) && !isSave) {
                this.notificationService.error("Invalid General form values");
            }
            if (isSave) {
                this.isFormSubmitted = true;
                //Payload for Create or Update Client
                this.preparePayload();
                if (this.clientInfoForm.valid && this.clientDynamicForm.valid && this.otherInfoForm.valid) {
                    this.clientId > 0 ? this.updateClientDetail() : this.saveClientDetail();
                } else {
                    this.notificationService.error("Invalid form values");
                }
            }
        }

        stepper.next();
    }

    preparePayload() {
        // General Tab Payload
        if (this.clientInfoForm.controls.profilePicture.value) {
            this.payload.fileDetail = this.clientInfoForm.controls.profilePicture.value;
        }
        this.payload.firstName = this.clientInfoForm.controls.firstName.value;
        this.payload.lastName = this.clientInfoForm.controls.lastName.value;
        this.payload.dateOfBirth = this.clientInfoForm.controls.dob.value ? moment(this.clientInfoForm.controls.dob.value).utcOffset(0, true).format() : null;
        this.payload.email = this.clientInfoForm.controls.email.value ? this.clientInfoForm.controls.email.value : null;
        this.payload.mobile = this.clientInfoForm.controls.mobile.value ? this.clientInfoForm.controls.mobile.value : null;
        this.payload.isLoginEnabled = false;
        this.payload.privateNumber = this.otherInfoForm.controls.privateNumber.value;
        this.payload.governmentFunds = this.otherInfoForm.controls.governmentFunds.value;
        this.payload.genderId = this.clientInfoForm.controls.genderStatus.value ? parseInt(this.clientInfoForm.controls.genderStatus.value) : null;
        this.payload.maritalStatusId = this.clientInfoForm.controls.maritalStatus.value ? parseInt(this.clientInfoForm.controls.maritalStatus.value) : null;
        this.payload.clientCategoryId = this.clientInfoForm.controls.clientCategory.value ? parseInt(this.clientInfoForm.controls.clientCategory.value) : null;
        this.payload.assignedSubsidiaries = this.otherInfoForm.controls.subsidiary.value ? [parseInt(this.otherInfoForm.controls.subsidiary.value)] : [];
        this.payload.onboardingDate = moment(this.clientInfoForm.controls.onboardingDate.value).utcOffset(0, true).format(); 
        this.payload.offboardingDate = this.clientInfoForm.controls.offboardingDate.value ? moment(this.clientInfoForm.controls.offboardingDate.value).utcOffset(0, true).format() : null; 

        if (this.selectedCaseManager) {
            this.payload.caseManagerId = parseInt(this.selectedCaseManager.value);
        }

        // Other Tab Payload
        let dynamicFormData = this.prepareDynamicFormData();
        this.payload = {
            ...this.payload,
            ...dynamicFormData,
        };
    }

    public updateClientDetails(step) {
        this.preparePayload();
        if (this.clientInfoForm.valid && this.otherInfoForm.valid && this.clientDynamicForm.valid) {
            this.updateClientDetail();
        } else {
            this.goForward(step, false)
        }
    }

    updateClientDetail() {
        this.blockUIService.startBlockUILoader();
        const url = this.config.clientController + this.config.privateClient;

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
        const url = this.config.clientController + this.config.privateClient;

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
                                this.otherInfoForm.controls.caseManager.patchValue(this.selectedCaseManager.text);

                            }else if(data.returnObject.viewAsCaseManager)
                            {
                                this.selectedCaseManager = this.caseManagers[0];
                                this.otherInfoForm.controls.caseManager.patchValue(this.caseManagers[0].text);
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

        this.otherInfoForm.controls.caseManager.reset();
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
        if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode !== 46 && charCode !== 45) {
            return false;
        }
        return true;
    }

    handleFilterSubsidiary(value) {
        this.subsidiaries = this.allSubsidiaryList.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }
    handleFilterCategoryType(value)
    {
        this.allPrivateClientCategory = this.filterPrivateClientCategory.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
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
