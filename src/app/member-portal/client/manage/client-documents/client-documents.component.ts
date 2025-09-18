import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import moment from 'moment';
import { NgxPermissionsService } from 'ngx-permissions';
import { debounceTime, distinctUntilChanged, finalize, Subject, Subscription } from 'rxjs';
import { FormListViewComponent } from 'src/app/member-portal/components/form-list-view/form-list-view.component';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { Constants, FormCategoryType, GlobalFilters } from 'src/shared/constants/constant';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';

@Component({
  selector: 'app-client-documents',
  standalone: true,
  imports: [GenericSharedModule, SharedPipeModule],
  templateUrl: './client-documents.component.html',
  styleUrl: './client-documents.component.scss'
})
export class ClientDocumentsComponent {

  public isOpened: boolean = false;
  public gridData: GridDataResult;
  public isFilterApplied: boolean = false;
  public state: State;
  public paginationConfig: PagerSettings;
  public filterForm: UntypedFormGroup;
  @ViewChild('searchField') searchField: ElementRef;
  public globalSearchPlaceholder = '';
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public isClientManageAllowed: boolean = false;
  public isClientAddAllowed: boolean = false;
  public languageFile: any;
  public filterValue: any;
  @Input() clientId: number;
  @Input() clientData: any;

  public defaultStatusType = {
    name: '------ Select Status Type -------',
    value: null
  };
  isLoading = false;
  public formStatus;

  constructor(private storageService: StorageHandlerService, private router: Router,
    public _paginationService: PaginationConfigService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private configs: Configuration,
    private dataService: DataService, private dialog: MatDialog, private route: ActivatedRoute, private permissionsService: NgxPermissionsService
  ) {
    this.state = _paginationService.state;
    this.paginationConfig = _paginationService.paginationConfig;
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientDocument.join(', ');
    this.languageFile = configs.languageFileObject;
  }

  ngOnInit(): void {
    this.isClientManageAllowed = this.permissionsService.getPermission(PermissionList.ManageDocument) ? true : false;
    this.isClientAddAllowed = this.permissionsService.getPermission(PermissionList.AddDocument) ? true : false;
    this.getReferenceData();
    this.initializeFormControls();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(800),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    this.getDocumentsDetails();
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  public initializeFormControls() {
    this.filterForm = new UntypedFormGroup({
      status: new UntypedFormControl(null),
      formName: new UntypedFormControl(null),
      createdUser: new UntypedFormControl(null)
    });
  }

  openRosterViewByResource(id) {
    this.storageService.removeLocalStorage('is1stTimeComeFromRAppro');
    const url = this.router.createUrlTree(['./dashboard/roster/roster-view-by-resource'], { queryParams: { id: id } }).toString();
    window.open(url, '_blank');
  }

  public applyFilter() {
    let filters = [];
    this.isOpened = false;
    this.searchField.nativeElement.value = '';
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    if (this.filterForm.controls.formName.value) {
      filters.push({ field: 'formName', value: this.filterForm.controls.formName.value, operator: "contains" })
    }
    if (this.filterForm.controls.createdUser.value) {
      filters.push({ field: 'createdUser', value: this.filterForm.controls.createdUser.value, operator: "contains" })
    }
    if (this.filterForm.controls.status.value) {
      filters.push({ field: 'status', value: this.filterForm.controls.status.value, operator: "contains" })
    }

    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    this.getDocumentsDetails();
    if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
      this.isFilterApplied = true;
    } else {
      this.isFilterApplied = false;
    }
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.state.filter.filters.map(f => (f['field'] === "updatedDate" ? f['operator'] = "eq" : f['operator'] = f['operator']));
    this.getDocumentsDetails();
  }

