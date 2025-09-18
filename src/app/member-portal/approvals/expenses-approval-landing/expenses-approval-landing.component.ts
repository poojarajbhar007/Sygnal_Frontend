import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableMode, SelectableSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import moment from 'moment';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { IReferenceData } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { FiltrationCategory } from '../../roster/roster-view/base-components/scheduler/constants';
import * as _ from "underscore";
import { GlobalFilters, StatusCategory } from 'src/shared/constants/constant';
import { Subject, Subscription } from "rxjs";

@Component({
  selector: 'app-expenses-approval-landing',
  templateUrl: './expenses-approval-landing.component.html',
  styleUrls: ['./expenses-approval-landing.component.scss']
})
export class ExpensesApprovalLandingComponent implements OnInit, OnDestroy {

  public gridData: GridDataResult;
  model: any = {};

  public showFilterSection = false;
  public formGrp: UntypedFormGroup;
  public maxDate: any;
  public minDate: any;

  public subsidiaryList = [];
  public filteredClientList = [];
  public clientList = [];
  public statusList = [];
  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  public selectableSettings: SelectableSettings;
  public mode: SelectableMode = "single";

  private readonly deletedExpenseId = 38;
  private readonly defaultAllIdVal = '-1';
  private languageFileObject: any;
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public isFilterApplied: boolean = false;
  public globalSearchPlaceholder = '';
  
  @ViewChild('searchField') searchField: ElementRef;

