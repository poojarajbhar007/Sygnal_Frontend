import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { adjustDateForTimeOffset, convertDateTimeToTimeString, convertTimeToDateObj } from 'src/shared/utilities/helpers/date-helper';
import { finalize, map, switchMap } from "rxjs/operators";
import { ShiftTypeDetail } from '../custom-billing-model/ShiftTypeDetail';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';


@Component({
  selector: 'app-create-custom-billing-template',
  templateUrl: './create-custom-billing-template.component.html',
  styleUrls: ['./create-custom-billing-template.component.scss']
})
export class CreateCustomBillingTemplateComponent implements OnInit {

  dialogRef: any;
  title: any;
  public id: number;
  private languageFileObject: any;
  public billingTemplateForm: UntypedFormGroup;
  public clientTypeList: any;
  public subsidiaryList: any;
  public shiftTypeGridData: any[] = [];
  editedRowIndex_ShiftType: Number;
  public shiftTypeForm: UntypedFormGroup;
  public isCustom: boolean = true;
  public isSave: boolean = true;
  constructor(public dialog: MatDialogRef<CreateCustomBillingTemplateComponent>,
    private configs: Configuration,
    private formBuilder: UntypedFormBuilder,
    private blockUIService: UILoaderService,
    private _dataService: DataService,
    private notificationService: NotificationHandlerService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.title = ((data) && data.id > 0) ? 'App.Dashboard.Settings.CompanyConfiguration.EditCustomBillingTemplate' : 'App.Dashboard.Settings.CompanyConfiguration.CreateCustomBillingTemplate';
    this.isCustom = data.isCustom;
    this.isSave = ((data) && data.id > 0);
    this.languageFileObject = this.configs.languageFileObject;
    this.dialogRef=dialog;
  }
  ngOnInit(): void {
    this.id = this.data.id;
    this.createForm();
    this.getReferenceData();
    this.loadData();

  }

  createForm() {
    this.billingTemplateForm = new UntypedFormGroup({
      id: new UntypedFormControl(this.id),
      billingTemplateName: new UntypedFormControl('', [Validators.required,Validators.maxLength(50)]),
      clientTypeId: new UntypedFormControl('', Validators.required),
      description: new UntypedFormControl('',Validators.maxLength(70)),
      assignedSubsidiaries: new UntypedFormControl(null, [Validators.required]),
      shiftTypeDetails: this.formBuilder.array([])
    });

  }

  get shiftTypeDetailsArray(): UntypedFormArray {
    return this.billingTemplateForm.get('shiftTypeDetails') as UntypedFormArray
  }