  public resetFilter() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterForm.reset();
    this.state.filter.filters = [];
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.isOpened = false;
    this.getDocumentsDetails();
  }

  public getDocumentsDetails() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.clientController + this.configs.clientDocumentFormList;
    let sortOrder: string | undefined;
    let orderByColumnName: string | undefined;

    if (this.state.sort && this.state.sort.length > 0 && this.state.sort[0]?.dir && this.state.sort[0]?.field) {
      sortOrder = this.state.sort[0].dir;
      orderByColumnName = this.state.sort[0].field;
    }

    const payload = {
      take: this.state?.take || 0,
      skip: this.state?.skip || 0,
      orderByColumnName: orderByColumnName || null,
      sortOrder: sortOrder || null,
      clientId: this.clientId,
      filterValue: this.filterValue,
      formName: this.filterForm.controls.formName.value || null,
      headerStatus: this.filterForm.controls.status.value || null,
      createdUser: this.filterForm.controls.createdUser.value || null
    };

    this.dataService.getAllByPost<any>(url, payload)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            if (data.returnObject.clientDocumentDetails) {
              data.returnObject.clientDocumentDetails.forEach(x => {
                x.updatedDate = moment.utc(x.updatedDate)
                  .local()
                  .format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
              });
              this.gridData = { data: data.returnObject.clientDocumentDetails, total: data.returnObject.totalCount }
            } else {
              this.gridData = { data: [], total: 0 };
            }
          }
          else {
            this.notificationService.error(null);
          }
        }
        else {
          this.notificationService.error(null);
        }
      })
  }

  public searchFilter(event) {
    this.searchSubject.next(event);
  }

  openPrimaryFormAddDialog() {

    const dialogRef = this.dialog.open(FormListViewComponent, {
      width: '48%',
      height: '100%',
      panelClass: 'custom-dialog-wrapper',
      position: { right: '0', top: '0' }
    });
    dialogRef.componentInstance.formCategoryId = FormCategoryType.ClientDocument;
    dialogRef.disableClose = true;
    dialogRef.afterClosed().subscribe(result => {
      if (result !== undefined) {
        if (result.id > 0) {

          this.navigateToDocumentCreate(Number(result.id));
        }
      }

    });
  }

  navigateToDocumentCreate(id?: number) {
    if (id) {
      this.router.navigate(['..//client-document-create', this, this.clientId, id, 0, 0], { relativeTo: this.route });
    }
  }

  navigateToLink(event: any, isEdit: boolean, dataItem) {
    const columnField = event?.column?.field || '';

    if (columnField !== 'actions' || isEdit) {
      if (dataItem.isRestrictedRole) {
        const modelObject = {
          title: "Reminder",
          message: this.languageFile.default.App.Dashboard.ClientManage.ClientDocuments.ReminderMsg,
          buttonOne: "Okay"
        }
        this.dialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "350px", panelClass: "restriction-popup" });

      }
      else {
        this.router.navigate(
          ['../client-document-create', this, this.clientId, dataItem.formHeaderId, dataItem.clientDocumentId, dataItem.answerId],
          { relativeTo: this.route }
        );
      }
    }
  }

  public retire(id: any) {
    if (this.isClientManageAllowed) {
      const url = this.configs.clientController + this.configs.retireClientDocumentDetails + "?clientDocumentHeaderId=" + id;
      this.dataService.getAllByPost<any>(url, null)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.getDocumentsDetails();
              var deleteMsg = { customDisplayMsg: this.languageFile.default.App.Dashboard.ClientManage.ClientDocuments.RetiredMessage, title: this.languageFile.default.Shared.ToastrMessages.Title.info };
              this.notificationService.sucess(deleteMsg);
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

  showConfirmationDialog(id: any) {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      data: {
        message: this.languageFile.default.App.Dashboard.ClientManage.ClientDocuments.RetireConfirmationMsg,
        buttonOne: "Confirm",
        buttonTwo: "Cancel"
      },
    });

    dialogRef.afterClosed().toPromise().then((result) => {
      if (result === true) {
        this.retire(id);
      }
    });
  }

  public invokeGlobalSearch(event) {
    this.filterValue = event;
    this.getDocumentsDetails();
  }

  getReferenceData() {
    var documentRefData = this.route.snapshot.data['referenceData']['returnObject'];
    if (documentRefData && documentRefData !== null) {
      this.formStatus = _.sortBy(_.where(documentRefData, { typeId: ReferenceDataTypes.DOCUMENT_HEADER_STATUS }) as IReferenceData[], 'name');
    }
  }
}  