import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { RemoveEvent } from '@progress/kendo-angular-grid';
import { FileRestrictions, UploadEvent } from '@progress/kendo-angular-upload';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { LogoFileRestrictions } from '../../../../../shared/models/general-constants';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { StorageHandlerService } from '../../../../../shared/services/global/storagehandler.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { ComapanyConfiguration } from './models/company-configuration';
import { CustomValidators } from '../../../../../shared/services/validators/custom-validators';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';
import { TabStripScrollableSettings } from '@progress/kendo-angular-layout';
import { ClientTypes, ImageUploadRestrictions } from 'src/shared/constants/constant';
import { ActivatedRoute } from '@angular/router';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { MatSlideToggleChange } from '@angular/material/slide-toggle';

@Component({
    selector: 'app-company-configuration-create',
    templateUrl: './company-configuration-create.component.html',
    styleUrls: ['./company-configuration-create.component.scss']
})

export class CompanyConfigurationCreateComponent implements OnInit {
    public configForm: UntypedFormGroup;
    public imagePreviews: any[] = [];
    model: ComapanyConfiguration = new ComapanyConfiguration();
    public imageRestrictions: string = ImageUploadRestrictions;
    private languageFileObject: any;
    public logoUrl: string;
    public uploadedLogoUrl: string;
    public uploadedStatementLogoUrl: string;
    public companyLogoName: string;
    public statementLogoUrl: string;
    public companyDetails: any;
    public defaultLogoUrl: string = "../../../../../assets/images/sygnal_white_logo.svg";
    tabstripWidth = "";
    public isMfaConfigEnabled: boolean;
    public clientTypesArray = [];
    public clientTypes = ClientTypes;
    ndisText: string;
    privateText: string;
    agedCareText: string;
    iCareText: string;

    public settings: TabStripScrollableSettings = {
        prevButtonIcon: 'fa fa-arrow-circle-left', // FontAwesome icon
        nextButtonIcon: 'fa fa-arrow-circle-right' // Kendo UI icon
    };

    constructor(private blockUIService: UILoaderService
        , private configs: Configuration
        , private _dataService: DataService
        , private notificationService: NotificationHandlerService
        , private configService: Configuration
        , private storageService: StorageHandlerService
        , private globalSharedService: GlobalSharedService
        ,private route: ActivatedRoute
    ) {
        this.languageFileObject = this.configService.languageFileObject;
        this.companyLogoName = configs.companyLogoName;
        this.imageRestrictions = configs.imageUploadRestrictions;
    }

