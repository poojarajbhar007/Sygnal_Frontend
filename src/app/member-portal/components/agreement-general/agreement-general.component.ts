import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { convertDateTimeToTimeString, convertTimeToDateObj } from 'src/shared/utilities/helpers/date-helper';
import { AgreementHeaderGeneralDetails } from '../../agreement/agreement-manage/models/agreement-header-general-details.model';
import { AgreementGeneralDialogComponent } from './agreement-general-dialog/agreement-general-dialog.component';

@Component({
  selector: 'app-agreement-general',
  templateUrl: './agreement-general.component.html',
  styleUrls: ['./agreement-general.component.scss']
})
export class AgreementGeneralComponent implements OnInit {

  @Input('formGroup') manageAgreementForm: UntypedFormGroup;

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  public generalGridData: GridDataResult;
  generalGridModel: any[];

  agreementId: number;
  isEditView: boolean = false;
  public anticipatedStartDate: Date;
  public daysOfWeek: Array<string> = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  public daysOfWeekValues: Array<string> = [];

  constructor(public _paginationService: PaginationConfigService, public dialog: MatDialog) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
  }

  ngOnInit(): void {

    this.setInitialValues();
    this.bindEvents();
  }

  setInitialValues() {
    this.generalGridModel = this.manageAgreementForm.get('generalGridModel').value;
    this.agreementId = this.manageAgreementForm.get('agreementId').value;
    this.isEditView = this.manageAgreementForm.get('isEditView').value;
    this.generalGridModel = this.manageAgreementForm.get('generalGridModel').value;
    this.generalGridData = process(this.generalGridModel, this.state);
  }

  bindEvents() {
    this.manageAgreementForm.get('isEditView').valueChanges.subscribe(
      val => { this.isEditView = val });
    this.manageAgreementForm.get('generalGridModel').valueChanges.subscribe(
      val => { this.generalGridData = process(val, this.state); });
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.generalGridData = process(this.generalGridModel, this.state);
  }

  public addGeneralDetailHandler({ sender }) {
    //sender.addRow(this.createGeneralDetailFormGroup(new AgreementHeaderGeneralDetails()));
    this.openGeneralDetailDialog(true, new AgreementHeaderGeneralDetails(), undefined);
  }

  openGeneralDetailDialog(isNew: boolean, dataItem: AgreementHeaderGeneralDetails, rowIndex) {

    if (!isNew) {
      let daysOfWeekArr = dataItem.daysOfWeek.split(',');
      dataItem.daysOfWeek = daysOfWeekArr;
      dataItem.anticipatedStartTime = convertTimeToDateObj(dataItem.anticipatedStartTime);
    }
    const dialogRef = this.dialog.open(AgreementGeneralDialogComponent);
    dialogRef.componentInstance.isNew = isNew;
    dialogRef.componentInstance.currentDataItem = dataItem;

    dialogRef.afterClosed().subscribe(result => {

      if (result !== true) {
        let item: AgreementHeaderGeneralDetails = result;
        item.daysOfWeek = result.daysOfWeek.toString();
        item.anticipatedStartTime = convertDateTimeToTimeString(item.anticipatedStartTime);
        item.agreementHeaderId = typeof this.agreementId == "number" ? this.agreementId : parseInt(this.agreementId);

        if (isNew) {
          this.generalGridModel.unshift(item);
          this.generalGridData = process(this.generalGridModel, this.state);
        }
        else {
          Object.assign(dataItem, item);
          this.generalGridModel.splice(rowIndex, 1, dataItem);
          this.generalGridData = process(this.generalGridModel, this.state);
        }

      }
      else {
        if (dataItem && dataItem.daysOfWeek) {
          dataItem.daysOfWeek = dataItem.daysOfWeek.toString();
        }
        dataItem.anticipatedStartTime = convertDateTimeToTimeString(dataItem.anticipatedStartTime);
      }
    });
  }

  public editGeneralDetailHandler({ sender, rowIndex, dataItem }) {
    this.openGeneralDetailDialog(false, dataItem, rowIndex);
  }

  public cancelHandler({ sender, rowIndex }) {
    sender.closeRow(rowIndex);
  }

  public removeGeneralDetailHandler({ sender, dataItem, rowIndex }) {
    this.generalGridModel.splice(rowIndex, 1);
    this.generalGridData = process(this.generalGridModel, this.state);
    sender.cancelCell();
  }
}
