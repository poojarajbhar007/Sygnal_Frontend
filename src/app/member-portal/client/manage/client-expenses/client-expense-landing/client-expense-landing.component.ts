import { Component, Input, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router, ActivatedRoute } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableMode, SelectableSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import moment from 'moment';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ClientExpenseManageDialogComponent } from '../models/client-expense-manage-dialog/client-expense-manage-dialog.component';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { Subject, Subscription } from "rxjs";
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
  selector: 'app-client-expense-landing',
  templateUrl: './client-expense-landing.component.html',
  styleUrls: ['./client-expense-landing.component.scss']
})
export class ClientExpenseLandingComponent implements OnInit, OnDestroy {

  private supplierList = [];

  @Input() clientId: number = 0;
  @Input() clientData: any;
  public gridData: GridDataResult;
  model: any = {};

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;

  private languageFileObject: any;

  public selectableSettings: SelectableSettings;
  public mode: SelectableMode = "single";
  public isOpened: boolean = false;
  public filterFormGroup: UntypedFormGroup;
  public date = new Date(2023, 1, 1, 0, 0, 0);
  public dueDate = new Date(2023, 1, 1, 0, 0, 0);
  public statusArray = [{name: 'Pending'}, {name: 'Deleted'}, {name: 'Approved'}, {name: 'Paid'}];
  public expenseTypesArray = [];
  public defaultExpenseType = {name: 'Select Expense Type'};
  public defaultStatus = {name: 'Select Status'};
  public isFilterApplied: boolean = false;
  @ViewChild('searchField') searchField: ElementRef;
  public readonly searchSubject = new Subject<string | undefined>();
  public globalSearchPlaceholder = '';
  private searchSubscription: Subscription;

  constructor(private router: Router,
    private _dataService: DataService,
    private route: ActivatedRoute,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService,
    private dialogComponent: MatDialog) {
    this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;
    this.setSelectableSettings();
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientExpense.join(', ');
  }

