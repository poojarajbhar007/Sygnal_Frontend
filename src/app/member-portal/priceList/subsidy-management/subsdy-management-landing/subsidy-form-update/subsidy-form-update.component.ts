import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import moment from 'moment';
import { SubsidyFormType } from '../../models/subsidy-form-type';
import { SubsidyConstant } from '../../models/subsidy-constant';

@Component({
  selector: 'app-subsidy-form-update',
  templateUrl: './subsidy-form-update.component.html',
  styleUrls: ['./subsidy-form-update.component.scss']
})
export class SubsidyFormUpdateComponent implements OnInit, OnChanges {

  @Input() primaryData: any[];
  @Input() groupCode: number;
  @Input() subsidyFormType: SubsidyFormType;
  @Input() ratesData: any[];
  @Input() hasManageSubsidyAccess = false;
  @Output() formSubmitted: EventEmitter<any> = new EventEmitter();

  public dataExist: boolean = true;
  public data = [];

  subsidyForm: UntypedFormGroup;

  //public readonly rateColumn = 'dailyRate';
  public readonly rateColumn = 'annualRate';
  public readonly startDateColumn = 'startDate';
  public readonly expiryDateColumn = 'expiryDate';
  public maxMinDates = new Map<string, any>();

  constructor(private blockUIService: UILoaderService) { }

  ngOnInit(): void {
    this.blockUIService.startBlockUILoader();
  }

  public buildForm(): void {
 
    const formGroupFields = this.getFormControlsFields();
    this.subsidyForm = new UntypedFormGroup(formGroupFields);
    this.blockUIService.stopBlockUILoader();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ("primaryData" in changes) {
      this.dataExist = this.primaryData.length > 0;
      this.data = this.dataExist ? this.primaryData : this.ratesData
      this.buildForm();
      this.setInitialMinMaxDates();
      this.blockUIService.stopBlockUILoader();
    }
  }

  getFormControlsFields() {
    const formGroupFields = {};
    for (const row of this.data) {
      const id = this.getIdVal(row);
      formGroupFields[id + '-' + this.rateColumn] =
        new UntypedFormControl({
          value: (this.dataExist) ? row.annualRate : '',
          disabled: !this.hasManageSubsidyAccess || this.subsidyFormType === SubsidyFormType.History
        }, [Validators.required]);
      formGroupFields[id + '-' + this.startDateColumn] =
        new UntypedFormControl({
          value: (this.dataExist) ? new Date(moment.parseZone(row.startDate).format('YYYY-MM-DD')) : '',
          disabled: !this.hasManageSubsidyAccess || this.subsidyFormType === SubsidyFormType.History
        },
          [Validators.required]);
      formGroupFields[id + '-' + this.expiryDateColumn] =
        new UntypedFormControl({
          value: (this.dataExist) ? new Date(moment.parseZone(row.expiryDate).format('YYYY-MM-DD')) : '',
          disabled: !this.hasManageSubsidyAccess || this.subsidyFormType === SubsidyFormType.History
        }, [Validators.required]);
    }
    return formGroupFields;
  }

  getDailyRateDisplayValue(): string {
     switch (this.groupCode) {
      case SubsidyConstant.hcSubsidyRateGrpCode:
        return 'App.Dashboard.PriceList.SubsidyManagement.HomeCareSubsidyRates';
      case SubsidyConstant.dementiaSupplementGrpCode:
      case SubsidyConstant.eachdSupplementGrpCode:
        return 'App.Dashboard.PriceList.SubsidyManagement.AnnualAmountOfSupplement';
      case SubsidyConstant.oxygenSupplementGrpCode:
        return 'App.Dashboard.PriceList.SubsidyManagement.AmountOfSupplement';
      case SubsidyConstant.hcViabilitySupplementGrpCode:
      case SubsidyConstant.ariaScoreGrpCode:
        return 'App.Dashboard.PriceList.SubsidyManagement.AnnualSubsidyRate';
      default:
        return '';
    }
  }

  getIdVal(row): Number {
    if (!!row) {
      return (this.dataExist) ? row.id : row.subsidySupplementId;
    }
    else {
      return undefined;
    }
  }

  getFormControlName(rowItem: any, columnName: string): string {
    return this.getFormControlNameById(this.getIdVal(rowItem), columnName);
  }

  private getFormControlNameById(rowItem: Number, columnName: string): string {
    return `${rowItem}-${columnName}`;
  }

  getMaxDate(rowItem: any, columnName: string): Date {
    const formControlName = `${this.getIdVal(rowItem)}-${columnName}`;
    return this.maxMinDates.get(formControlName)?.max || undefined;
  }

