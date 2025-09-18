import { Component, Inject, OnInit } from '@angular/core';
import { AbstractControl, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from 'src/shared/services/global/data.service';
import moment from 'moment';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { finalize } from 'rxjs/operators';
import { AgreementStatusNameType, ClientTypes, Constants, ImageUploadRestrictions } from 'src/shared/constants/constant';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as _ from 'underscore';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';
import { MatTabChangeEvent } from '@angular/material/tabs';

@Component({
    selector: 'app-create-agreement',
    templateUrl: './create-agreement.component.html',
    styleUrls: ['./create-agreement.component.scss']
})

export class CreateAgreementComponent implements OnInit {
    public clientId: number = 0;
    public physicalStartDate = new Date();
    public physicalEndDate = new Date();
    public digitalStartDate = new Date();
    public digitalEndDate = new Date();
    public minEndDate = new Date();
    public physicalFormGroup: UntypedFormGroup;
    public digitalFormGroup: UntypedFormGroup;
    physicalFileName: string = null;
    model: any = {};
    idOfFirstAgreement: number = 0;
    selectedTabIndex: number;
    public imageRestrictions: string = ImageUploadRestrictions;
    physicalPayload: any = {};
    clientData: any;
    allFiles = [];
    languageFileObject: any;
    agreementLocations: any;
    states: any;
    doctype: any;
    agreementId: any;
    physicalDoctypeId = 1;
    digitalDoctypeId = 2;
    agreementOnBoardingDate: any;
    agreementExpiryDate: any;
    filename: any;
    public defaultPhysicalAgreementLocTemplate = {
        name: '----- Select Location -----',
        value: null
    };
    public defaultPhysicalAgreemenStateTemplate = {
        name: '----- Select State -----',
        id: null
    };
    public defaultDigitalAgreementLocationTemplate = {
        name: '----- Select Location -----',
        value: null
    };
    public defaultDigitalAgreemenStateTemplate = {
        name: '----- Select State -----',
        id: null
    };
    isNDIS: boolean;
    public minDate = moment().startOf("day").toDate();
    viewPhysicalAgreement: boolean = true;
    public isAgreementViewable: boolean = false;
    public isDraftAggreement: boolean = false;
    public isArchivedAggreement: boolean = false;
    public formName: any;
    filesDetail: any;
    viewmode: boolean;
    agreementStatesId: any;
    agreementLocationId: any;
    clientTypes = ClientTypes;
    formHeader: any;
    formHeaderId: any;
    public tabIndex: number = 0;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        @Inject(MAT_DIALOG_DATA) public dialogData: any,
        private dialog: MatDialog,
        private dialogRef: MatDialogRef<CreateAgreementComponent>,
        private blockUIService: UILoaderService,
        private configService: Configuration,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService,
        private globalSharedService: GlobalSharedService
    ) {
        this.clientId = parseInt(this.dialogData.clientId);
        this.selectedTabIndex = parseInt(this.dialogData.selectedTab);
        this.clientData = this.dialogData.clientData;
        this.agreementLocations = this.dialogData.agreementLocations;
        this.states = this.dialogData.states;
        this.imageRestrictions = configService.imageUploadRestrictions;
        this.languageFileObject = this.configService.languageFileObject;
        if (this.dialogData.dataItem != null) {
            this.agreementId = this.dialogData.dataItem.id;
            this.doctype = this.dialogData.dataItem.docTypeId;
            this.agreementOnBoardingDate = this.dialogData.dataItem.onBoardingDate;
            this.agreementExpiryDate = this.dialogData.dataItem.expiryDate;
            this.filename = this.dialogData.dataItem.fileName;
            this.agreementLocationId = this.dialogData.dataItem.agreementLocationId;
            this.agreementStatesId = this.dialogData.dataItem.agreementStatesId;
        }
        else {
            this.doctype = this.dialogData.doctypeId;
        }
        if (this.dialogData.agreementId) {
            this.agreementId = this.dialogData.agreementId;
        }
    }

    ngOnInit(): void {
        this.initializeFormControls();
        this.getClientAgreements();
        this.subscribeToPhysicalDateChanges();
        this.subscribeToDigitalDateChanges();
        if (this.clientData.clientTypeId == ClientTypes.ndis) {
            this.isNDIS = true;
        }
    }

    initializeFormControls() {
        this.physicalFormGroup = new UntypedFormGroup({
            physicalDocFile: new UntypedFormControl(null, [Validators.required]),
            physicalStartDate: new UntypedFormControl(null, [Validators.required]),
            physicalEndDate: new UntypedFormControl(null, this.getValidators()),
            ...(this.clientData.clientTypeId == ClientTypes.ndis
                ? {
                    physicalAgreementLocationId: new UntypedFormControl(null, [Validators.required]),
                    physicalStatesId: new UntypedFormControl(null, [Validators.required]),
                }
                : {}),
        });

        this.digitalFormGroup = new UntypedFormGroup({
            digitalStartDate: new UntypedFormControl(null, [Validators.required]),
            digitalEndDate: new UntypedFormControl(null, this.getValidators()),
            ...(this.clientData.clientTypeId == ClientTypes.ndis
                ? {
                    digitalAgreementLocationId: new UntypedFormControl(null, [Validators.required]),
                    digitalStatesId: new UntypedFormControl(null, [Validators.required]),
                }
                : {}),
        });
    }

    getValidators() {
        const validators = [];
        if (this.clientData.clientTypeId != ClientTypes.cdc) {
            validators.push(Validators.required);
        }
        return validators;
    }

    subscribeToPhysicalDateChanges() {
        let startDateSelected = false;
        let endDateSelected = false;

        this.physicalFormGroup.get('physicalStartDate')?.valueChanges.subscribe((startDateValue) => {
            startDateSelected = !!startDateValue;
            if (startDateSelected && endDateSelected) {
                this.updatePhysicalDateControlsValidity('physicalStartDate');
                startDateSelected = true;
            }
        });

        this.physicalFormGroup.get('physicalEndDate')?.valueChanges.subscribe((endDateValue) => {
            endDateSelected = !!endDateValue;
            if (startDateSelected && endDateSelected) {
                this.updatePhysicalDateControlsValidity('physicalEndDate');
                endDateSelected = true;
            }
        });
    }
    updatePhysicalDateControlsValidity(controlName: string) {
        const control = this.physicalFormGroup.get(controlName);
        if (!control) return;

        const startDateValue = this.physicalFormGroup.get('physicalStartDate')?.value;
        const endDateValue = this.physicalFormGroup.get('physicalEndDate')?.value;
        const endDateControl = this.physicalFormGroup.get('physicalEndDate');
        if (moment(endDateValue) < moment(startDateValue)) {
            endDateControl.setErrors({ pastDate: true });
        } else {
            delete endDateControl.errors['pastDate'];
            this.physicalFormGroup.updateValueAndValidity();
        }
    }

    subscribeToDigitalDateChanges() {
        let startDateSelected = false;
        let endDateSelected = false;

        this.digitalFormGroup.get('digitalStartDate')?.valueChanges.subscribe((startDateValue) => {
            startDateSelected = !!startDateValue;
            if (startDateSelected && endDateSelected) {
                this.updateDigitalDateControlsValidity('digitalStartDate');
                startDateSelected = true;
            }
        });

        this.digitalFormGroup.get('digitalEndDate')?.valueChanges.subscribe((endDateValue) => {
            endDateSelected = !!endDateValue;
            if (startDateSelected && endDateSelected) {
                this.updateDigitalDateControlsValidity('digitalEndDate');
                endDateSelected = true;
            }
        });
    }

    updateDigitalDateControlsValidity(controlName: string) {
        const control = this.digitalFormGroup.get(controlName);
        if (!control) return;

        const startDateValue = this.digitalFormGroup.get('digitalStartDate')?.value;
        const endDateValue = this.digitalFormGroup.get('digitalEndDate')?.value;
        const endDateControl = this.digitalFormGroup.get('digitalEndDate');
        if (moment(endDateValue) < moment(startDateValue)) {
            endDateControl.setErrors({ pastDate: true });
        } else {
            delete endDateControl.errors['pastDate'];
            this.digitalFormGroup.updateValueAndValidity();
        }
    }

    getClientAgreements() {
        if (this.doctype == this.physicalDoctypeId) {
            if (this.agreementId != 0) {
                this.viewmode = true;
                this.physicalFormGroup.disable();
                this.viewPhysicalAgreement = true;
            }
            if (this.agreementOnBoardingDate) {
                this.physicalFormGroup.patchValue({
                    physicalStartDate: new Date(this.agreementOnBoardingDate),
                });
            }
            if (this.agreementExpiryDate) {
                this.physicalFormGroup.patchValue({
                    physicalEndDate: new Date(this.agreementExpiryDate),
                });
            }
            if (this.agreementStatesId && this.clientData.clientTypeId == ClientTypes.ndis) {
                this.defaultPhysicalAgreemenStateTemplate = this.states.find(el => Number(el.value) === this.agreementStatesId);
                this.physicalFormGroup.patchValue({
                    physicalStatesId: this.defaultPhysicalAgreemenStateTemplate,
                });
            }
            if (this.agreementLocationId && this.clientData.clientTypeId == ClientTypes.ndis) {
                this.defaultPhysicalAgreementLocTemplate = this.agreementLocations.find(el => Number(el.value) === this.agreementLocationId);
                this.digitalFormGroup.patchValue({
                    physicalAgreementLocationId: this.defaultPhysicalAgreementLocTemplate,
                });
            }
            if (this.filename) {
                this.filesDetail = {
                    fileName: this.filename
                },
                    this.allFiles.push(this.filesDetail)
            }
        }
        else if (this.doctype == this.digitalDoctypeId) {
            this.viewmode = false;
            this.viewPhysicalAgreement = false;

            this.blockUIService.startBlockUILoader();
            this.tabIndex = this.doctype - 1;
            const actionUrl = this.configService.agreementController + this.configService.getClientDigitalAgreements;
            const params: any = {
                "id": this.agreementId
            };
            this._dataService.getAllByGet<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            if (data.returnObject != null) {
                                this.model = data.returnObject;
                                if (this.model.agreementStatus.name === AgreementStatusNameType.DraftAgreementStatus) {
                                    this.isDraftAggreement = true;
                                }
                                else if (this.model.agreementStatus.name == AgreementStatusNameType.ArchiveAgreementStatus) {
                                    this.isArchivedAggreement = true;
                                }
                                else if (this.model.agreementStatus.name == AgreementStatusNameType.CompletedAgreementStatus) {
                                    this.isAgreementViewable = true;
                                }
                                this.idOfFirstAgreement = this.model.id;
                                if (this.model.startDate) {
                                    this.digitalFormGroup.patchValue({
                                        digitalStartDate: new Date(this.model.startDate),
                                    });
                                }
                                if (this.model.endDate) {
                                    this.digitalFormGroup.patchValue({
                                        digitalEndDate: new Date(this.model.endDate),
                                    });
                                }

                                if (this.model.statesId && this.clientData.clientTypeId == ClientTypes.ndis) {
                                    this.defaultDigitalAgreemenStateTemplate = this.states.find(el => Number(el.value) === this.model.statesId);
                                    this.digitalFormGroup.patchValue({
                                        digitalStatesId: this.defaultDigitalAgreemenStateTemplate,
                                    });
                                }
                                if (this.model.agreementLocationId && this.clientData.clientTypeId == ClientTypes.ndis) {
                                    this.defaultDigitalAgreementLocationTemplate = this.agreementLocations.find(el => Number(el.value) === this.model.agreementLocationId);
                                    this.digitalFormGroup.patchValue({
                                        digitalAgreementLocationId: this.defaultDigitalAgreementLocationTemplate,
                                    });
                                }
                                this.model.forEach((d) => {
                                    if (d.createdDate) {
                                        d.createdDate = new Date(d.createdDate);
                                        d.createdDate.setHours(0, 0, 0, 0)
                                    }
                                });
                            }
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
            this.viewmode = false;
            this.viewPhysicalAgreement = true;
        }
    }
    uploadFile(event) {
        const files: FileList = event.target.files;
        const maxFileSize = 20971520 //20 MB in Bytes
        if (files[0].size > maxFileSize) {
            return this.notificationService.error(this.languageFileObject.App.Dashboard.ClientManage.ClientAgreements.FileSizeValidationMsg);
        }
        if (files.length > 0)
            this.readFile(files[0]);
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
            this.physicalFileName = file.name;
            const fileDetail: any = {
                file: btoa(binary),
                originalFileName: file.name,
                fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                fileSize: file.size,
                fileName: file.name,
                fileType: file.type
            };
            this.allFiles.push(fileDetail);
            this.physicalFormGroup.controls.physicalDocFile.setValue(this.allFiles);
        }.bind(this);
    }
    preparePhysicalPayload() {
        this.physicalPayload.fileDetail = this.physicalFormGroup.controls.physicalDocFile.value;
        this.physicalPayload.onBoardingDate = moment(this.physicalFormGroup.controls.physicalStartDate.value).utcOffset(0, true).format();
        const physicalEndDate = this.physicalFormGroup.controls.physicalEndDate.value;
        if (physicalEndDate === null) {
            this.physicalPayload.expiryDate = null;
        }
        else {
            this.physicalPayload.expiryDate = moment(physicalEndDate).utcOffset(0, true).format();
        }
        if (this.clientData.clientTypeId == ClientTypes.ndis) {
            this.physicalPayload.agreementLocationId = this.physicalFormGroup.controls.physicalAgreementLocationId.value.value
            this.physicalPayload.stateId = this.physicalFormGroup.controls.physicalStatesId.value.value;
        }

        this.physicalPayload.clientId = this.clientData.userId;
        this.physicalPayload.agreementTypeId = 1
    }

    showConfirmationDialog() {
        if (this.isDraftAggreement) {
            const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                data: {
                    message: this.languageFileObject.default.App.Dashboard.AgreementList.AgrementSaveMsg,
                    buttonOne: "Confirm",
                    buttonTwo: "Cancel"
                }
            });

            dialogRef.afterClosed().toPromise().then((result) => {
                if (result === true) {
                    if (this.tabIndex == 0)
                        this.savePhysicalAgreement();
                    else if (this.tabIndex == 1)
                        this.updateDigitalAgreement()
                }
            });
        }
        else {
            const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                data: {
                    message: this.languageFileObject.default.App.Dashboard.AgreementList.AgrementUploadMsg,
                    buttonOne: "Confirm",
                    buttonTwo: "Cancel"
                }
            });

            dialogRef.afterClosed().toPromise().then((result) => {
                if (result === true) {
                    if (this.tabIndex == 0)
                        this.savePhysicalAgreement();
                    else if (this.tabIndex == 1)
                        this.updateDigitalAgreement()
                }
            });
        }
    }

    saveAgreement() {
        if (this.tabIndex == 1) {
            this.digitalFormGroup.get('digitalStartDate')?.markAsTouched();
            this.digitalFormGroup.get('digitalEndDate')?.markAsTouched();
            if (this.clientData.clientTypeId == ClientTypes.ndis) {
                this.physicalFormGroup.get('digitalAgreementLocationId')?.markAsTouched();;
                this.physicalFormGroup.get('digitalStatesId')?.markAsTouched();
            }
            if (this.digitalFormGroup.valid && this.isDraftAggreement) {
                this.showConfirmationDialog();
            }
        }
        else if (this.tabIndex == 0) {
            this.physicalFormGroup.get('physicalStartDate')?.markAsTouched();
            this.physicalFormGroup.get('physicalEndDate')?.markAsTouched();
            const physicalDocFileControl = this.physicalFormGroup.get('physicalDocFile');

            if (this.clientData.clientTypeId == ClientTypes.ndis) {
                this.physicalFormGroup.get('physicalAgreementLocationId')?.markAsTouched();;
                this.physicalFormGroup.get('physicalStatesId')?.markAsTouched();
            }

            physicalDocFileControl?.markAsTouched();
            if (this.allFiles.length < 1) {
                physicalDocFileControl?.setErrors({ required: true });
            }
            if (this.physicalFormGroup.valid) {
                this.showConfirmationDialog();
            }
        }
    }

    savePhysicalAgreement() {
        const actionUrl = this.configService.agreementController + "SaveClientPhysicalAgreement"
        this.preparePhysicalPayload()
        this.blockUIService.startBlockUILoader();
        this._dataService.getAllByPost<any>(actionUrl, this.physicalPayload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null && !data.isError) {
                    this.notificationService.sucess(null);
                    this.globalSharedService.initClientEdited(true);
                    this.dialogRef.close();
                }
                else {
                    this.notificationService.error(data.messages[0].description);
                }
            });
    }

    updateDigitalAgreement() {
        if (this.digitalFormGroup.valid && this.isDraftAggreement) {
            // Extract form values
            const formData = this.digitalFormGroup.value;

            // Prepare data to send
            let agreementHeader: any = {
                id: this.agreementId,
                startDate: moment(formData.digitalStartDate).utcOffset(0, true).format(),
                endDate: moment(formData.digitalEndDate).utcOffset(0, true).format(),
                userId: this.clientData.userId,
                isPrimaryForm: true,
                ClientTypeId: this.clientData.clientTypeId
            };

            if (this.clientData.clientTypeId == ClientTypes.ndis) {
                agreementHeader.statesId = formData.digitalStatesId.value;
                agreementHeader.agreementLocationId = formData.digitalAgreementLocationId.value;
            }

            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.agreementController + "SaveAgreement"

            this._dataService.getAllByPost<any>(actionUrl, agreementHeader)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this.dialogRef.close()
                        }
                        else {
                            this.notificationService.error(data?.returnObject?.messages[0]?.description);
                        }
                    }
                    else {
                        this.notificationService.error("Sorry template is not available");
                    }
                },
                    () => {
                        this.notificationService.error(null);
                    });
        }
    }

    removeFile(index) {
        if (!this.viewmode) {
            this.allFiles.splice(index, 1);
        }
    }

    closeDialog() {
        this.dialogRef.close();
        this.router.navigate([`./dashboard/client/manage/${this.clientId}`]);
    }

    tabClick(event: MatTabChangeEvent): void {
        this.tabIndex = event.index;
        if (event.index == 1)
            this.getGetFormHeader();
    }
    public resetFormGroup() {
        this.physicalFormGroup.reset();
        this.digitalFormGroup.reset();
        this.allFiles = [];
    }
    private navigateToDigitalAgreement(viewMode: boolean): void {
        const startDateControl = this.digitalFormGroup.get('digitalStartDate');
        const endDateControl = this.digitalFormGroup.get('digitalEndDate');
        let digitalLocationIdControl: AbstractControl;
        let digitalStateIdControl: AbstractControl;
        if (this.clientData.clientTypeId == ClientTypes.ndis) {
            digitalLocationIdControl = this.digitalFormGroup.get('digitalAgreementLocationId');
            digitalStateIdControl = this.digitalFormGroup.get('digitalStatesId');
        }
        startDateControl?.markAsTouched();
        endDateControl?.markAsTouched();
        digitalLocationIdControl?.markAsTouched();
        digitalStateIdControl?.markAsTouched();

        if (this.digitalFormGroup.valid && this.clientId) {
            const startDate = new Date(this.digitalFormGroup.controls.digitalStartDate.value);
            const endDate = new Date(this.digitalFormGroup.controls.digitalEndDate.value);

            const dataObject = {
                clientId: this.clientId,
                startDate: moment(startDate).utcOffset(0, true).format(),
                endDate: moment(endDate).utcOffset(0, true).format(),
                agreementId: this.idOfFirstAgreement,
                clientUserId: this.clientData.userId,
                viewMode: viewMode,
                clientTypeId: this.clientData.clientTypeId,
                agreementLocationsId: digitalLocationIdControl?.value,
                stateId: digitalStateIdControl?.value,
                viewDialog: this.viewmode,
                isAgreementViewable: this.isAgreementViewable
            };

            this.dialogRef.close();
            const encodedData = encodeURIComponent(JSON.stringify(dataObject));
            const url = `./dashboard/client/digital-agreement/${encodedData}`;
            this.router.navigate([url]);
        }
    }

    public onCreate(): void {
        this.navigateToDigitalAgreement(this.isAgreementViewable);
    }

    public onEdit(): void {
        this.navigateToDigitalAgreement(false);
    }

    public onPreview(): void {
        this.navigateToDigitalAgreement(true);
    }

    getGetFormHeader() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getFormHeaderDetails;
        const params: any = {
            "clientTypeId": this.clientData.clientTypeId,
            "formCategoryId": 1 //Agreement
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.formHeader = data.returnObject;
                        this.formName = data.returnObject.name;
                        this.formHeaderId = data.returnObject.id;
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


