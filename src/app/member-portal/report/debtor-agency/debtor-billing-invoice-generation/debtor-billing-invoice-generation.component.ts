import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { GroupDescriptor, State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { getDate, addYears } from '@progress/kendo-date-math';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { AgreementPaymentMethod, ClientTypes } from 'src/shared/constants/constant';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { Constants } from 'src/shared/constants/constant';
import moment from 'moment';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { DebtorBillingType } from '../create-debtor-billing/models/debtor-billing-type';
import * as _lodash from 'lodash';

@Component({
  selector: 'app-debtor-billing-invoice-generation',
  templateUrl: './debtor-billing-invoice-generation.component.html',
  styleUrls: ['./debtor-billing-invoice-generation.component.scss']
})
export class DebtorBillingInvoiceGenerationComponent implements OnInit {

  public gridData: GridDataResult;
  public model: any = {};

  public clientDebtorList: any = [];
  public filteredClientList: any = [];
  public allClientDebtorList: any = [];

  public minToDate = moment().subtract(3, 'months').startOf('day').toDate();
  public maxToDate = moment().endOf('day').toDate();
  public maxFromDate = new Date();

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];
  public groups: GroupDescriptor[] = [];
  public isAdvancedSearchEnabled: boolean = false;
  public advancedSearchCriteria: any;
  public isPrivate: boolean = false;
  public allClientCategories;
  public allClientTypes = [];

  @Input() debtorType: DebtorBillingType;
  @Input() clientList: any = [];
  @Input() customFlagsList: any[] = [];
  @Input() clientTypes: LookupDetails[];
  @Input() subsidiryList: any[] = [];
  @Input() clientCategories: any[] = [];

  @Output() formSubmitted: EventEmitter<any> = new EventEmitter();
  
  public searchForm: UntypedFormGroup;
  private formControlNames = ['clientTypeId', 'fromDate', 'toDate', 'subsidiaries', 'clientId', 'debtorId', 'includeAgencyBilling', 'includeQtyWiseBilling', 'customFlags', 'clientCategories'];

  public readonly submitButtonLabel = "Submit";
  public readonly agencyLabel = "Agency";
  public readonly qtyWiseBillingLabel = "QtyWiseBilling";

  public defaultClientItem: { client: string; id: number } = {
    client: "Select Clients...",
    id: null,
  };

  public defaultDebtorItem: { name: string; id: number } = {
    name: "Select Debtors/ Agencies",
    id: null,
  };

  public defaultClientCategory = {
    name: "----- Select Category -----",
    value: null
  };

  public defaultClientType = {
    name: "----- Select Client Type -----",
    value: null
  };

  constructor(private router: Router,
    private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService,
    public datepipe: DatePipe,
    private dialogComponent: MatDialog,
    private formsHandler: FormHandlerService) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
  }

  ngOnInit(): void {
    this.initializeFormControls();
    this.allClientTypes = _lodash.cloneDeep(this.clientTypes);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if(changes && this.searchForm.get('clientTypeId').value) {
      this.filteredClientList = [];
      this.filteredClientList = this.clientList.filter(r => r.clientTypeId == Number(this.searchForm.get('clientTypeId').value));
      this.filteredClientList.unshift({ client: 'All', id: -1 });
    }
  }

  private initializeFormControls() {


    this.searchForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.searchForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.searchForm.get('includeAgencyBilling').clearValidators();
    this.searchForm.get('includeQtyWiseBilling').clearValidators();
    this.searchForm.get('debtorId').clearValidators();
    this.searchForm.get('clientCategories').clearValidators();
    this.searchForm.get('debtorId').patchValue(null);
    this.searchForm.get('fromDate').patchValue(moment().subtract(3, 'months').startOf('day').toDate());
    this.searchForm.get('toDate').patchValue(moment().startOf('day').toDate());

    this.searchForm.controls['fromDate'].valueChanges.subscribe(value => {
      if(value) {
        this.minToDate = moment(value).startOf('day').toDate();
        if(moment(this.maxToDate).format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT) !== moment().format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT))
          this.maxToDate = moment(value).add(3, 'months').endOf('date').toDate();
      }
    });

    this.searchForm.controls['toDate'].valueChanges.subscribe(value => {
      if(value) {
        this.maxFromDate = new Date(moment(value).format('YYYY-MM-DD'));;
      }
    });

    this.searchForm.get('clientId').disable();

  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.gridData = process(this.model, this.state);
  }

  public navigateToLink(id?: number) {
    this.router.navigate(['./dashboard/employee/manage', { id: id }]);
  }

  navigateToPreviousStage() {
    this.router.navigate(['./dashboard/landing']);
  }

  addDayToMaxDate() {
    return moment(this.maxFromDate).endOf('date').toDate();
  }

  getApprovedList() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.debtorBillingController + "GetEventScheduleClients";
    const params: any = {
      clientTypeId: this.searchForm.get('clientTypeId').value,
      startDate: this.datepipe.transform(this.searchForm.get('fromDate').value, Constants.DATE_FMT_DEBTOR_BILLING_COMPONENT),
      endDate: this.datepipe.transform(this.searchForm.get('toDate').value, Constants.DATE_FMT_DEBTOR_BILLING_COMPONENT),
      subsidiaryId: this.searchForm.get('subsidiaries').value[0].subsidiaryId == -1 ? [] : this.searchForm.get('subsidiaries').value?.map(x => x.subsidiaryId),
      clients: this.searchForm.get('clientId').value[0].id == -1 ? [] : this.searchForm.get('clientId').value?.map(x => x.id),
      debtorId: this.searchForm.get('debtorId').value.id == 0 ? null : this.searchForm.get('debtorId').value.id,
      includeAgencyBilling: this.searchForm.get('includeAgencyBilling').value ? this.searchForm.get('includeAgencyBilling').value : false,
      includeQtyWiseBilling: this.searchForm.get('includeQtyWiseBilling').value ? this.searchForm.get('includeQtyWiseBilling').value : false,
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.model = data.returnObject;
            this.gridData = process(this.model, this.state);
          }
          else {
            this.notificationService.errorMultiple(data.messages);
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

  getClientDebtorList(clientId) {

    this.clientDebtorList = [];

    if (!clientId)
      return;

    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.debtorController + "GetDebtorsByClientId";
    const params: any = {
      clientId: clientId
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            data.returnObject.filter(x => !x.isActive).map(x => x.name = x.name + " (" + x.statusName + ")");
            this.allClientDebtorList = data.returnObject;
            if (this.searchForm.get('includeAgencyBilling').value)
              this.clientDebtorList = this.allClientDebtorList.filter(s => s.debtorTypeId == AgreementPaymentMethod.Agency);
            else
              this.clientDebtorList = this.allClientDebtorList.filter(s => s.debtorTypeId != AgreementPaymentMethod.Agency);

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

  search() {
    if (this.searchForm.valid) {
      this.getApprovedList();
    }
    else {
      this.formsHandler.formValidation(this.searchForm);
    }
  }

  clientValueChange(value: any) {
    if (this.searchForm.get('clientId').value.length > 1 || value == -1) {
      this.clientDebtorList = this.defaultDebtorItem;
      this.searchForm.get('debtorId').setValue(null);
      this.searchForm.get('debtorId').disable();
    }
    else {
      this.searchForm.get('debtorId').enable();
      this.getClientDebtorList(this.searchForm.get('clientId').value[0].id);
    }
  }

  confirmgenerateDebtorBilling() {
    this.searchForm.markAllAsTouched();
    if(this.searchForm.valid) {
      const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, {
        data: {
          message: "Are you sure you want to generate the Invoice for the selected date range?",
          buttonOne: "Confirm",
          buttonTwo: "Cancel"
        },
      });
  
      dialogRef.afterClosed().toPromise().then((result) => {
        if (result !== "") {
          this.generateDebtorBilling();
        }
      });
    }
  }

  generateDebtorBilling() {
    if (this.searchForm.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.backgroundTaskController + 'InitializeDebtorBillingExport';
      const params: any = {
        clientTypeId: Number(this.searchForm.get('clientTypeId').value),
        fromDate: moment(this.searchForm.get('fromDate').value).utcOffset(0, true).format(),//this.datepipe.transform(this.searchForm.get('fromDate').value, 'yyyy-MM-dd'),
        toDate: moment(this.searchForm.get('toDate').value).utcOffset(0, true).format(),//this.datepipe.transform(this.searchForm.get('toDate').value, 'yyyy-MM-dd'),
        subsidiaries: this.searchForm.get('subsidiaries').value[0].subsidiaryId == -1 ? [] : this.searchForm.get('subsidiaries').value?.map(x => x.subsidiaryId),
        clients: this.searchForm.get('clientId').value[0].id == -1 ? [] : this.searchForm.get('clientId').value?.map(x => x.id),
        debtorId: this.searchForm.get('debtorId').value,
        customFlags: this.searchForm.get('customFlags').value[0].id == -1 ? [] : this.searchForm.get('customFlags').value.map(x => x.id),
        includeAgencyBilling: this.searchForm.get('includeAgencyBilling').value ? this.searchForm.get('includeAgencyBilling').value : false,
        includeQtyWiseBilling: this.searchForm.get('includeQtyWiseBilling').value ? this.searchForm.get('includeQtyWiseBilling').value : false,
        isInvoiceGeneration: this.debtorType === DebtorBillingType.Generation,
        clientCategories: this.searchForm.get('clientCategories').value ? this.searchForm.get('clientCategories').value : null
      };
      this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.formSubmitted.emit();
            }
            else {
              this.notificationService.errorMultiple(data.messages);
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
      this.formsHandler.formValidation(this.searchForm);
    }
  }

  clear() {
    this.searchForm.reset();
    this.searchForm.get('fromDate').patchValue(addYears(getDate(new Date()), -1));
    this.searchForm.get('toDate').patchValue(getDate(new Date()));

  }

  handleFilterClient(value) {
    this.filteredClientList = this.clientList.filter((s) => s.client.toLowerCase().indexOf(value.toLowerCase()) !== -1);
  }

  handleFilterDebtor(value) {
    this.clientDebtorList = this.allClientDebtorList.filter((s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1);
  }

  includeAgencyBillingToggle(event: MatCheckboxChange) {

    this.searchForm.get('debtorId').patchValue(null);

    if (event.checked && this.searchForm.get('clientTypeId').value == ClientTypes.ndis)
      this.clientDebtorList = this.allClientDebtorList.filter(s => s.debtorTypeId == AgreementPaymentMethod.Agency);
    else
      this.clientDebtorList = this.allClientDebtorList.filter(s => s.debtorTypeId != AgreementPaymentMethod.Agency);
  }

  includeQtyWiseBillingToggle(event: MatCheckboxChange) {

  }

  onChangeFromDate() {
    this.searchForm.get('toDate').reset();
  }

  conditionalTemplateDisplay(dataItem: any) {
    return dataItem.eventScheduleClientApprovedBillingDetails?.length > 0;
  }

  conditionalSegmentWiseQuantityTemplateDisplay(dataItem: any) {
    return dataItem.eventScheduleSlotWiseQuantityDetails?.length > 0;
  }

  public expandNestedDetails({ dataItem, index }: any): boolean {
    return true;
  }

  clientTypeChange(event) {
    this.searchForm.get('clientId').reset();
    if (event) {
      const actions = {
        [ClientTypes.ndis]: () => {
          this.searchForm.get('includeAgencyBilling').enable();
          this.searchForm.get('includeQtyWiseBilling').patchValue(false);
          this.searchForm.get('includeQtyWiseBilling').disable();
          this.isPrivate = false;
          this.searchForm.get('clientCategories').clearValidators();
          this.searchForm.get('clientCategories').updateValueAndValidity();
          this.searchForm.controls.clientCategories.reset();
        },
        [ClientTypes.cdc]: () => {
          this.searchForm.get('includeAgencyBilling').enable();
          this.searchForm.get('includeQtyWiseBilling').patchValue(false);
          this.searchForm.get('includeQtyWiseBilling').disable();
          this.isPrivate = false;
          this.searchForm.get('clientCategories').clearValidators();
          this.searchForm.get('clientCategories').updateValueAndValidity();
          this.searchForm.controls.clientCategories.reset();
        },
        [ClientTypes.icare]: () => {
          this.searchForm.get('includeQtyWiseBilling').enable();
          this.searchForm.get('includeAgencyBilling').patchValue(false);
          this.searchForm.get('includeAgencyBilling').disable();
          this.isPrivate = false;
          this.searchForm.controls.clientCategories.reset();
          this.searchForm.get('clientCategories').clearValidators();
          this.searchForm.get('clientCategories').updateValueAndValidity();
        },
        [ClientTypes.private]: () => {
          this.isPrivate = true;
          this.clientCategories = this.clientCategories.filter(x => x.filterId == 2 || x.filterId == 0)
          this.allClientCategories = this.clientCategories;
          this.searchForm.get('includeAgencyBilling').enable();
          this.searchForm.get('includeQtyWiseBilling').patchValue(false);
          this.searchForm.get('includeQtyWiseBilling').disable();
          this.searchForm.get('clientCategories').setValidators([Validators.required])
          this.searchForm.get('clientCategories').updateValueAndValidity();
        },
        default: () => {
          this.searchForm.get('includeAgencyBilling').patchValue(false);
          this.searchForm.get('includeAgencyBilling').disable();
          this.searchForm.get('includeQtyWiseBilling').patchValue(false);
          this.searchForm.get('includeQtyWiseBilling').disable();
          this.searchForm.get('clientCategories').clearValidators();
          this.searchForm.get('clientCategories').updateValueAndValidity();
          this.isPrivate = false;
          this.searchForm.controls.clientCategories.reset();
        }
      };

      const action = actions[event] || actions.default;
      action();

      this.searchForm.get('clientId').enable();
      this.filteredClientList = this.clientList.filter(r => r.clientTypeId == event);
      this.filteredClientList.unshift({ client: 'All', id: -1 });
      this.searchForm.get('debtorId').reset();
      this.searchForm.get('customFlags').reset();
    } else {
      this.filteredClientList = [];
      this.searchForm.get('clientId').disable();
    }
  }

  getTranslation(labelType): string {
    switch (labelType) {
      case this.submitButtonLabel:
        return this.debtorType === DebtorBillingType.Generation ? 'App.Dashboard.Roster.DebtorBillingExport.Generate' :
          this.debtorType === DebtorBillingType.Export ? 'App.Dashboard.Roster.DebtorBillingExport.Export' : '';
      case this.agencyLabel:
        return this.debtorType === DebtorBillingType.Generation ? 'App.Dashboard.Roster.DebtorBillingExport.GenerateAgency' :
          this.debtorType === DebtorBillingType.Export ? 'App.Dashboard.Roster.DebtorBillingExport.ExportAgency' : '';
      case this.qtyWiseBillingLabel:
        return this.debtorType === DebtorBillingType.Generation ? 'App.Dashboard.Roster.DebtorBillingExport.GenerateQtyWiseBilling' :
          this.debtorType === DebtorBillingType.Export ? 'App.Dashboard.Roster.DebtorBillingExport.ExportQtyWiseBilling' : '';
      default:
        return '';
    }
  }

  handleFilterClientType(value) {
    this.clientTypes = this.allClientTypes.filter(
      (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
    );
  }

  handleFilterCategoryType(value) {
    this.clientCategories = this.allClientCategories.filter(
      (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
    );
  }

  public handleChangeClientCategory(event){
    this.searchForm.get('clientId').reset();
    if(event == -1 || !event){
      this.filteredClientList = this.clientList.filter(r => r.clientTypeId == ClientTypes.private);
    } else {
      this.filteredClientList = this.clientList.filter(elm => elm?.clientTypeCategoryId == event)
    }
    if(!this.filteredClientList.some(val => val.id === -1)) {
      this.filteredClientList.unshift({ client: 'All', id: -1 });
    }
  }
  
  resetClientField() {
    if (this.searchForm.get('subsidiaries').value.length === 0) {
      this.searchForm.get('clientId').reset();
    }
  }
}
