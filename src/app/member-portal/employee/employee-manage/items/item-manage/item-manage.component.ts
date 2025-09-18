import { Component, EventEmitter, Input, OnInit, Output, ViewChild, Inject } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import * as _ from 'underscore';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Employee } from '../../models/employee';
import { DataStateChangeEvent, GridDataResult, PagerSettings, RemoveEvent } from '@progress/kendo-angular-grid';
import { FileRestrictions, UploadEvent } from '@progress/kendo-angular-upload';
import { EmployeeItem } from '../../models/employee-item';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { finalize } from 'rxjs/operators';
import { MatSelectChange } from '@angular/material/select';
import { process, State } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { EmployeeItemCustomFieldAnswer } from '../../models/employee-item-custom-field-answer';
import { EmployeeItemComplianceAnswer } from '../../models/employee-item-compliance-answer';
import { MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { UploadHistoryDialogComponent } from './upload-history-dialog/upload-history-dialog.component';
import { UploadApprovalDialogComponent } from './upload-approval-dialog/upload-approval-dialog.component';
import { LookupDetails } from '../../../../../../shared/models/lookup-model-general';
import { UploadFileRestrictions } from '../../../../../../shared/models/general-constants';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { DateAdapter } from '@angular/material/core';
import { DateFormat } from '../../../../../../shared/constants/constant';

@Component({
  selector: 'app-item-manage',
  templateUrl: './item-manage.component.html',
  styleUrls: ['./item-manage.component.scss']
})
export class ItemManageComponent implements OnInit {

  public employeeItemManageForm: UntypedFormGroup;
  public itemTypes: LookupDetails[];
  public items: any[];
  currentEmployeeDetails: any;
  isEditView: boolean = false;
  @Input('employeeItemId') employeeItemId: number;
  @Input('formData') currentEmployee: Employee;
  @Output() showItemView = new EventEmitter<boolean>();
  currentEmployeeItem: EmployeeItem = new EmployeeItem();
  currentItem: any;
  private formControlNames = ['itemTypeId', 'itemId', 'issuedDate', 'expirationDate', 'employeeItemDocumentDetails'];
  @ViewChild('fileUploadItemDocument') fileUploadItemDocument;
  employeeItemApprovalAllowed: boolean = false;

  public secondaryDetailGridData: GridDataResult;
    secondaryDetailGridModel: any[];

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  constructor(private _dataService: DataService, private configService: Configuration, private route: ActivatedRoute, private router: Router,
    private notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService,
    private matDialog: MatDialog,
    private permissionsService: NgxPermissionsService,
    public dialogRef: MatDialogRef<ItemManageComponent>,
    private dateAdapter: DateAdapter<Date>,
    @Inject(MAT_DIALOG_DATA) public data: any) {
    this.paginationConfig = this._paginationService.updatePagination();
      this.state = this._paginationService.state;
      this.dateAdapter.setLocale(DateFormat);
      this.currentEmployeeDetails = data;
  }

  ngOnInit(): void {
    this.initializeFormControls();
    var employeeRefData = this.data.employeeRefData;
    this.employeeItemId = this.data.employeeItemId;
    if (employeeRefData && employeeRefData !== null) {
      this.itemTypes = _.sortBy(_.where(employeeRefData, { typeId: ReferenceDataTypes.ITEM_TYPES }) as IReferenceData[], 'name');
    }

    if (this.employeeItemId) {
      this.getEmployeeItemById(this.employeeItemId);
      this.enableControlls(false);
    }

      this.handlePermission();
      this.subscribeToDigitalDateChanges();
  }

  private initializeFormControls() {
    this.employeeItemManageForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.employeeItemManageForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);
    this.employeeItemManageForm.get('employeeItemDocumentDetails').setValidators([]);
    this.employeeItemManageForm.addControl('customFieldFormGroup', new UntypedFormGroup({}));
    this.employeeItemManageForm.get('issuedDate').disable();
    this.employeeItemManageForm.get('expirationDate').disable();
    this.currentEmployeeItem.employeeItemDocumentDetails = [];
  }

  navigateToPreviousStage() {
    if (this.isEditView) {
      this.showItemView.emit(false);
      this.dialogRef.close();
    }

    if (this.employeeItemId) {
      this.getEmployeeItemById(this.employeeItemId);
    }
    this.isEditView = true;
    this.enableControlls(true);
  }

  editView() {
    this.isEditView = true;
    this.enableControlls(true);
  }

  getEmployeeItemById(employeeItemId) {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.employeeItemController + this.configService.getEmployeeItem;
    const params: any = {
      "id": employeeItemId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.currentEmployeeItem = data.returnObject;
            this.employeeItemManageForm.get('itemId').setValue(this.currentEmployeeItem.itemId);
            this.employeeItemManageForm.get('employeeItemDocumentDetails').setValue(this.currentEmployeeItem.employeeItemDocumentDetails);
            this.employeeItemManageForm.get('expirationDate').setValue(new Date(this.currentEmployeeItem.expirationDate));
            this.employeeItemManageForm.get('issuedDate').setValue(new Date(this.currentEmployeeItem.issuedDate));
            this.employeeItemManageForm.get('itemTypeId').setValue(this.currentEmployeeItem.item.itemTypeId);
            this.getItemsByItemType(this.currentEmployeeItem.item.itemTypeId);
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

  getItemsByItemType(itemTypeId) {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.employeeItemController + this.configService.getItems;
    const params: any = {
        "id": itemTypeId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.items = data.returnObject;
            if (this.employeeItemId) {
              this.employeeItemManageForm.get('itemId').patchValue(this.currentEmployeeItem.itemId);
                this.currentItem = this.items.find(x => x.id == this.currentEmployeeItem.itemId);
              for (var secondary of this.currentItem?.secondaryDetails) {
                secondary.isSelected = false;
                secondary.btnLabel = "Select This";
                for (var tertiary of secondary.tertiaries) {
                  tertiary.isSelected = false;
                  tertiary.btnLabel = "Select This";
                  if (this.currentEmployeeItem.employeeItemComplianceAnswers) {
                    for (var editRecord of this.currentEmployeeItem.employeeItemComplianceAnswers) {
                      if (editRecord.itemSecondaryFieldTeritoraryId == tertiary.id) {
                        tertiary.isSelected = true;
                        tertiary.btnLabel = "Remove";
                      }
                    }
                  }
                }
                if (this.currentEmployeeItem.employeeItemComplianceAnswers) {
                  for (var editRecord of this.currentEmployeeItem.employeeItemComplianceAnswers) {
                    if (editRecord.itemSecondaryFieldsId == secondary.id) {
                      secondary.isSelected = true;
                      secondary.btnLabel = "Remove";
                    }
                  }
                }
              }
              this.manipulateValues();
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

  itemTypeChange(event: MatSelectChange) {
    if(event.value)
      this.currentItem = null;
      this.getItemsByItemType(event.value);
  }

  itemChange(event: MatSelectChange) {
    this.currentItem = this.items.find(x => x.id == event.value);
    for (var secondary of this.currentItem?.secondaryDetails) {
      secondary.isSelected = false;
      secondary.btnLabel = "Select This";
      for (var tertiary of secondary.tertiaries) {
        tertiary.isSelected = false;
        tertiary.btnLabel = "Select This";
      }
    }
    this.manipulateValues();
    this.setDisabledFields();
  }

  setDisabledFields() {
    if (this.currentItem && this.currentItem?.issuedDateRequired) {
      this.employeeItemManageForm.get('issuedDate').enable();
    }
    else {
      this.employeeItemManageForm.get('issuedDate').disable();
    }
    if (this.currentItem && this.currentItem?.expirationDateRequired) {
      this.employeeItemManageForm.get('expirationDate').enable();
    }
    else {
      this.employeeItemManageForm.get('expirationDate').disable();
    }
  }

  manipulateValues() {

    if (this.currentItem) {

      this.employeeItemManageForm.removeControl('customFieldFormGroup');

      this.employeeItemManageForm.addControl('customFieldFormGroup', new UntypedFormGroup({}));

        let customFieldFormGroup = this.employeeItemManageForm.get('customFieldFormGroup') as UntypedFormGroup;

        if (!this.currentItem?.customFieldsNotRequired) {
            for (var customField of this.currentItem?.customFieldDetails) {
                if (this.employeeItemId && !this.isEditView) {
                    if (customField.customFieldTypeId == 1)
                        customFieldFormGroup.addControl('' + customField.id, new UntypedFormControl({ value: this.currentEmployeeItem.employeeItemCustomFieldAnswers?.find(x => x.itemCustomFieldsId == customField.id)?.fieldValue, disabled: true }, [Validators.required]));
                    else if (customField.customFieldTypeId == 2) {
                        for (var customFieldOption of customField.customFieldOptions) {
                            if (this.currentEmployeeItem.employeeItemCustomFieldAnswers && this.currentEmployeeItem.employeeItemCustomFieldAnswers.find(x => (x.itemCustomFieldsId == customField.id) && (x.itemCustomFieldOptionId == customFieldOption.id)))
                                customFieldFormGroup.addControl('customFieldOption-' + customFieldOption.id, new UntypedFormControl({ value: true, disabled: true }));
                            else
                                customFieldFormGroup.addControl('customFieldOption-' + customFieldOption.id, new UntypedFormControl({ value: false, disabled: true }));
                        }
                    }
                }
                else {
                    if (customField.customFieldTypeId == 1)
                        customFieldFormGroup.addControl('' + customField.id, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
                    else if (customField.customFieldTypeId == 2) {
                        for (var customFieldOption of customField.customFieldOptions) {
                            if (this.currentEmployeeItem.employeeItemCustomFieldAnswers && this.currentEmployeeItem.employeeItemCustomFieldAnswers.find(x => (x.itemCustomFieldsId == customField.id) && (x.itemCustomFieldOptionId == customFieldOption.id)))
                                customFieldFormGroup.addControl('customFieldOption-' + customFieldOption.id, new UntypedFormControl({ value: true, disabled: false }));
                            else
                                customFieldFormGroup.addControl('customFieldOption-' + customFieldOption.id, new UntypedFormControl({ value: false, disabled: false }));
                        }
                    }
                }
            }
        }
      this.secondaryDetailGridModel = this.currentItem?.secondaryDetails;
      this.secondaryDetailGridData = process(this.secondaryDetailGridModel, this.state);

    }
  }

  public showTertiaries(dataItem: any, index: number): boolean {
    return dataItem.tertiaries.length > 0;
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.secondaryDetailGridData = process(this.secondaryDetailGridModel, this.state);
  }

  selectItem(dataItem: any, isTertiary: boolean) {

    if (isTertiary) {

      for (let secondary of this.currentItem?.secondaryDetails) {

        for (let tertiary of secondary.tertiaries) {
          if (tertiary.id == dataItem.id) {
            secondary.isSelected = true;
            secondary.btnLabel = "Remove";
          }
        }
      }
    }

    dataItem.isSelected = !dataItem.isSelected
    dataItem.btnLabel = dataItem.isSelected ? "Remove" : "Select This";
  }

    saveEmployeeItem() {
    if (this.employeeItemManageForm.valid) {
      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.employeeItemController;

      let formValues: any = this.employeeItemManageForm.getRawValue();
      let employeeItem: EmployeeItem = JSON.parse(JSON.stringify(this.currentEmployeeItem));
        employeeItem.employeeId = this.currentEmployeeDetails.employee.id;
        
      employeeItem.itemId = this.currentItem?.id;
      employeeItem.item = null;
      employeeItem.issuedDate = formValues.issuedDate ? formValues.issuedDate : null;
      employeeItem.expirationDate = formValues.expirationDate ? formValues.expirationDate : null;
      employeeItem.isEvidenceNotRequired = this.currentItem?.uploadEvidenceNotRequired;
      let customFieldFormGroup = this.employeeItemManageForm.get('customFieldFormGroup') as UntypedFormGroup;
        employeeItem.employeeItemCustomFieldAnswers = [];
        if (!this.currentItem?.customFieldsNotRequired) {
            for (let customField of this.currentItem?.customFieldDetails) {

                if (customField.customFieldTypeId == 1) {
                    let customFieldAnswer: EmployeeItemCustomFieldAnswer = new EmployeeItemCustomFieldAnswer();
                    customFieldAnswer.employeeItemId = this.employeeItemId ? this.employeeItemId : 0;
                    customFieldAnswer.itemCustomFieldsId = customField.id;
                    customFieldAnswer.fieldValue = customFieldFormGroup.get('' + customField.id).value;
                    employeeItem.employeeItemCustomFieldAnswers.push(customFieldAnswer);
                }
                else if (customField.customFieldTypeId == 2) {
                    for (let customFieldOption of customField.customFieldOptions) {
                        if (customFieldFormGroup.get('customFieldOption-' + customFieldOption.id).value) {
                            let customFieldOptionAnswer: EmployeeItemCustomFieldAnswer = new EmployeeItemCustomFieldAnswer();
                            customFieldOptionAnswer.employeeItemId = this.employeeItemId ? this.employeeItemId : 0;
                            customFieldOptionAnswer.itemCustomFieldsId = customField.id;
                            customFieldOptionAnswer.itemCustomFieldOptionId = customFieldOption.id;
                            employeeItem.employeeItemCustomFieldAnswers.push(customFieldOptionAnswer);
                        }
                    }
                }
            }
        }
      employeeItem.employeeItemComplianceAnswers = [];
        for (let secondaryDetail of this.secondaryDetailGridModel) {
          if (secondaryDetail.isSelected) {
            let complienceAnswer: EmployeeItemComplianceAnswer = new EmployeeItemComplianceAnswer();
            complienceAnswer.itemSecondaryFieldsId = secondaryDetail.id;
            complienceAnswer.employeeItemId = this.employeeItemId ? this.employeeItemId : 0;

            for (let tertiary of secondaryDetail.tertiaries) {
              let tertiaryComplienceAnswer: EmployeeItemComplianceAnswer = new EmployeeItemComplianceAnswer();
              tertiaryComplienceAnswer.itemSecondaryFieldsId = secondaryDetail.id;
              if (tertiary.isSelected) {
                tertiaryComplienceAnswer.itemSecondaryFieldTeritoraryId = tertiary.id;
                employeeItem.employeeItemComplianceAnswers.push(tertiaryComplienceAnswer);
              }
            }

            employeeItem.employeeItemComplianceAnswers.push(complienceAnswer);
          }

        }

      this._dataService.getAllByPost<any>(actionUrl, employeeItem)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.currentEmployeeItem = data.returnObject;
                this.employeeItemId = this.currentEmployeeItem.id;
                this.isEditView = false;
              this.employeeItemManageForm.get('itemId').setValue(this.currentEmployeeItem.itemId);
              this.employeeItemManageForm.get('employeeItemDocumentDetails').setValue(this.currentEmployeeItem.employeeItemDocumentDetails);
              this.employeeItemManageForm.get('expirationDate').setValue(new Date(this.currentEmployeeItem.expirationDate));
              this.employeeItemManageForm.get('issuedDate').setValue(new Date(this.currentEmployeeItem.issuedDate));
              this.employeeItemManageForm.get('itemTypeId').setValue(this.currentEmployeeItem.item.itemTypeId);
              this.manipulateValues();
              this.enableControlls(false);

              this.notificationService.sucess(null);
            }
            else {
                this.notificationService.error(data.messages[0].description);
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
      this.validateAllFormFields(this.employeeItemManageForm);
    }
  }

  enableControlls(isEnable: boolean) {
    for (var control in this.employeeItemManageForm.controls) {
      if (isEnable) {
        this.employeeItemManageForm.controls[control].enable();
      }
      else {
        this.employeeItemManageForm.controls[control].disable();
      }
    }
    if (isEnable && this.isEditView)
      this.setDisabledFields();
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

  public uploadRestrictions: FileRestrictions = {
    allowedExtensions: UploadFileRestrictions.fileType
  };

  valueChange(event: UploadEvent, fileUploadList: any[], documentType: number) {
    var self = this;
    var uploadArray = [];

    for (let i = 0; i < event.files.length; i++) {

      let file = event.files[i];

      if (!file.validationErrors) {

        if (file != null) {

          var fileInfo: any = {};

          var reader = new FileReader();
          reader.readAsArrayBuffer(file.rawFile);

          reader.onload = function () {
            var binary = "";
            var bytes = new Uint8Array(<ArrayBuffer>reader.result);
            var length = bytes.byteLength;
            for (var i = 0; i < length; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            var splitFileName = file.name.split(file.extension, 1);
            var derivedFileNmae = !_.isNull(splitFileName) ? splitFileName[0] : file.name;
            fileInfo['originalFileName'] = file.name;
            fileInfo['name'] = file.name;
            fileInfo['fileName'] = derivedFileNmae + '_' + file.uid + file.extension;
            fileInfo['fileSize'] = file.size;
            fileInfo['fileType'] = file.rawFile.type;
            fileInfo['fileExtension'] = file.extension;
            fileInfo['supportRequestDocumentTypeId'] = documentType;
            fileInfo['file'] = btoa(binary);
            if (_.isNull(fileUploadList))
              fileUploadList = [];
            fileUploadList.push(fileInfo);

          };

        }
      }
    }
  }

  removeEventHandler(files: RemoveEvent, fileUploadList: any[], selectedFiles: any): void {
    if (!_.isNull(files)) {
      selectedFiles.removeFilesByUid(files[0]['uid']);
      this.currentEmployeeItem.employeeItemDocumentDetails = _.reject(this.currentEmployeeItem.employeeItemDocumentDetails, function (d) {
        if (!_.isEmpty(files[0]['fileName'])) {
          return d.fileName === files[0]['fileName'];
        }
        else {
          return d.name === files[0]['name'];
        }
      });

    }
  }

  viewEventHandler(files: any) {

    if (!_.isNull(files)) {

      if (!_.isEmpty(files[0].fileUrl)) {
        window.open(files[0].fileUrl, '_blank');
      }
    }
  }

  showHistory() {

    if (this.employeeItemId > 0) {
      const dialogRef = this.matDialog.open(UploadHistoryDialogComponent,{
        width: "48%",
        height: "100%",
        panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
        position: { right: "0", top: "0" },
      });
      dialogRef.componentInstance.employeeItemId = this.employeeItemId;
      dialogRef.disableClose = true;
      dialogRef.afterClosed().subscribe(result => {
          
      });

  }
  }

  showApprovalDialog() {

    if (this.employeeItemId > 0) {
      var employeeItem = new EmployeeItem();
      employeeItem.id = this.employeeItemId;
      employeeItem.employeeItemStatusId = this.currentEmployeeItem.employeeItemStatusId;
      const dialogRef = this.matDialog.open(UploadApprovalDialogComponent,{
        width: "48%",
        height: "100%",
        panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
        position: { right: "0", top: "0" },
      });
      dialogRef.componentInstance.employeeItem = employeeItem;
      dialogRef.afterClosed().subscribe(result => {
        this.getEmployeeItemById(this.employeeItemId);
      });

  }
  }

  handlePermission() {

    this.permissionsService.hasPermission(PermissionList.EmployeeItemApproval).then((success) => {
        
        this.employeeItemApprovalAllowed = success;
    })
  }

  subscribeToDigitalDateChanges() {
    let startDateSelected = false;
    let endDateSelected = false;

    this.employeeItemManageForm.get('issuedDate')?.valueChanges.subscribe((issuedDate) => {
      startDateSelected = !!issuedDate;
      if (startDateSelected && endDateSelected) {
        this.updateDigitalDateControlsValidity('issuedDate', issuedDate);
        startDateSelected = true;
      }
    });

    this.employeeItemManageForm.get('expirationDate')?.valueChanges.subscribe((expirationDate) => {
      endDateSelected = !!expirationDate;
      if (startDateSelected && endDateSelected) {
        this.updateDigitalDateControlsValidity('expirationDate', expirationDate);
        endDateSelected = true;
      }
    });
  }
  updateDigitalDateControlsValidity(controlName: string, value: any) {
    const control = this.employeeItemManageForm.get(controlName);
    if (!control) return;
    const startDateValue = this.employeeItemManageForm.get('issuedDate')?.value;
    const startDateControl = this.employeeItemManageForm.get('issuedDate');
    if (controlName === 'expirationDate' && value && startDateValue && new Date(value) < new Date(startDateValue)) {
      control.setErrors({ endDateLessThanStartDate: true });
      startDateControl.setErrors(null);
    }
  }

}

