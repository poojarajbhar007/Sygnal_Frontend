import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSlideToggleChange } from '@angular/material/slide-toggle';
import { ActivatedRoute } from '@angular/router';
import moment from 'moment';
import { finalize } from 'rxjs/operators';
import { ClientTypes } from 'src/app/member-portal/roster/roster-view/base-components/scheduler/constants';
import { ImagePdfUploadRestrictions } from 'src/shared/constants/constant';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { RegX } from 'src/shared/utilities/regex.common'
import * as _ from 'underscore';

@Component({
    selector: 'client-expense-manage-dialog',
    templateUrl: './client-expense-manage-dialog.component.html',
    styleUrls: ['./client-expense-manage-dialog.component.scss']

})

export class ClientExpenseManageDialogComponent implements OnInit {

    public clientId: number = 0;
    public clientExpenseId: number = 0;

    public expenseForm: UntypedFormGroup;
    private formControlNames = ['invoiceNo', 'expenseTypeId', 'dateOfExpense', 'isClientApproved', 'isPaidByCustomer', 'supplierId', 'payeeName', 'payeeEmail', 'payeeMobileNo', 'billPaymentTypeId', 'bsb', 'accountNumber','fundTypeId'];
    public clientExpenseTypes: LookupDetails[];
    public billPaymentTypes: LookupDetails[];
    public supplierList = [];
    public isViewMode: boolean = false;

    private clientName: string = '';
    private clientMobile: string = '';
    private clientEmail: string = '';

    expenseUploadDetails: any[] = [];
    public imagePdfUploadRestrictions: string = ImagePdfUploadRestrictions;
    private languageFileObject: any;
    public clientTypes = ClientTypes;

    public formSubmitted = false;
    defaultFundType = {
        name: "----- Select Fund -----",
        value: null
    };
    public fundType;

    constructor(public dialogRef: MatDialogRef<ClientExpenseManageDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private formsHandler: FormHandlerService,
        private route: ActivatedRoute) {
        this.languageFileObject = this.configService.languageFileObject;
        this.supplierList = data.supplierList;
    }

    ngOnInit(): void {
        this.intializeComponents();
        this.getClientExpenseDetails();
        if(this.data.isView == true){
            this.isViewMode = true;
        }
    }

