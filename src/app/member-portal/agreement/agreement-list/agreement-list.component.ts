import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ReviewStatus } from '../agreement-forms-register/constants';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from "../../../../shared/components/confirmation-dialog/confirmation-dialog.component";

@Component({
    selector: 'app-agreement-list',
    templateUrl: './agreement-list.component.html',
    styleUrls: ['./agreement-list.component.scss']
})
export class AgreementListComponent implements OnInit {

    public gridData: GridDataResult;
    model: any = {};
    public userId: number;
    clientName: string = '';

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;
    readonly reviewStatus: typeof ReviewStatus = ReviewStatus;
    public reviewStatusTypes: any[] = [{ name: 'Pending', reviewStatus: 0 }, { name: 'Review Not Required', reviewStatus: 3 }, { name: 'Reviewed', reviewStatus: 1 }];
    loggedInUser: string;
    private languageFileObject: any;

    constructor(private router: Router,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private storageUser: StorageUserDetailsHandlerService,
        public _paginationService: PaginationConfigService,
        private route: ActivatedRoute,
        private dialogComponent: MatDialog) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.route.params.subscribe(params => { this.userId = params['id']; });
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {
        this.loggedInUser = this.storageUser.getLoggedInUserID();
        this.loadData();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters.map(f => (f['field'] === "createdDate" ? f['operator'] = "eq" : f['operator'] = f['operator']));
        this.gridData = process(this.model, this.state);
    }

    public navigateToLink(id?: number) {
        if (id != null)
            this.router.navigate(['./dashboard/agreement/manage', { id: id, userId: this.userId }]);
        else
            this.router.navigate(['./dashboard/agreement/manage', { userId: this.userId }]);

    }

    navigateToPreviousStage() {
        this.router.navigate(['./dashboard/client']);
    }

    loadData() {
        this.getClient();
        this.getClientAgreements();
    }

    getClientAgreements() {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getClientAgreements;
        const params: any = {
            "userId": this.userId
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.model = data.returnObject;
                        this.model.forEach((d) => {
                            if (d.createdDate) {
                                d.createdDate = new Date(d.createdDate);
                                d.createdDate.setHours(0, 0, 0, 0)
                            }
                        });
                        this.gridData = process(this.model, this.state);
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

    getClient() {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getClient;
        const params: any = {
            "id": this.userId
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientName = data.returnObject.fullName;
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

    removeAgrement(id) {
        const model = { 'id': id };
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.agreementController + 'RemoveAgrementById';
        this._dataService.add<any>(actionUrl, id)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        var deleteMsg = { customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.DeletedMessage, title: this.languageFileObject.default.Shared.ToastrMessages.Title.info };
                        this.notificationService.sucess(deleteMsg);
                        this.getClientAgreements();
                    }
                    else { this.notificationService.error(null); }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    getStatusRemoveConfirmation(id) {
        let modelObject = {
            message: this.languageFileObject.default.App.Dashboard.AgreementList.AgrementArchivedMsg,
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.removeAgrement(id);
            }
        });
    }

}