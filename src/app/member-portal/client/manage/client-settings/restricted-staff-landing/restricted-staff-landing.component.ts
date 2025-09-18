import { Component, Input, OnInit } from '@angular/core';
import { AddStaffDialogComponent } from "../add-staff-dialog/add-staff-dialog.component";
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { MatDialog } from '@angular/material/dialog';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmationDialogComponent } from "../../../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import * as _lodash from 'lodash';
import { Subject, Subscription } from 'rxjs';

@Component({
    selector: 'app-restricted-staff-landing',
    templateUrl: './restricted-staff-landing.component.html',
    styleUrls: ['./restricted-staff-landing.component.scss']
})
export class RestrictedStaffLandingComponent implements OnInit {
    @Input() clientData: any;
    public languageFile: any;
    public clientId: number;
    public gridData: GridDataResult;
    public model: any = {};
    public state: State;
    public paginationConfig: PagerSettings;
    public servicesFormGroup: FormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public defaultStaffImage: string = '../../../../../../assets/images/default-staff-profile.svg';

    constructor(
        private _dataService: DataService,
        private route: ActivatedRoute,
        private favoriteServicesDialogBox: MatDialog,
        public _paginationService: PaginationConfigService,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private notificationService: NotificationHandlerService
    ) { 
        this.clientId = this.route.snapshot.params['id'] != undefined ? parseInt(this.route.snapshot.params['id']) : 0;
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this._paginationService.state);
    }

    ngOnInit(): void {
        this.state.filter.filters = [];
        this.state.filter.logic = null;
        this.getRestrictedStaff();
    }

    openDialogAddStaff() {
        const dialogRef = this.favoriteServicesDialogBox.open(AddStaffDialogComponent, {
            width: "48%",
            height: "100%",
            data: {
                clientId: this.clientId,
                clientSubsidiaryId: this.clientData.assignedSubsidiaryId
            },
            panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
            position: { right: "0", top: "0" },
        });
    
        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if(result) {
                this.saveRestrictStaff(result);
            }
        });
      }
    
    deleteStaffRecord(id){
        const dialogRef = this.favoriteServicesDialogBox.open(ConfirmationDialogComponent, {
            data: {
            message: this.languageFile.App.Dashboard.ClientManage.Settings.RemoveStaffMessage,
            buttonOne: "Confirm",
            buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result) {
                this.restrictStaffRemoval(id);
            }
        });
    }

    dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getRestrictedStaff();
    }

    getRestrictedStaff(){
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.getRestrictedStaff;
        const params: any = {
            clientId: this.clientId,
            ...this.state
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    this.gridData = { data: data.returnObject.data, total: data.returnObject.total };
                }
                else {
                    this.notificationService.error(data.messages[0].description);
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

    restrictStaffRemoval(id){
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.restrictStaffRemoval;
        const params: any = [id];

        this._dataService.delete<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.DeletedMessage, title: "" });
                    this.getRestrictedStaff();
                }
                else {
                    this.notificationService.error(data.messages[0].description);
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

    saveRestrictStaff(staffs){
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.restrictStaff;
        const params: any = {
            employeeId: staffs.map(val => val.id),
            clientId: this.clientId
        };

        this._dataService.add<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    this.notificationService.sucess();
                    this.getRestrictedStaff();
                }
                else {
                    this.notificationService.error(data.messages[0].description);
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
