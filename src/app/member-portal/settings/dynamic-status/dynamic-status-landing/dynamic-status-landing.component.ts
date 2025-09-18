import { ActivatedRoute, Router } from "@angular/router";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { DataService } from "../../../../../shared/services/global/data.service";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { FormHandlerService } from "../../../../../shared/services/global/form-handler.service";
import { UILoaderService } from "../../../../../shared/services/global/ui-loader.service";
import { OnInit, Component, Inject } from "@angular/core";
import {
  PagerSettings,
  GridDataResult,
  DataStateChangeEvent,
} from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import { NgxPermissionsService } from "ngx-permissions";
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
import { PermissionList } from "../../../../../shared/models/PermissionList.model";
import { finalize } from "rxjs/operators";
import * as _ from "underscore";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef
} from "@angular/material/dialog";
import { StatusDeleteDialogComponent } from "./status-delete-dialog/status-delete-dialog.component";
import { ConfirmationDialogComponent } from "../../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import { StatusType } from "../../../../../shared/constants/constant";
import { ClientTypeCreateComponent } from "../../client-type/client-type-create/client-type-create.component";
import { DynamicStatusCreateComponent } from "../dynamic-status-create/dynamic-status-create.component";
import { StatusSequenceSortComponent } from "../dynamic-status-create/status-sequence-sort/status-sequence-sort.component";
import { UserGroupLandingComponent } from "../user-groups/user-groups-landing/user-groups-landing.component";

@Component({
  selector: "dynamic-status-landing",
  templateUrl: "./dynamic-status-landing.component.html",
})
export class DynamicStatusLandingComponent implements OnInit {
  public gridData: GridDataResult;
  public state: State = {
    skip: 0,
    take: 10,
  };
  public paginationConfig: PagerSettings;
  public employeeStatusList: any[] = [];
  public isEmployeeStatusCreateAllowed: boolean = false;
  public isDynamicStatusDeleteAllowed: boolean = false;
  public statusTypes: any[] = [
    { name: "Active", isRetired: false },
    { name: "Retired", isRetired: true },
  ];
  public statusTypeId: number;
  public statusTypeName: string;
    formHeaderId: any;
    formHeaderAnswersId: any;

  constructor(
    private route: ActivatedRoute,
    private _dataService: DataService,
    private configs: Configuration,
    private blockUIService: UILoaderService,
    private notificationService: NotificationHandlerService,
    private router: Router,
    private formHandlerService: FormHandlerService,
    private permissionsService: NgxPermissionsService,
    private paginationService: PaginationConfigService,
    private statusDialog: MatDialog,
    private dialog: MatDialog, 
    private _dialogRef: MatDialogRef<DynamicStatusLandingComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.paginationConfig = this.paginationService.updatePagination();
  }

  ngOnInit(): void {
    this.isEmployeeStatusCreateAllowed = this.permissionsService.getPermission(
      PermissionList.DynamicStatusCreate
    )
      ? true
      : false;
    this.isDynamicStatusDeleteAllowed = this.permissionsService.getPermission(
      PermissionList.DynamicStatusDelete
    )
      ? true
      : false;

    this.statusTypeId = this.data.statusTypeId;

    this.loadEmployeeStatusDetails();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.gridData = process(this.employeeStatusList, this.state);
  }

  loadEmployeeStatusDetails() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.dynamicStatusController + "GetDynamicStatusList";