  getMinDate(rowItem: any, columnName: string): Date {
    const formControlName = `${this.getIdVal(rowItem)}-${columnName}`;
    return this.maxMinDates.get(formControlName)?.min || undefined;
  }

  isFieldInvalid(rowData: any, fieldName: string, errorMsg: string): boolean {
    const formCtrlName = this.getFormControlName(rowData, fieldName);
    return this.subsidyForm.get(formCtrlName).touched &&
      ((!!errorMsg && this.subsidyForm.get(formCtrlName).hasError(errorMsg)) ||
        (!errorMsg && this.subsidyForm.get(formCtrlName).invalid));
  }

  triggerFormClear(): void {
    this.subsidyForm.reset();
  }

  triggerFormSubmit(): void {
    this.subsidyForm.markAllAsTouched();
    if (this.subsidyForm.valid) {
      this.blockUIService.startBlockUILoader()
      const requestObj = this.processFormValues();
      this.formSubmitted.emit(requestObj);
    }
  }

  processFormValues(): any[] {
    const processedData = new Map<Number, object>();
    const formData = this.subsidyForm.getRawValue();
    for (const key of Object.keys(formData)) {
      const keyParts = key.split('-');
      const idVal = Number(keyParts[0]);
      const fieldName = keyParts[1];

      const idCol = this.dataExist ? 'subsidySupplementDetailId' : 'subsidySupplementId';
      let rowData = processedData.get(idVal);
      if (!rowData) {
        rowData = {};
        rowData[idCol] = idVal;
      }
      rowData[fieldName] = (fieldName === this.rateColumn) ?
        isNaN(formData[key].toString()) ? formData[key] : parseFloat(formData[key].toString()) :
        (fieldName === this.startDateColumn) ? moment(formData[key]).startOf('day').utcOffset(0, true).format() :
        (fieldName === this.expiryDateColumn) ? moment(formData[key]).endOf('day').utcOffset(0, true).format() : formData[key];
      processedData.set(idVal, rowData);
    }
    return [...processedData.values()];
  }

  setInitialMinMaxDates(): void {
    if (this.dataExist) {
      this.data.forEach(ele => {
        this.maxMinDates.set(this.getFormControlName(ele, this.startDateColumn),
          { max: moment(ele.expiryDate).subtract(1, 'days').toDate() });
        this.maxMinDates.set(this.getFormControlName(ele, this.expiryDateColumn),
          { min: moment(ele.startDate).add(1, 'days').toDate() });
      });
    }
    if (this.subsidyFormType === SubsidyFormType.Schedule) {
      const currentDate = moment();

      this.ratesData.forEach(ele => {
        const idVal = (this.dataExist) ?
          this.data.find(s => s.subsidySupplementId === ele.subsidySupplementId)?.id || ele.subsidySupplementId
          : ele.subsidySupplementId;
        const startDateCtrlName = this.getFormControlNameById(idVal, this.startDateColumn);
        let existingData = this.maxMinDates.get(startDateCtrlName) || {};
        
        const currentExpiry = moment(ele.expiryDate);
        let minStartDate = currentDate > currentExpiry ? currentDate.clone().add(1, 'days') : currentExpiry;
        minStartDate = minStartDate.startOf('day');
        existingData['min'] = minStartDate.clone().toDate();
        this.maxMinDates.set(startDateCtrlName, existingData);

        if (!this.dataExist) {
          this.maxMinDates.set(this.getFormControlNameById(idVal, this.expiryDateColumn),
            { min: minStartDate.clone().add(1, 'days').toDate() });
        }
      });
    }
  }

  showNoRecordsAvailableMsg(): boolean {
    return !this.dataExist && this.subsidyFormType === SubsidyFormType.History;
  }

  onStartDateChange(event, rowItem): void {
    const minDate = (!event)? undefined : moment(event).add(1, 'days').toDate();
    this.updateMinMaxDate(minDate, rowItem, this.expiryDateColumn, 'min');
  }

  onExpiryDateChange(event, rowItem): void {
    const maxDate = (!event)? undefined : moment(event).subtract(1, 'days').toDate()
    this.updateMinMaxDate(maxDate, rowItem, this.startDateColumn, 'max');
  }

  updateMinMaxDate(dateVal: Date, rowItem: any, columnName: string, dateBoundryType: string): void {
    const formControlName = this.getFormControlName(rowItem, columnName);
    const currentData = this.maxMinDates.get(formControlName);
    currentData[dateBoundryType] = dateVal;
    this.maxMinDates.set(formControlName, currentData);
  }

  getSelectedDate(rowItem: any, columnName: string): Date | null {
    const formControlName = this.getFormControlName(rowItem, columnName);
    const formControl = this.subsidyForm.get(formControlName);
    return formControl?.value || null;
  }
}