  constructor(private router: Router,
    private _dataService: DataService,
    private configService: Configuration,
    private formBuilder: UntypedFormBuilder,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService,
    private route: ActivatedRoute,
    private dialogComponent: MatDialog) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;
    this.setSelectableSettings();
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ExpenseApprovalLanding.join(', ');
  }

  ngOnInit(): void {
    this.formGrp = this.formBuilder.group({
      subsidiaryIds: new UntypedFormControl(null),
      startDate: new UntypedFormControl('', Validators.required),
      endDate: new UntypedFormControl('', Validators.required),
      clientDetails: new UntypedFormControl(null),
      statusDetails: new UntypedFormControl(null),
    });
    this.fetchData();
    this.loadData();
    this.formGrp.get('startDate').valueChanges.subscribe((value) => {
      this.minDate = value;
    });

    this.formGrp.get('endDate').valueChanges.subscribe((value) => {
      this.maxDate = value;
    });

    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    this.getReferenceData();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.state.filter.filters.map(f => (f['field'] === "dateOfExpenseWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator']));
    this.state.filter.filters.map(f => (f['field'] === "createdDateWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator']));
    this.state.filter.filters.map(f => (f['field'] === "statusUpdatedDateWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator']));
    this.state.filter.filters.map(f => (f['field'] === "approvedDateWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator']));
    this.loadData();
  }

  loadData() {
    this.setDefaultFilerValues();
    this.getGridData();
  }

  getGridData() {
    if (this.formGrp.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.clientExpensesController + this.configService.getClientExpenseSummary;
      const params: any = {
        ...this.state
      }
      this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.model = data.returnObject.data;
              this.model.forEach((d) => {
                if (d.dateOfExpense) {
                  d.dateOfExpenseWithoutTime = new Date(d.dateOfExpense);
                  d.dateOfExpenseWithoutTime.setHours(0, 0, 0, 0)
                }
                if (d.createdDate) {
                  d.createdDateWithoutTime = new Date(d.createdDate);
                  d.createdDateWithoutTime.setHours(0, 0, 0, 0)
                }
                if (d.statusUpdatedDate) {
                  d.statusUpdatedDate = moment.utc(d.statusUpdatedDate);
                  d.statusUpdatedDateWithoutTime = new Date(d.statusUpdatedDate);
                  d.statusUpdatedDateWithoutTime.setHours(0, 0, 0, 0)
                }
                if (d.approvedDate) {
                  d.approvedDate = moment.utc(d.approvedDate);
                  d.approvedDateWithoutTime = new Date(d.approvedDate);
                  d.approvedDateWithoutTime.setHours(0, 0, 0, 0)
                }
                if (d.expenseDueDate) {
                  d.expenseDueDate = moment.utc(d.expenseDueDate);
                  d.expenseDueDateWithoutTime = new Date(d.expenseDueDate);
                  d.expenseDueDateWithoutTime.setHours(0, 0, 0, 0)
                }
              });
              // this.gridData = process(this.model, this.state);
              this.gridData = { data: data.returnObject.data ? this.model : [], total: data.returnObject.total };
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

  fetchData() {
    this.getReferenceData();
    this.getClientInfo();
    this.getStatuses();
  }

  getReferenceData() {
    var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (referenceData && referenceData !== null) {
      this.subsidiaryList = referenceData as IReferenceData[];
      if (this.subsidiaryList.length > 0) {
        this.subsidiaryList.sort((a, b) => {
          return a.name.toLowerCase() >= b.name.toLowerCase() ? 1 : -1
        });
      }
    }
  }

  getClientInfo() {
    const actionUrl = this.configService.clientController + this.configService.getClientSubsidiaryDetails;
    const params: any = {};
    this._dataService.getAllByGet<any>(actionUrl, params)
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.clientList = data.returnObject;
            this.clientList.sort((a, b) => {
              return a.clientName.toLowerCase() >= b.clientName.toLowerCase() ? 1 : -1
            });
            this.filteredClientList = [...this.clientList];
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

  getStatuses() {
    const actionUrl = this.configService.masterDataController + this.configService.getStatuses;
    const params: any = {
      id: StatusCategory.ClientExpenseStatus
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.statusList = data.returnObject.filter(o => o.id != this.deletedExpenseId);
            this.statusList.sort((a, b) => {
              return a.name.toLowerCase() >= b.name.toLowerCase() ? 1 : -1
            });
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

  public searchFilter(event){
    this.searchSubject.next(event);
  }

  public invokeGlobalSearch(event){
    this.isFilterApplied = false;
    this.showFilterSection = false;
    this.formGrp.get('subsidiaryIds').patchValue(null);
    this.formGrp.get('clientDetails').patchValue(null);
    this.formGrp.get('statusDetails').patchValue(null);
    this.state.filter.filters = [];
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.state.filter.logic = 'and';
    if(event.length > 0) {
        this.state.filter.logic = 'or';
        this.state.filter.filters = [
            {
                field: "uniqueExpenseId",
                value: event,
                operator: "contains"
            },
            {
                field: "clientName",
                value: event,
                operator: "contains"
            },
            {
                field: "subsidiaries",
                value: event,
                operator: "contains"
            },
            {
                field: "invoiceNo",
                value: event,
                operator: "contains"
            },
            {
                field: "expenseType",
                value: event,
                operator: "contains"
            },
            {
                field: "createdBy",
                value: event,
                operator: "contains"
            },
            {
                field: "status",
                value: event,
                operator: "eq"
            }
        ];
    }
    this.getGridData();
  }

  getFilterData() {
    this.showFilterSection = false;
    this.searchField.nativeElement.value = '';
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    let filters = [];
    let nestedFiltersStatus = [];
    let nestedFiltersClients = [];
    let nestedFiltersSubsidiaries = [];

    if (this.formGrp.controls.subsidiaryIds.value) {
      if (this.formGrp.controls.subsidiaryIds.value.length > 1) {
        this.formGrp.controls.subsidiaryIds.value.forEach((item) => {
          nestedFiltersSubsidiaries.push({ field: 'subsidiaryIds', value: item, operator: 'eq' })
        })
      }
      else if (this.formGrp.controls.subsidiaryIds.value.length == 1) {
        nestedFiltersSubsidiaries.push({ field: 'subsidiaryIds', value: this.formGrp.controls.subsidiaryIds.value[0], operator: 'eq' })
      }
    }

    if (this.formGrp.controls.startDate.value) {
      filters.push({
        field: 'CreatedDate',
        value: this.formGrp.value.startDate,
        operator: "gte"
      });
    }

    if (this.formGrp.value.endDate) {
      filters.push({
        field: 'CreatedDate',
        value: this.formGrp.value.endDate,
        operator: "lte"
      });
    }

    if (this.formGrp.controls.clientDetails.value) {
      if (this.formGrp.controls.clientDetails.value.length > 1) {
        this.formGrp.controls.clientDetails.value.forEach((item) => {
          nestedFiltersClients.push({ field: 'ClientId', value: item, operator: 'eq' })
        })
      }
      else if (this.formGrp.controls.clientDetails.value.length == 1) {
        nestedFiltersClients.push({ field: 'ClientId', value: this.formGrp.controls.clientDetails.value[0], operator: 'eq' })
      }
    }

    if (this.formGrp.value.statusDetails) {
      if (this.formGrp.controls.statusDetails.value.length > 1) {
        this.formGrp.controls.statusDetails.value.forEach((item) => {
          nestedFiltersStatus.push({ field: 'StatusId', value: item, operator: 'eq' })
        })
      }
      else if (this.formGrp.controls.statusDetails.value.length == 1) {
        nestedFiltersStatus.push({ field: 'StatusId', value: this.formGrp.controls.statusDetails.value[0], operator: 'eq' })
      }
    }

    if (nestedFiltersClients[0]) {
      filters.push({ logic: 'or', filters: nestedFiltersClients })
    }

    if (nestedFiltersSubsidiaries[0]) {
      filters.push({ logic: 'or', filters: nestedFiltersSubsidiaries })
    }

    if (nestedFiltersStatus[0]) {
      filters.push({ logic: 'or', filters: nestedFiltersStatus })
    }

    // if (nestedFilters[0]) {
    //   filters.push({ logic: 'or', filters: nestedFilters })
    // }

    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    this.getGridData();
    if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
        this.isFilterApplied = true;
    } else {
        this.isFilterApplied = false;
    }
  }

  selectAllFields(data: any) {
    this.model.map(a => { a.isSelected = data.target.checked == true ? (a.status == 'Approved' ? true : false) : false; });
  }

  bulkPayClick() {
    if (this.model.filter(x => x.isSelected == true).map(s => s.id).length > 0) {
      //37 - Paid  
      let confirmationMessage: string;
      confirmationMessage = this.languageFileObject.default.App.Dashboard.ClientManage.ExpensePane.PayConfirmation;

      const modelObject = {
        message: confirmationMessage,
        buttonOne: this.languageFileObject.default.Shared.CommonFormFields.Yes,
        buttonTwo: this.languageFileObject.default.Shared.CommonFormFields.No
      }
      const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
      dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.updateClientExpenseStatus(37); } });
    }
  }

  setDefaultFilerValues() {
    const today = moment();
    const startDate = today.clone().subtract(14, "days").toDate();
    const endDate = today.clone().toDate();

    this.formGrp.get('startDate').patchValue(startDate);
    this.formGrp.get('endDate').patchValue(endDate);
    this.maxDate = endDate;
    this.minDate = startDate;
    this.formGrp.get('subsidiaryIds').patchValue(null);
    this.formGrp.get('clientDetails').patchValue(null);
    this.formGrp.get('statusDetails').patchValue(null);
  }

  updateClientExpenseStatus(statusId) {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.clientExpensesController + this.configService.updateClientExpenseStatus;
    const params: any = {
      "clientExpenseIdList": this.model.filter(x => x.isSelected == true).map(s => s.id),
      "statusToBeUpdated": statusId, //37 - Paid
      "userLocalDateTime": moment().utcOffset(0, true).format()
    };
    this._dataService.delete<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.getGridData();
            this.notificationService.sucess();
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

  navigateToLink(id?: any) {
    if (id)
      this.router.navigate(['./dashboard/approvals/expenses-approval-detail', { id: id }]);
    else
      this.router.navigate(['./dashboard/approvals/expenses-approval-landing']);
  }

  onFilterClicked() {
    this.showFilterSection = !this.showFilterSection;
  }

  resetFiltrationParams() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.setDefaultFilerValues();
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.state.filter.filters = [];
    this.getGridData();
    this.showFilterSection = false;
  }

  getFilteredShifts() {
    this.formGrp.markAllAsTouched();
    this.getGridData();
  }

  subsidiaryChange(value: any): void {
    const control = this.formGrp.get('clientDetails');
    control.patchValue([]);
    this.filteredClientList = value.indexOf(this.defaultAllIdVal) >= 0 ? [...this.clientList] :
      this.clientList.filter(c => value.indexOf(String(c.subsidiaryId)) >= 0);
    this.filteredClientList.unshift({ clientName: FiltrationCategory.all, clientId: this.defaultAllIdVal });
    if (!value || value.length == 0) {
      control.disable();
    }
    else {
      control.enable();
    }
  }

  public setSelectableSettings(): void {
    this.selectableSettings = {
      checkboxOnly: false,
      mode: this.mode,
      drag: false,
    };
  }

  public onCellClick(e) {
    if (e.columnIndex != 0) {//If not button column
      this.navigateToLink(e.dataItem.id);
    }
  }

  private getDefaultFilter(logic): DataStateChangeEvent {
    const state: DataStateChangeEvent = {
      skip: 0,
      take: this.state.take,
    };
    state['filter'] = {
      logic: logic,
      filters: []
    };
    return state;
  }

  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }
}
