import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { aggregateBy } from '@progress/kendo-data-query';
import * as _ from 'underscore';

@Component({
  selector: 'app-agreement-summary-table',
  templateUrl: './agreement-summary-table.component.html',
  styleUrls: ['./agreement-summary-table.component.scss']
})
export class AgreementSummaryTableComponent implements OnInit {

  @Input('formGroup') summaryTableFormGroup: UntypedFormGroup;

  summaryTableModel: any[];
  supportCategoryModel: any[];
  supportCategoryOneOffModel: any[];
  public editFormGroup: UntypedFormGroup;
  private editedRowIndex: number;
  isEditView: boolean = false;
  aggregates: any[] = [{ field: 'total', aggregate: 'sum' }];
  total: any = {};

  constructor() { }

  ngOnInit(): void {

    this.calculateTotals();

    this.summaryTableFormGroup.get('isEditView').valueChanges.subscribe(
      val => { this.isEditView = val });

    this.summaryTableFormGroup.controls["supportCategoryModel"].valueChanges
      .subscribe(item => {
        this.calculateTotals();
      });

    this.summaryTableFormGroup.controls["supportCategoryOneOffModel"].valueChanges
      .subscribe(item => {
        this.calculateTotals();
      });

    this.summaryTableFormGroup.controls["summaryTableGridModel"].valueChanges
      .subscribe(item => {
        this.calculateTotals();
      });
  }

  ngOnChanges(changes: SimpleChanges) {
    // trigger when changed

  }

  calculateTotals() {

    this.summaryTableModel = this.summaryTableFormGroup.get('summaryTableGridModel').value;
    this.supportCategoryModel = this.summaryTableFormGroup.get('supportCategoryModel').value;
    this.supportCategoryOneOffModel = this.summaryTableFormGroup.get('supportCategoryOneOffModel').value;

    this.summaryTableModel.forEach(element => {
      element.total = 0.00;
      let priceListTotal: number = !this.supportCategoryModel ? 0.00 : this.supportCategoryModel.find(x => x.id == element.supportCategoryId) ? this.supportCategoryModel.find(x => x.id == element.supportCategoryId).total : 0.00;
      let oneOffPriceListTotal: number = !this.supportCategoryOneOffModel ? 0.00 : this.supportCategoryOneOffModel.find(x => x.id == element.supportCategoryId) ? this.supportCategoryOneOffModel.find(x => x.id == element.supportCategoryId).oneOffTotal : 0.00;

      element.total = priceListTotal + oneOffPriceListTotal;

    });

    this.total = aggregateBy(this.summaryTableModel, this.aggregates);
  }

  public editHandler({ sender, rowIndex, dataItem }) {
    this.closeEditor(sender);
    this.editFormGroup = new UntypedFormGroup({
      'id': new UntypedFormControl(dataItem.id),
      'isActive': new UntypedFormControl(dataItem.isActive),
      'goal': new UntypedFormControl(dataItem.goal),
      'supportCategoryId': new UntypedFormControl(dataItem.supportCategoryId),
      'supportCategory': new UntypedFormControl(dataItem.supportCategory),
      'supportDescription': new UntypedFormControl(dataItem.supportDescription),
      'selfm': new UntypedFormControl(dataItem.selfm),
      'total': new UntypedFormControl({ value: dataItem.total, disabled: true }),

    });

    this.editedRowIndex = rowIndex;

    sender.editRow(rowIndex, this.editFormGroup);
  }

  public cancelHandler({ sender, rowIndex }) {
    this.closeEditor(sender, rowIndex);
  }

  public saveHandler({ sender, rowIndex, formGroup, isNew }) {
    const item = formGroup.getRawValue();
    if (isNew) { this.summaryTableModel.push(item); }
    else { this.summaryTableModel[rowIndex] = item; }
    sender.closeRow(rowIndex);

  }

  private closeEditor(grid, rowIndex = this.editedRowIndex) {
    grid.closeRow(rowIndex);
    this.editedRowIndex = undefined;
    this.editFormGroup = undefined;
  }

}
