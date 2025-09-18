import { Component, OnInit, EventEmitter, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { Configuration } from 'src/shared/utilities/configuration';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subject, Subscription } from "rxjs";
import { State } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { ClientTypes, GlobalFilters } from 'src/shared/constants/constant';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { DataService } from 'src/shared/services/global/data.service';
import * as _lodash from 'lodash';
import * as _ from 'underscore';

@Component({
    selector: 'app-add-staff-dialog',
    templateUrl: './add-staff-dialog.component.html',
    styleUrls: ['./add-staff-dialog.component.scss']
})
export class AddStaffDialogComponent implements OnInit {

    public gridData: GridDataResult = { data: [], total: 0 };
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public staffs: any[] = [];
    public selectedStaffs: any[] = [];
    public priceListUrl: string;
    public clientTypes = ClientTypes;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    private languageFile: any;
    public globalSearchPlaceholder = '';

    public onAdd = new EventEmitter();

    constructor(public dialogRef: MatDialogRef<AddStaffDialogComponent>, public dialog: MatDialog,
        public notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
        private configs: Configuration, public paginationService: PaginationConfigService, 
        private _dataService: DataService, @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.AddStaffDialog.join(', ');
    }

    ngOnInit(): void {
        this.state.filter.filters = [];
        this.state.filter.logic = null;
        this.getStaffAvailableForRestriction();
        this.searchSubscription = this.searchSubject
        .pipe(
            debounceTime(500),
            distinctUntilChanged()
        )
        .subscribe((event) => (
            this.invokeGlobalSearch(event)
        ));
    }

    getStaffAvailableForRestriction() {
        this.blockUIService.startBlockUILoader()
        const url = this.configs.clientSettingController + this.configs.getStaffAvailableForRestriction;
        var params: any = { clientId: this.data.clientId,clientSubsidiaryId : this.data.clientSubsidiaryId, ...this.state };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            data.returnObject.data.forEach( val => {
                                if(this.selectedStaffs.findIndex( item => item.id === val.id) > -1) {
                                    val.isSelected = true;
                                } else {
                                    val.isSelected = false;
                                }
                            });

                            this.gridData = {data: data.returnObject?.data ? data.returnObject.data : [], total: data.returnObject.total}
                        }
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    selectLineItem(event, lineItem: any): void {
        const index = this.selectedStaffs.findIndex( val => val.id === lineItem.id);
        if(event.target.checked && index === -1) {
            lineItem.isSelected = true;
            this.selectedStaffs.push(lineItem);
        } else if(!event.target.checked && index > -1) {
            this.selectedStaffs.splice(index, 1);
        }
    }

    closeDialog() { this.dialogRef.close({ event: 'Cancel' }); }

    addRestrictedStaff(): void {
        if (this.selectedStaffs && this.selectedStaffs.length > 0) {
            this.onAdd.emit(this.selectedStaffs);
            this.dialogRef.close({ event: 'Cancel' });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.UserSelectionErroMsg);
        }
    }

    openConfirmationDialog() {
        const model = this.gridData.data.filter(a => a.isSelected === true);
        if (this.selectedStaffs.length > 0) {
            const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                data: {
                    message: this.languageFile.default.App.Dashboard.ClientManage.Settings.UpdateStaffMessage,
                    buttonOne: "Confirm",
                    buttonTwo: "Cancel"
                },
            });

            dialogRef.afterClosed().toPromise().then((result) => {
                if (result) {
                    this.addRestrictedStaff();
                }
            });
        } else {
            this.notificationService.warning({ customDisplayMsg: this.languageFile.default.App.Dashboard.ClientManage.ClientDebtor.Dialog.ValidationMsg, title: this.languageFile.default.Shared.ToastrMessages.Title.Warning });
        }
    }

    searchTextChanged(value: string) {
        this.searchSubject.next(value);
    }

    invokeGlobalSearch(value : string) {
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (value && value.length > 0) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "name",
                    value: value,
                    operator: "contains"
                }
            ];
        }
        this.getStaffAvailableForRestriction();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getStaffAvailableForRestriction();
    }
}