  getReferenceData() {
    this.clientTypeList = _.where(this.data.referenceData, {  typeId: ReferenceDataTypes.CLIENT_TYPES, isDefault: true }) as IReferenceData[];
    this.subsidiaryList = _.where(this.data.referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[];
  }

  loadData() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.companyConfigurationController + this.configs.getBillingTemplateById;
    var params: any = {
      id: this.id == null ? 0 : this.id
    };
    this._dataService.getAllByGet<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //Bind grid data
            if (!_.isEmpty(data.returnObject)) {
              this.bindFormData(data.returnObject);
              if (data.returnObject.id > 0) {
                this.billingTemplateForm.disable();
                this.changeToViewMode();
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
  bindFormData(data: any) {
    this.billingTemplateForm.get('id').patchValue(data.id);
    this.billingTemplateForm.get('billingTemplateName').patchValue(data.billingTemplateName);
    this.billingTemplateForm.get('clientTypeId').patchValue(data.clientTypeId);
    this.billingTemplateForm.get('description').patchValue(data.description);
    _.each(data.shiftTypeScheduleDetails, function (obj, index) {
      if (obj.shiftTypeName == undefined || obj.shiftTypeName == null) {
        obj.shiftTypeName = index + 1;
      }
      obj.startTime = convertTimeToDateObj(obj.startTime);
      obj.endTime = convertTimeToDateObj(obj.endTime);
    });
    const savedSubsidiaries = [];
    _.each(data.assignedSubsidiaries, function (obj) {
      let filteredSubsidiary = this.subsidiaryList.filter(f => f.value === obj.toString());
      const tmpObj = { value: String(filteredSubsidiary[0].value), name: filteredSubsidiary[0].name };
      if (filteredSubsidiary !== null && filteredSubsidiary.length > 0) {
          savedSubsidiaries.push(tmpObj);
      }
    },this);
    this.billingTemplateForm.get('shiftTypeDetails').patchValue(data.shiftTypeScheduleDetails);
    this.billingTemplateForm.get('assignedSubsidiaries').patchValue(savedSubsidiaries);    
    this.shiftTypeGridData = data.shiftTypeScheduleDetails;
  }


  public createShiftTypeFormGroup(dataItem: any, mode: any) {
    this.shiftTypeForm = new UntypedFormGroup({
      id: mode == 'add' ? new UntypedFormControl(0) : new UntypedFormControl(dataItem.id),
      shiftTypeName: new UntypedFormControl(dataItem.shiftTypeName),
      startTime: new UntypedFormControl({ value: convertTimeToDateObj(dataItem.startTime), disabled: true }),
      endTime: new UntypedFormControl('', Validators.required)
    });
  }


  public editHandlerShiftType({ sender, rowIndex, dataItem }) {
    this.closeEditor_ShiftType(sender);
    this.createShiftTypeFormGroup(dataItem, 'edit');
    this.editedRowIndex_ShiftType = rowIndex;
    sender.editRow(rowIndex, this.shiftTypeForm);
  }

  private closeEditor_ShiftType(grid, rowIndex = this.editedRowIndex_ShiftType) {
    grid.closeRow(rowIndex);
    this.editedRowIndex_ShiftType = undefined;
    this.shiftTypeForm = undefined;
  }

  public addHandlerShiftType({ sender }) {
    this.closeEditor_ShiftType(sender);
    let newObj = new ShiftTypeDetail();
    newObj.id = 0;
    newObj.shiftTypeName = (this.shiftTypeGridData.length + 1).toString();
    newObj.startTime = (this.shiftTypeGridData.length == 0) ? "00:00:00" : this.shiftTypeGridData[this.shiftTypeGridData.length - 1].endTime;
    this.createShiftTypeFormGroup(newObj, 'add');
    sender.addRow(this.shiftTypeForm);
  }

  public cancelHandlerShiftType({ sender, rowIndex }) {
    this.closeEditor_ShiftType(sender, rowIndex);
  }

  public saveHandlerShiftType({ sender, rowIndex, formGroup, isNew }) {
    const item = formGroup.getRawValue();
    if(convertDateTimeToTimeString(item.endTime)== "23:59:00"){
      item.endTime=convertTimeToDateObj("23:59:59");
    }
    let tmpStartTime=this.shiftTypeGridData && this.shiftTypeGridData.length>0?this.shiftTypeGridData[0].startTime:item.startTime;
    if (this.shiftTypeForm?.invalid || (tmpStartTime <=item.endTime && item.endTime<=item.startTime)) {
      return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidShiftBreakdown);
    }
    if (isNew) {
      this.shiftTypeGridData.push(item);
    }
    else {
      this.shiftTypeGridData[rowIndex] = item;
      this.clearShiftTypeGrid(rowIndex);
    }
    
    this.shiftTypeDetailsArray.push(this.shiftTypeForm);
    sender.closeRow(rowIndex);
  }

  public clearShiftTypeGrid(index:number){
    for(var i = this.shiftTypeDetailsArray.length-1; i > index; i--){
      this.shiftTypeGridData.splice(i, 1);
           this.shiftTypeDetailsArray.removeAt(i);
  }
  }

  public removeHandlerShiftType({ dataItem }) {
    const index: number = this.shiftTypeGridData.indexOf(dataItem);
    let indexArray = this.shiftTypeDetailsArray.controls.findIndex(
      (x) => x.value == dataItem
    );
    if (index !== -1) {
      this.shiftTypeGridData.splice(index, 1);
      this.shiftTypeGridData.forEach((item, i) => { item['RowIndex'] = i + 1; })
      this.shiftTypeDetailsArray.removeAt(indexArray);
    }
    if (this.shiftTypeGridData.length == 0) {
      this.shiftTypeForm.reset;
    }
  }

  changeToViewMode() {
    if (this.isCustom) {
      this.billingTemplateForm.get('billingTemplateName').enable();
      this.billingTemplateForm.get('description').enable();
    } else {
      this.billingTemplateForm.get('description').enable();
    }
  }
  getDataDiff(startDate,endDate) {
    var diff = endDate.getTime() - startDate.getTime();
    var days = Math.floor(diff / (60 * 60 * 24 * 1000));
    var hours = Math.floor(diff / (60 * 60 * 1000)) - (days * 24);
    var minutes = Math.floor(diff / (60 * 1000)) - ((days * 24 * 60) + (hours * 60));
    return { day: days, hour: hours, minute: minutes};
  }
  
  save() {
    if (this.billingTemplateForm.valid) {
      if (!(this.shiftTypeGridData.length > 0)) {
        return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.InvalidShiftBreakdown);
      }
      var dateTimeDifference = this.getDataDiff(this.shiftTypeGridData[0].startTime,this.shiftTypeGridData[this.shiftTypeGridData.length - 1].endTime);
      if (this.isCustom &&(dateTimeDifference.day > 0 ||!(dateTimeDifference.hour == 23 && dateTimeDifference.minute==59))) {
        return this.notificationService.error(this.languageFileObject.default.Shared.ToastrMessages.Message.ShiftBrakdownPeriodNotValid);
      }

      this.blockUIService.startBlockUILoader();
      const model = this.billingTemplateForm.getRawValue();
      let currentSubsidiaries = this.billingTemplateForm.get('assignedSubsidiaries').value.map(({ value }) => Number(value));
      model['assignedSubsidiaries'] = currentSubsidiaries;
      model.shiftTypeScheduleDetails = this.shiftTypeGridData;
      _.each(model.shiftTypeScheduleDetails, function (obj) {
        obj.shiftTypeId = null;
        obj.shiftTypeName = null;
        obj.startTime = convertDateTimeToTimeString(obj.startTime);
        obj.endTime = convertDateTimeToTimeString(obj.endTime);
      });
   
      const url = this.configs.companyConfigurationController +  this.configs.saveCustomBillingTemplate;
      this._dataService.add<any>(url, model)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              if (model.id > 0) {
                this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
              } else {
                this.notificationService.sucess();
              }
              this.id = data.returnObject;
              this.loadData();
              this.closeDialog();
            }
            else {
              this.notificationService.error(data.messages[0].description);
              this.bindFormData(model);
            }
          }
        },
          error => () => {
            this.notificationService.error(null);
          });
    }
    else {
      this.billingTemplateForm.markAllAsTouched();
    }
  }

  closeDialog() { this.dialogRef.close(true); }
}