    var params: any = { statusTypeId: this.statusTypeId };
    this._dataService
      .getAllByGet<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              //Bind grid data
              const response = data.returnObject;
              if (!_.isEmpty(response)) {
                this.employeeStatusList = response.statusList;
                this.statusTypeName = response.statusTypeName;
                this.gridData = process(this.employeeStatusList, this.state);
              }
            } else {
              this.notificationService.error(data.messages[0].description);
            }
          }
        },
        (error) => () => {
          console.log("error");
          this.notificationService.error(null);
        }
      );
  }

  navigateToUserGroups() {
    const dialogRef = this.dialog.open(UserGroupLandingComponent, {
      data: {
          title: "Create Client",
          formHeaderId: this.formHeaderId,
          formHeaderAnswersId: this.formHeaderAnswersId,
          statusTypeId: this.statusTypeId,
          submitCallback: (result) => this.postUpdateAction(result)
      },
      width: '48%',
      height: '100%',
      panelClass: 'custom-dialog-wrapper',
      position: { right: '0', top: '0' }
  });
  }
  manageStatusSequence() {
    this.router.navigate([
      "./dashboard/settings/dynamic-status/update-sequence",
      { statusTypeId: this.statusTypeId },
    ]);
  }

  navigateToLink(id?: any) {
    if (id)
      this.router.navigate([
        "./dashboard/settings/dynamic-status/add",
        { employeeStatusId: id, statusTypeId: this.statusTypeId },
      ]);
    else
      this.router.navigate([
        "./dashboard/settings/dynamic-status/add",
        { statusTypeId: this.statusTypeId },
      ]);
  }

  navigateBack() {
    this.router.navigate(["./dashboard/settings/dynamic-status"]);
  }

  openStatusDeleteConfirmationDialog(statusId: number) {
    let modelObject = {
      message: "Are you sure you want to delete this Status?",
      buttonOne: "Yes",
      buttonTwo: "No",
    };
    const dialogRef = this.statusDialog.open(ConfirmationDialogComponent, {
      data: modelObject,
      disableClose: true,
      width: '48%',
      height: '100%',
      position: { right: '0', top: '0' },
      panelClass: ['hcc-cd', 'side-popup'],
    });
    dialogRef
      .afterClosed()
      .toPromise()
      .then((res) => {
        if (res) {
          this.showDeleteStatus(statusId);
        }
      });
  }

  showDeleteStatus(statusId: number) {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.dynamicStatusController + "IsStatusSafeToDelete";
    var params: any = {
      statusId: statusId,
      statusTypeId: this.statusTypeId,
    };

    this._dataService
      .getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              var response = data.returnObject;
              if (!_.isEmpty(response)) {
                this.deleteStatus(statusId, response);
              }
            } else {
              this.notificationService.error(data.messages[0].description);
            }
          }
        },
        (error) => () => {
          console.log("error");
          this.notificationService.error(null);
        }
      );
  }

  deleteStatus(statusId: number, data: any) {
    const dialogRef = this.statusDialog.open(StatusDeleteDialogComponent);
    dialogRef.componentInstance.statusToBeDeleted = statusId;
    dialogRef.componentInstance.statusTypeId = this.statusTypeId;
    dialogRef.componentInstance.isRecordsAssociated = data.isRecordsAssociated;
    dialogRef.componentInstance.isStatusAssociatedWithToBeDeletedStatus =
      data.isStatusAssociatedWithToBeDeletedStatus;

    dialogRef.afterClosed().subscribe((result) => {
      if (result !== undefined) {
        this.employeeStatusList = _.without(
          this.employeeStatusList,
          _.findWhere(this.employeeStatusList, {
            employeeStatusId: result.data,
          })
        );
        this.gridData = process(this.employeeStatusList, this.state);
      }
    });
  }

  openDialogCreateDynamicStatus(): void {
    const dialogRef = this.dialog.open(DynamicStatusCreateComponent, {
        data: {
            title: "Create Client",
            formHeaderId: this.formHeaderId,
            formHeaderAnswersId: this.formHeaderAnswersId,
            statusTypeId: this.statusTypeId,
            submitCallback: (result) => this.postUpdateAction(result)
        },
        width: '48%',
        height: '100%',
        panelClass: ['custom-dialog-wrapper', 'side-popup'],
        position: { right: '0', top: '0' }
    });

    dialogRef.afterClosed().subscribe((result) => {
    
        this.loadEmployeeStatusDetails();
     
  });
}

openDialogCreateStatusSequence(): void {
  const dialogRef = this.dialog.open(StatusSequenceSortComponent, {
      data: {
          title: "Create Client",
          formHeaderId: this.formHeaderId,
          formHeaderAnswersId: this.formHeaderAnswersId,
          statusTypeId: this.statusTypeId,
          submitCallback: (result) => this.postUpdateAction(result)
      },
      width: '48%',
      height: '100%',
      panelClass: 'custom-dialog-wrapper',
      position: { right: '0', top: '0' }
  });
}
    postUpdateAction(result: any) {
        throw new Error("Method not implemented.");
    }
}