    intializeComponents() {

        this.expenseForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'payeeName')
                this.expenseForm.addControl(controlName, new UntypedFormControl(null, []));
            else if (controlName === 'payeeEmail')
                this.expenseForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: true }, [Validators.required, Validators.pattern(RegX.EMAIL_PATTERN)]));
            else if (controlName === 'payeeMobileNo')
                this.expenseForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: true }, [Validators.required,Validators.maxLength(10), Validators.minLength(10), Validators.pattern(/^[0-9]\d*$/)]));
            else if (controlName === 'billPaymentTypeId')
                this.expenseForm.addControl(controlName, new UntypedFormControl({ value: 1, disabled: true }, []));
            else if (controlName === 'bsb')
                this.expenseForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: true }, [Validators.required]));
            else if (controlName === 'accountNumber')
                this.expenseForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: true }, [Validators.required]));
            else if (controlName === 'fundTypeId' && this.data.clientTypeId === ClientTypes.AgedCare)
                this.expenseForm.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
            else
                this.expenseForm.addControl(controlName, new UntypedFormControl('', [Validators.required]));
        }, this);
        if (this.data.clientTypeId != ClientTypes.AgedCare) {
            this.expenseForm.controls['fundTypeId'].patchValue(null);
            this.expenseForm.controls['fundTypeId'].disable();
        }
        this.expenseForm.controls['invoiceNo'].clearValidators();
        this.expenseForm.controls['isClientApproved'].clearValidators();
        this.expenseForm.controls['isPaidByCustomer'].clearValidators();
        this.expenseForm.get('billPaymentTypeId').patchValue(1);

    }

    getReferenceData() {
        const referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (referenceData && referenceData !== null) {
            const refClientExpenseTypes = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CLIENT_EXPENSE_TYPES }) as IReferenceData[], 'name');
            const refBillPaymentTypes = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.BILL_PAYMENT_TYPES }) as IReferenceData[], 'name');
            this.clientExpenseTypes = refClientExpenseTypes;
            this.billPaymentTypes = refBillPaymentTypes;
        }
    }

    getClientExpenseDetails() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.clientExpensesController + this.configService.getClientExpenseDetails;
        const params: any = {
            "clientExpenseId": this.clientExpenseId,
            "clientId": this.clientId
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientExpenseTypes = data.returnObject.expenseTypes;
                        this.billPaymentTypes = data.returnObject.billPaymentTypes;
                        this.clientName = data.returnObject.clientName;
                        this.clientMobile = data.returnObject.clientMobile;
                        this.clientEmail = data.returnObject.clientEmail;
                        this.fundType = data.returnObject.fundType;

                        const clientExpenseDetails = data.returnObject.clientExpenseDetails;
                        if (clientExpenseDetails != null) {
                            clientExpenseDetails.dateOfExpense = new Date(clientExpenseDetails.dateOfExpense);
                        }
                        this.expenseItemDetails = clientExpenseDetails == null ? [] : clientExpenseDetails.expenseItemDetails;
                        this.expenseUploadDetails = clientExpenseDetails == null ? [] : clientExpenseDetails.expenseUploadDetails == null ? [] : clientExpenseDetails.expenseUploadDetails;

                        if (this.clientExpenseId > 0) {
                            this.expenseForm.patchValue(clientExpenseDetails);
                            this.disableOrEnableSupplierRelatedFields(clientExpenseDetails?.isPaidByCustomer);
                            this.formSubmitted = true;
                            if(this.isViewMode){
                                this.expenseForm.disable();
                            }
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

    saveExpense() {        
        this.formSubmitted = true;
        this.billPaymentTypeChange(this.expenseForm.get('billPaymentTypeId').value);
        if (this.expenseItemDetails.length > 0 && this.expenseForm.valid && this.expenseUploadDetails[0]) {

            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.clientExpensesController + this.configService.saveClientExpenseDetails;

            let formValues: any = this.expenseForm.getRawValue();

            const params = formValues;
            params.id = this.clientExpenseId;
            params.clientId = this.clientId;
            params.expenseItemDetails = this.expenseItemDetails;
            params.expenseUploadDetails = this.expenseUploadDetails;
            params.isClientApproved = this.expenseForm.get('isClientApproved').value == (undefined || null || false || '') ? false : true;
            params.isPaidByCustomer = this.expenseForm.get('isPaidByCustomer').value == (undefined || null || false || '') ? false : true;
            params.userLocalDateTime = moment().utcOffset(0, true).format();
            params.dateOfExpense = moment(params.dateOfExpense).utcOffset(0, true).format();
            if (this.expenseForm.get('accountNumber').disabled)
                params.accountNumber = null;

            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.clientExpenseId = data.returnObject.id;                            
                            if(this.clientExpenseId == 0){
                                this.notificationService.sucess();
                            }
                            else{
                                this.notificationService.sucess({customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                            } 
                            this.dialogRef.close();
                        }     
                        else {
                            data?.messages[0]?.description ? this.notificationService.error(data?.messages[0]?.description) : this.notificationService.error(null);
                        }                                           
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); this.dialogRef.close(); });

        }
        else {
            this.formsHandler.formValidation(this.expenseForm);
        }
    }

    public billPaymentTypeChange(billPaymentType: any): void {
        if (this.expenseForm.get('billPaymentTypeId').value == 1 && this.expenseForm.get('isPaidByCustomer').value)
            this.expenseForm.get('accountNumber').enable();
        else {
            this.expenseForm.get('accountNumber').disable();
            this.expenseForm.get('accountNumber').patchValue('');
        }
    }

    isPaidByCustomerChange(event: MatSlideToggleChange): void {
        this.onUpdatePaidByChange(event.checked);
    }

    onUpdatePaidByChange(isPaidByCustomer: boolean): void {
        this.expenseForm.get('supplierId').clearValidators();
        this.resetSupplierRelatedFields();
        if (isPaidByCustomer) {
            this.expenseForm.get('payeeName').patchValue(this.clientName);
            this.expenseForm.get('payeeMobileNo').patchValue(this.clientMobile);
            this.expenseForm.get('payeeEmail').patchValue(this.clientEmail);
            this.expenseForm.get('supplierId').patchValue(null);
        }
        else {
            this.expenseForm.get('supplierId').setValidators([Validators.required]);
        }
        this.expenseForm.get('supplierId').updateValueAndValidity();
        this.disableOrEnableSupplierRelatedFields(isPaidByCustomer);
    }

    getBillPaymentTypeText(): string{
        return this.billPaymentTypes.find(x => x.value == this.expenseForm.get('billPaymentTypeId').value)?.name || '';
    }

    resetSupplierRelatedFields(): void {
        this.expenseForm.get('payeeName').patchValue('');
        this.expenseForm.get('payeeMobileNo').patchValue('');
        this.expenseForm.get('payeeEmail').patchValue('');
        this.expenseForm.get('billPaymentTypeId').patchValue(1);
        this.expenseForm.get('bsb').patchValue('');
        this.expenseForm.get('accountNumber').patchValue('');
    }

    disableOrEnableSupplierRelatedFields(state: boolean): void {
        this.expenseForm.controls['supplierId'].clearValidators();
        if (state) {
            this.expenseForm.get('payeeName').disable();
            this.expenseForm.get('payeeMobileNo').enable();
            this.expenseForm.get('payeeEmail').enable();
            this.expenseForm.get('billPaymentTypeId').enable();
            this.expenseForm.get('bsb').enable();
            this.expenseForm.get('accountNumber').enable();
        }
        else {
            this.expenseForm.controls['supplierId'].addValidators([Validators.required]);
            this.expenseForm.get('payeeMobileNo').disable();
            this.expenseForm.get('payeeEmail').disable();
            this.expenseForm.get('billPaymentTypeId').disable();
            this.expenseForm.get('bsb').disable();
            this.expenseForm.get('accountNumber').disable();
        }
        this.expenseForm.controls['supplierId'].updateValueAndValidity();
    }

    supplierIdSelectChange(event) {
        this.getSupplier(event.value)
    }

    getSupplier(supplierId: any): void {
        if (supplierId == '') {
            return;
        }
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.supplierController + this.configService.getSupplier;
        const params: any = {
            "id": supplierId
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const supplier = data.returnObject;
                        this.expenseForm.get('payeeName').patchValue(supplier.name);
                        this.expenseForm.get('payeeEmail').patchValue(supplier.emailId);
                        this.expenseForm.get('payeeMobileNo').patchValue(supplier.phoneNumber);
                        this.expenseForm.get('billPaymentTypeId').patchValue(supplier.billPaymentTypeId);
                        this.expenseForm.get('bsb').patchValue(supplier.bsbBpay);
                        this.expenseForm.get('accountNumber').patchValue(supplier.accountNo);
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

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    fileSelectionChanged(id, event) {
        const files: FileList = event.target.files;
        if (files.length > 0)
            if (files[0].size / 1024 / 1024 < 5) {//Min 5mb
                this.readFile(files[0], id);
                event.target.value = null;
            }
            else {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.MaximumUploadFileSizeValidationMessage);
            }
    }

    readFile(file, id) {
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
                documentName: file.name,
                documentDetails:
                {
                    file: btoa(binary),
                    originalFileName: file.name,
                    fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                    fileSize: file.size,
                    fileName: file.name,
                    fileType: file.type,
                    isDeleted: false

                }
            };
            if (id == 0) {
                var fileTypeArray = this.imagePdfUploadRestrictions.split(',').map(function (item) {
                    return item.trim();
                });

                if (!fileTypeArray.some(x => file.name.includes(x))) {
                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.InvalidUpload);
                }
                else if (this.expenseUploadDetails.length < 3) {
                    this.expenseUploadDetails.push(fileDetail);
                }
                else {
                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                }
            }

        }.bind(this);

    }

    removeSelectedFile(file, index) {
        if (file) {
            this.expenseUploadDetails.splice(index, 1);
        }
    }

    public expenseItemDetails: any[] = [];
    public inlineFormGroup: UntypedFormGroup;
    private editedRowIndex: number;

    private closeEditor(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
        this.inlineFormGroup = undefined;
    }

    public addHandler({ sender }): void {
        this.closeEditor(sender);

        this.inlineFormGroup = new UntypedFormGroup({
            'id': new UntypedFormControl(0),
            'name': new UntypedFormControl('', Validators.required),
            'description': new UntypedFormControl('', Validators.required),
            'unitPrice': new UntypedFormControl('', [Validators.required, Validators.pattern(RegX.NINE_TWO_AMOUNT_PATTERN)]),
            'quantity': new UntypedFormControl('', [Validators.required, Validators.pattern(RegX.NINE_TWO_AMOUNT_PATTERN)]),
            'amount': new UntypedFormControl({ value: '', disabled: true }, [Validators.required])
        });
        sender.addRow(this.inlineFormGroup);
    }

    public removeHandler({ dataItem }) {
        const index: number = this.expenseItemDetails.indexOf(dataItem);
        if (index !== -1) {
            this.expenseItemDetails.splice(index, 1);
            this.expenseItemDetails.forEach((item, i) => { item['RowIndex'] = i + 1; })
        }
    }

    public saveHandler({ sender, rowIndex, formGroup, isNew }) {
        const item = formGroup.getRawValue();
        item.amount = item.unitPrice * item.quantity;
        if (isNew) {
            this.expenseItemDetails.push(item);
        }
        else {
            this.expenseItemDetails[rowIndex] = item;
        }
        sender.closeRow(rowIndex);
    }
    
    public cancelHandler({ sender, rowIndex }) {
        this.closeEditor(sender, rowIndex);
        if (this.expenseItemDetails.length == 0) {
            this.inlineFormGroup.reset;
        }
    }

    public editHandler({ sender, rowIndex, dataItem }) {
        this.closeEditor(sender);

        this.inlineFormGroup = new UntypedFormGroup({
            'id': new UntypedFormControl(dataItem.id),
            'name': new UntypedFormControl(dataItem.name, [Validators.required]),
            'description': new UntypedFormControl(dataItem.description, [Validators.required]),
            'unitPrice': new UntypedFormControl(dataItem.unitPrice, [Validators.required, Validators.pattern(/^(\d{1,10}|0|\.\d{1,2})($|\.$|\.\d{1,2}$)/)]),
            'quantity': new UntypedFormControl(dataItem.quantity, [Validators.required, Validators.pattern(/^(\d{1,10}|0|\.\d{1,2})($|\.$|\.\d{1,2}$)/)]),
            'amount': new UntypedFormControl({ value: dataItem.amount, disabled: true }, [Validators.required])
        });

        this.editedRowIndex = rowIndex;

        sender.editRow(rowIndex, this.inlineFormGroup);

    }

    public onEditChange(value: number): void {
        var amount = (this.inlineFormGroup.get('unitPrice').value ?? 0) * (this.inlineFormGroup.get('quantity').value ?? 0);
        this.inlineFormGroup.get('amount').patchValue(amount);
    }

}