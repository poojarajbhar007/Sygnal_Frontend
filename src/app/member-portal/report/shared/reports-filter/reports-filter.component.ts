import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { DataStateChangeEvent } from '@progress/kendo-angular-grid';
import moment from 'moment';
import { Constants } from 'src/shared/constants/constant';
import { FilterField } from 'src/shared/models/filter-model';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-reports-filter',
  templateUrl: './reports-filter.component.html',
  styleUrls: ['./reports-filter.component.scss']
})
export class ReportsFilterComponent implements OnInit {

  public downloadId: number;

  filterForm: UntypedFormGroup;
  public search = '';
  public filteringMap: Map<string, FilterField> = new Map();
  public filterFieldInfo: FilterField[] = [];
  private filterFields: string[] = [];

  @Input() viewName;
  @Output() loadData: EventEmitter<any> = new EventEmitter();
  @Output() filterSubmit: EventEmitter<any> = new EventEmitter();
  @Output() onReportCreate: EventEmitter<any> = new EventEmitter();

  formHeaderId: any;
  formHeaderAnswersId: any;
  isOpened: boolean;

  constructor(private router: Router, private configService: Configuration) {
    setTimeout(() => {
      const filterFields = this.configService.filterFieldObject.default
        .filter(f => f.viewName === this.viewName)[0]?.filterFields || [];
      this.filteringMap = new Map(filterFields.map(f => [f.name, f]));
      this.filterFields = [...this.filteringMap.keys()];
      this.filterFieldInfo = [...this.filteringMap.values()];
      this.initFilterFormFields();
    }, 10);
  }

  ngOnInit(): void {
  }

  identify(index: number, item: FilterField) {
    return item.name;
  }

  addEditFormSubmit(): void {
    this.onReportCreate.emit();
  }

  private initFilterFormFields(): void {
    const formFields = {};
    this.filterFields.forEach(ele => {
      formFields[ele] = new UntypedFormControl('');
    });
    this.filterForm = new UntypedFormGroup(formFields);
  }

  filterFormSubmit(): void {
    this.isOpened = false;
    this.search = '';
    const rawValue = this.filterForm.getRawValue();
    const state = this.getDefaultFilter('and');

    this.filterFields.forEach((ele) => {
      if (!!rawValue[ele]) {
        state['filter']['filters'].push({
          field: ele,
          operator: 'contains',
          value: rawValue[ele],
        });
      }
    });
    this.filterSubmit.emit(state);
  }

  filterFormReset() {
    this.filterForm.reset();
    this.isOpened = false;
    const state = this.getDefaultFilter('or');
    this.filterSubmit.emit(state);
  }

  searchTextChanged() {
    this.filterForm.reset();
    const state = this.getDefaultFilter('or');
    if (this.search.length >= 2) {
      this.filterFields.forEach((ele) => {
        state['filter']['filters'].push({
          field: ele,
          operator: 'contains',
          value: this.formatData(this.search, this.filteringMap.get(ele).dataType.toString()),
        });
      });
    }
    this.filterSubmit.emit(state);
  }

  private formatData(value: any, dataType: string): any {
    switch (dataType) {
      case 'date':
        return moment(value, Constants.DATE_FMT).toDate();
      case 'dateTime':
        return moment(value, Constants.DATE_TIME_FMT).toDate();
      default:
        return value;
    }
  }

  private getDefaultFilter(logic): DataStateChangeEvent {
    const state: DataStateChangeEvent = {
      skip: 0,
      take: 10,//this.state.take,
    };
    state['filter'] = {
      logic: logic,
      filters: []
    };

    return state;
  }

  toggleFilterModal() {
    setTimeout(() => {
      this.isOpened = !this.isOpened;
    }, 500);
  }

  closeModal() {
    this.isOpened = false;
  }

  clearFilters() {
    this.router.navigate(['./dashboard/roster/roster-download-history', {}]);
    this.loadData.emit();
  }
}