  ngOnInit(): void {
    this.loadData();
    this.initializeFormData();
    this.getReferenceData();
    this.getExpenseTypes();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
    ));
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }

  public initializeFormData() {
    this.filterFormGroup = new UntypedFormGroup({
      uniqueExpenseId: new UntypedFormControl(null),
      invoiceNo: new UntypedFormControl(null),
      dateOfExpenseWithoutTime: new UntypedFormControl(null),
      expenseType: new UntypedFormControl(null),
      createdBy: new UntypedFormControl(null),
      status: new UntypedFormControl(null),
      statusUpdatedDateWithoutTime: new UntypedFormControl(null)
    });
  }

  async getReferenceData() {
    const referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (referenceData && referenceData !== null) {      
      this.supplierList = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUPPLIERS }) as IReferenceData[], 'name');
    }
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.getGridData();
  }

  loadData() {
    this.getGridData();
  }

  searchFilter(event) {
    this.searchSubject.next(event);
  }

  invokeGlobalSearch(event) {
    this.isFilterApplied = false;
    this.filterFormGroup.reset();
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.state.filter.filters = [];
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
          field: "payeeName",
          value: event,
          operator: "contains"
        },
        {
          field: "createdBy",
          value: event,
          operator: "contains"
        }
      ];
    }
    this.getGridData();
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  resetFilter() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterFormGroup.reset();
    this.state.filter.filters = [];
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.isOpened = false;
    this.getGridData();
  }

  applyFilter() {
    let filters = [];
    this.isOpened = false;
    this.searchField.nativeElement.value = '';
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    if (this.filterFormGroup.controls.uniqueExpenseId.value) {
      filters.push({ field: 'uniqueExpenseId', value: this.filterFormGroup.controls.uniqueExpenseId.value, operator: "contains" })
    }
    if (this.filterFormGroup.controls.invoiceNo.value) {
      filters.push({ field: 'invoiceNo', value: this.filterFormGroup.controls.invoiceNo.value, operator: "contains" })
    }
    if (this.filterFormGroup.controls.dateOfExpenseWithoutTime.value) {
      filters.push({ field: 'dateOfExpense', value: moment(this.filterFormGroup.controls.dateOfExpenseWithoutTime.value).format("YYYY-MM-DD"), operator: "eq" })
    }
    if (this.filterFormGroup.controls.expenseType.value && this.filterFormGroup.controls.expenseType.value != "Select Expense Type") {
      filters.push({ field: 'expenseType', value: this.filterFormGroup.controls.expenseType.value, operator: "contains" })
    }
    if (this.filterFormGroup.controls.createdBy.value) {
      filters.push({ field: 'createdBy', value: this.filterFormGroup.controls.createdBy.value, operator: "contains" })
    }
    if (this.filterFormGroup.controls.status.value && this.filterFormGroup.controls.status.value != "Select Status") {
      filters.push({ field: 'status', value: this.filterFormGroup.controls.status.value, operator: "eq" })
    }
    if (this.filterFormGroup.controls.statusUpdatedDateWithoutTime.value) {
      filters.push({ field: 'expenseDueDate', value: moment(this.filterFormGroup.controls.statusUpdatedDateWithoutTime.value).format("YYYY-MM-DD"), operator: "eq" })
    }
    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    if(this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
      this.isFilterApplied = true;
    } else {
      this.isFilterApplied = false;
    }
    this.getGridData();
  }

  getGridData() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.clientExpensesController + this.configService.getClientExpenseSummary;
    const params: any = {
      "clientId": this.clientId,
      ...this.state
    };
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
              if (d.expenseDueDate) {
                d.expenseDueDate = moment.utc(d.expenseDueDate);
                d.expenseDueDateWithoutTime = new Date(d.expenseDueDate);
                d.expenseDueDateWithoutTime.setHours(0, 0, 0, 0)
              }
            });
            this.gridData = { data: data.returnObject.data, total: data.returnObject.total }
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

  onExpenseDelete(clientExpenseId: number) {

    const modelObject = {
      message: this.languageFileObject.default.App.Dashboard.ClientManage.ExpensePane.DeleteConfirmation,
      buttonOne: this.languageFileObject.default.Shared.CommonFormFields.Yes,
      buttonTwo: this.languageFileObject.default.Shared.CommonFormFields.No
    }
    const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
    dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.deleteExpense(clientExpenseId); } });

  }

  deleteExpense(clientExpenseId) {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.clientExpensesController + this.configService.updateClientExpenseStatus;
    const params: any = {
      "clientExpenseIdList": [clientExpenseId],
      "statusToBeUpdated": 38, //Deleted
      "userLocalDateTime": moment().utcOffset(0, true).format()
    };
    this._dataService.delete<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.notificationService.sucess({customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.DeletedMessage, title: ""});
            this.getGridData();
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

  createExpense(clientExpenseId = 0, isView?: boolean) {
    const dialogRef = this.dialogComponent.open(ClientExpenseManageDialogComponent, {
      data: {
        supplierList: this.supplierList,
        isView: isView,
        clientTypeId: this.clientData.clientTypeId
      },
      width: '48%',
      height: '100%',
      panelClass: ['side-popup','responsive-dialog'],
      position: { right: '0', top: '0' }
    });
    dialogRef.componentInstance.clientId = this.clientId;
    dialogRef.componentInstance.clientExpenseId = clientExpenseId;

    dialogRef.afterClosed().subscribe(result => {
      this.getGridData();
    });

  }

  public setSelectableSettings(): void {

    this.selectableSettings = {
      checkboxOnly: false,
      mode: this.mode,
      drag: false,
    };
  }

  navigateToLink(id?: any, status?: string) {
    if (id && status == 'Approved' || status == 'Paid')
      this.router.navigate(['./dashboard/approvals/expenses-approval-detail', { id: id }]);
    else if (id)
      this.createExpense(id);
    else
      this.router.navigate(['./dashboard/client/client-expense-landing']);
  }

  public getExpenseTypes(){
    const actionUrl = this.configService.clientExpensesController + 'GetExpenseType';
    this._dataService.getAllByGet<any>(actionUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.expenseTypesArray = data.returnObject;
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