    ngOnInit(): void {
        this.clientTypesArray = _.sortBy(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CLIENT_TYPES }) as IReferenceData[]).filter(elm => elm.value != this.clientTypes.groupHome && elm.value != this.clientTypes.nonBillable);
        this.ndisText = this.clientTypesArray?.filter(o => o.value == this.clientTypes.ndis)[0]?.name;
        this.privateText = this.clientTypesArray?.filter(o => o.value == this.clientTypes.private)[0]?.name;
        this.agedCareText = this.clientTypesArray?.filter(o => o.value == this.clientTypes.cdc)[0]?.name;
        this.iCareText = this.clientTypesArray?.filter(o => o.value == this.clientTypes.icare)[0]?.name;
        this.createForm();
        this.loadData();
        this.enableControlls();
        this.isMfaConfigEnabled = this.configs.isMfaConfigEnabled;
    }

    getUploadedLogo(data) {
        this.logoUrl = data.logoUrl;
        if (this.logoUrl) {
            const fileList = [{
                name: this.companyLogoName,
                logoUrl: this.logoUrl,
                id: 1,
                fileName: this.companyLogoName
            }];

            this.configForm.get('logo').patchValue(fileList);
        }
    }

    getUploadedStatementLogo(data) {
        this.statementLogoUrl = data.statementLogoUrl;
        if (this.statementLogoUrl) {
            const fileList = [{
                name: 'statement-logo',
                logoUrl: this.statementLogoUrl,
                id: 1,
                fileName: 'statement-logo'
            }];
            this.configForm.get('statementLogo').patchValue(fileList);
        }
    }

    loadData() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.companyConfigurationController;
        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            if (!_.isEmpty(data.returnObject)) {
                                this.configForm.get('debtorInvoiceStartNumber').patchValue(data.returnObject.debtorInvoiceStartNumber);
                                this.configForm.get('ndisInvoicePrefix').patchValue(data.returnObject.ndisInvoicePrefix);
                                this.configForm.get('ageCareInvoicePrefix').patchValue(data.returnObject.ageCareInvoicePrefix);
                                this.configForm.get('icareInvoicePrefix').patchValue(data.returnObject.icareInvoicePrefix);
                                this.configForm.get('privateInvoicePrefix').patchValue(data.returnObject.privateInvoicePrefix);
                                this.configForm.get('publishedShiftAheadDays').patchValue(data.returnObject.publishedShiftAheadDays);
                                this.configForm.get('creditNdisInvoicePrefix').patchValue(data.returnObject.creditNdisInvoicePrefix);
                                //this.configForm.get('creditAgeCareInvoicePrefix').patchValue(this.storageService.getLocalStorage('creditAgeCareInvoicePrefix'));
                                //this.configForm.get('creditIcareInvoicePrefix').patchValue(this.storageService.getLocalStorage('creditIcareInvoicePrefix'));
                                this.configForm.get('isKmTravelExtended').patchValue(data.returnObject.isKmTravelExtended === true);
                                this.configForm.get('clockedInBefore').patchValue(data.returnObject.clockedInBefore);
                                this.configForm.get('clockedInAfter').patchValue(data.returnObject.clockedInAfter);
                                this.configForm.get('kmExternalId').patchValue(data.returnObject.kmExternalId);
                                this.configForm.get('sleepoverWorkTypeExternalId').patchValue(data.returnObject.sleepoverWorkTypeExternalId);
                                this.configForm.get('geoRadius').patchValue(data.returnObject.geoRadius == 'null' ? '' : data.returnObject.geoRadius);
                                this.configForm.get('companyName').patchValue(data.returnObject.companyName);
                                this.configForm.get('abnNumber').patchValue(data.returnObject.abnNumber);
                                this.configForm.get('companyAddress').patchValue(data.returnObject.companyAddress);
                                this.configForm.get('phoneNumber').patchValue(data.returnObject.phoneNumber);
                                this.configForm.get('isAutoAcceptanceEnabled').patchValue(data.returnObject.isAutoAcceptanceEnabled === true);
                                this.configForm.get('isRequestKmAutoCopyEnabled').patchValue(data.returnObject.isRequestKmAutoCopyEnabled === true);
                                this.configForm.get('is2FaEnabled').patchValue(data.returnObject.is2FaEnabled === true);
                                this.configForm.get('isClientDocumentAlertPeriod').patchValue(data.returnObject.isClientDocumentAlertPeriod === true);
                                this.configForm.get('clientDocumentNotifyPeriodBefore').patchValue(data.returnObject.clientDocumentNotifyPeriodBefore);
                                this.configForm.get('clientDocumentNotifyPeriodAfter').patchValue(data.returnObject.clientDocumentNotifyPeriodAfter);
                                this.getUploadedLogo(data.returnObject);
                                this.getUploadedStatementLogo(data.returnObject);
                                this.companyDetails = {
                                    companyName: data.returnObject.companyName,
                                    companyAddress: data.returnObject.companyAddress,
                                    phoneNumber: data.returnObject.phoneNumber
                                }
                            }
                        }
                    }
                },
                (error) => () => {
                    console.log("error");
                }
            );
    }

    createForm() {
        this.configForm = new UntypedFormGroup({
            id: new UntypedFormControl(),
            logo: new UntypedFormControl(),
            statementLogo: new UntypedFormControl(),
            debtorInvoiceStartNumber: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            ndisInvoicePrefix: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            ageCareInvoicePrefix: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            icareInvoicePrefix: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            privateInvoicePrefix: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            publishedShiftAheadDays: new UntypedFormControl({ value: '', }, [Validators.required]),
            creditNdisInvoicePrefix: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            isKmTravelExtended: new UntypedFormControl({ value: false, disabled: false }, [Validators.required]),
            clockedInBefore: new UntypedFormControl({ value: '', }, [Validators.required, Validators.pattern(/^[0-9]\d*$/)]),
            clockedInAfter: new UntypedFormControl({ value: '', }, [Validators.required, Validators.pattern(/^[0-9]\d*$/)]),
            kmExternalId: new UntypedFormControl({ value: '', }, [Validators.required, Validators.pattern(/^[0-9]\d*$/)]),
            sleepoverWorkTypeExternalId: new UntypedFormControl({ value: '', disabled: false }, [Validators.required]),
            geoRadius: new UntypedFormControl({ value: '', disabled: false }, [CustomValidators.allowOneToTenValidator, Validators.pattern("^[0-9]*$")]),
            companyName: new UntypedFormControl({ value: '', disabled: false }, []),
            abnNumber: new UntypedFormControl({ value: '', disabled: false }, [Validators.pattern("^[a-zA-Z0-9]{1,20}$")]),
            companyAddress: new UntypedFormControl({ value: '', disabled: false }, []),
            phoneNumber: new UntypedFormControl({ value: '', disabled: false }, [Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
            isAutoAcceptanceEnabled: new UntypedFormControl({ value: false, disabled: false }, [Validators.required]),
            isRequestKmAutoCopyEnabled: new UntypedFormControl({ value: false, disabled: false }, [Validators.required]),
            is2FaEnabled: new UntypedFormControl({ value: false, disabled: false }, [Validators.required]),
            isClientDocumentAlertPeriod: new UntypedFormControl({ value: false, disabled: false }, [Validators.required]),
            clientDocumentNotifyPeriodBefore: new UntypedFormControl('', [Validators.required,Validators.min(0),Validators.max(365),Validators.pattern(/^[0-9]\d*$/)]),
            clientDocumentNotifyPeriodAfter: new UntypedFormControl('', [Validators.required,Validators.min(0),Validators.max(365),Validators.pattern(/^[0-9]\d*$/)])
        });
        this.configForm.get('logo').setValidators;
        this.configForm.get('statementLogo').setValidators;
    }

    enableControlls() {
        if (this.configForm.get('debtorInvoiceStartNumber').value == "null")
            this.configForm.get('debtorInvoiceStartNumber').enable();
    }

    uploadRestrictions: FileRestrictions = {
        allowedExtensions: LogoFileRestrictions.fileType,
        maxFileSize: LogoFileRestrictions.maxFileSize
    };

    public uploadFile(event) {

        const files: FileList = event.target.files;

        if (files.length > 0)
            this.readFile(files[0]);

        // Clear the input
        event.target.value = null;

    }

    public uploadStatementFile(event) {
        const files: FileList = event.target.files;

        if (files.length > 0)
            this.readStatementFile(files[0]);

        // Clear the input
        event.target.value = null;
    }

    public readFile(file) {
        if (!file.validationErrors) {
            var readerUrl = new FileReader();

            readerUrl.onload = function (e) {
                this.uploadedLogoUrl = e.target.result;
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
                    logo: btoa(binary),
                    originalFileName: file.name,
                    fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                    fileSize: file.size,
                    fileName: file.name,
                    fileType: file.type
                };
                this.model = fileDetail;

            }.bind(this);
        }
        else {
            this.configForm.controls['logo'].setErrors({ 'incorrect': true });
            this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.FileType);
        }
    }

    public readStatementFile(file) {
        if (!file.validationErrors) {
            var readerUrl = new FileReader();

            readerUrl.onload = function (e) {
                this.uploadedStatementLogoUrl = e.target.result;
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
                this.model.statementLogo = btoa(binary);
                this.model.statementFileName = file.name;
                this.model.statementFileType = file.type;

            }.bind(this);
        }
        else {
            this.configForm.controls['statementLogo'].setErrors({ 'incorrect': true });
            this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.FileType);
        }
    }


    save() {

        this.configForm.get('isClientDocumentAlertPeriod').markAsTouched();
        this.configForm.get('clientDocumentNotifyPeriodBefore').markAsTouched();
        this.configForm.get('clientDocumentNotifyPeriodAfter').markAsTouched();

        if (this.configForm.valid) {

            if ((this.model.logo == null && !this.logoUrl)) {
                this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.NoFile);
            }
            else {
                this.blockUIService.startBlockUILoader();
                this.prepSaveData();
                const url = this.configs.companyConfigurationController;
                this._dataService.add<any>(url, this.model)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data != null) {
                            if (!data.isError) {
                                this.notificationService.sucess();
                                this.loadData();
                                this.globalSharedService.initCompanyConfigurationChanged(true);
                                this.model = new ComapanyConfiguration();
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
        else {
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            };
        }
    }

    validateDuplicates(stringVal: string, controlerName: string) {
        if (this.configForm.get("ndisInvoicePrefix").value == stringVal && controlerName != "ndisInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
        else if (this.configForm.get("ageCareInvoicePrefix").value == stringVal && controlerName != "ageCareInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
        else if (this.configForm.get("icareInvoicePrefix").value == stringVal && controlerName != "icareInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
        else if (this.configForm.get("privateInvoicePrefix").value == stringVal && controlerName != "privateInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
        else if (this.configForm.get("creditNdisInvoicePrefix").value == stringVal && controlerName != "creditNdisInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
        else if (this.configForm.get("creditAgeCareInvoicePrefix").value == stringVal && controlerName != "creditAgeCareInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
        else if (this.configForm.get("creditIcareInvoicePrefix").value == stringVal && controlerName != "creditIcareInvoicePrefix") {
            this.configForm.get(controlerName).patchValue(null);
            this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.Duplicates);
        }
    }

    prepSaveData() {
        //this.model.sideMenuColor = this.configForm.get("sideMenuColor").value;
        this.model.debtorInvoiceStartNumber = this.configForm.get("debtorInvoiceStartNumber").value;
        this.model.ndisInvoicePrefix = this.configForm.get("ndisInvoicePrefix").value;
        this.model.ageCareInvoicePrefix = this.configForm.get("ageCareInvoicePrefix").value;
        this.model.icareInvoicePrefix = this.configForm.get("icareInvoicePrefix").value;
        this.model.privateInvoicePrefix = this.configForm.get("privateInvoicePrefix").value;
        this.model.publishedShiftAheadDays = this.configForm.get("publishedShiftAheadDays").value;
        this.model.creditNdisInvoicePrefix = this.configForm.get("creditNdisInvoicePrefix").value;
        //this.model.creditAgeCareInvoicePrefix = this.configForm.get("creditAgeCareInvoicePrefix").value;
        //this.model.creditIcareInvoicePrefix = this.configForm.get("creditIcareInvoicePrefix").value;
        this.model.isKmTravelExtended = this.configForm.get("isKmTravelExtended").value;
        this.model.is2FaEnabled = this.configForm.get("is2FaEnabled").value;
        this.model.clockedInBefore = this.configForm.get("clockedInBefore").value;
        this.model.clockedInAfter = this.configForm.get("clockedInAfter").value;
        this.model.kmExternalId = this.configForm.get("kmExternalId").value;
        this.model.sleepoverWorkTypeExternalId = this.configForm.get("sleepoverWorkTypeExternalId").value;
        this.model.companyName = this.configForm.get("companyName").value;
        this.model.abnNumber = this.configForm.get("abnNumber").value;
        this.model.companyAddress = this.configForm.get("companyAddress").value;
        this.model.phoneNumber = this.configForm.get("phoneNumber").value;
        this.model.geoRadius = this.configForm.get("geoRadius").value == '' ? null : this.configForm.get("geoRadius").value;
        this.model.isAutoAcceptanceEnabled = this.configForm.get("isAutoAcceptanceEnabled").value;
        this.model.isRequestKmAutoCopyEnabled = this.configForm.get("isRequestKmAutoCopyEnabled").value;
        this.model.clientDocumentNotifyPeriodBefore =this.configForm.get("clientDocumentNotifyPeriodBefore").value;
        this.model.clientDocumentNotifyPeriodAfter = this.configForm.get("clientDocumentNotifyPeriodAfter").value;
        this.model.isClientDocumentAlertPeriod = this.configForm.get("isClientDocumentAlertPeriod").value;
    }

    formReset(formgroup: UntypedFormGroup) {
        for (let controller in formgroup.controls) {
            formgroup.get(controller).reset(undefined);
            formgroup.get(controller).markAsUntouched();
            formgroup.get(controller).markAsPristine();
            formgroup.get(controller).updateValueAndValidity();
        }
    }

    removeEventHandler(files: RemoveEvent): void {
        if (!_.isNull(files)) {
            const attachments = this.configForm.get('logo').value;
            var refinedFileList = _.reject(attachments, function (d) {
                if (!_.isEmpty(files[0]['fileName'])) {
                    return d.fileName === files[0]['fileName'];
                }
                else {
                    return d.originalFileName === files[0]['name'];
                }
            });
            this.configForm.get('logo').patchValue(refinedFileList);
        }
    }

    viewEventHandler() {

        if (!_.isEmpty(this.logoUrl)) {
            window.open(this.logoUrl, '_blank');
        }
    }

    onClientDocumentToggleChange(event: MatSlideToggleChange): void {
        const isChecked = this.configForm.get("isClientDocumentAlertPeriod").value;

        if (isChecked) {
            this.configForm.get('clientDocumentNotifyPeriodBefore')?.enable();
            this.configForm.get('clientDocumentNotifyPeriodAfter')?.enable();
        } else {
            this.configForm.get('clientDocumentNotifyPeriodBefore')?.reset();
            this.configForm.get('clientDocumentNotifyPeriodAfter')?.reset();
            this.configForm.get('clientDocumentNotifyPeriodBefore')?.disable();
            this.configForm.get('clientDocumentNotifyPeriodAfter')?.disable();
        }
    }
}
