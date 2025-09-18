import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
    selector: 'app-default-dashboard',
    templateUrl: './default-dashboard.component.html',
    styleUrls: ['./default-dashboard.component.scss']
})
export class DefaultDashboardComponent implements OnInit {

    employeeWidget: any = {};
    employeeGrid: number = 1;
    pendingSignatureCount = 0;
    pendingImageApprovalCount = 0;
    public isLoading: boolean;

    constructor(private router: Router, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService) {
    }

    ngOnInit(): void {
        this.getEmployeeWidget();
        this.getPendingSignatureCount();
        this.getPendingImageApprovalsCount();
    }

    getEmployeeWidget() {
        this.isLoading = true;

        const actionUrl = this.configService.dashboardController + this.configService.getEmployeeWidget;
        const params: any = {
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.employeeWidget = data.returnObject;
                        if (data.returnObject.employeeRfiFormHeaders) {
                            data.returnObject.employeeRfiFormHeaders.forEach(function (item) {
                                item.url = '../employee/manage';
                                item.params = {id: data.returnObject.employeeId,showItemView: true,tab: 2 };
                            });
                        }
                        if (data.returnObject.employeeItems) {
                            data.returnObject.employeeItems.forEach(function (item) {
                                item.url = '../employee/manage';
                                item.params = { currentEmployeeItemId: item.id, id: data.returnObject.employeeId, showItemView: true, tab: 1 }; //tab = 1 Employee Items tab
                            });
                        }
                        if (data.returnObject.employeeItemsHr) {
                            data.returnObject.employeeItemsHr.forEach(function (item) {
                                item.url = '../employee/manage';
                                item.params = { currentEmployeeItemId: item.id, id: data.returnObject.employeeId, showItemView: true, tab: 1 }; //tab = 1 Employee Items tab
                            });
                        }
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

    getPendingSignatureCount() {
        this.isLoading = true;
        const actionUrl = this.configService.dashboardController + 'GetPendingSigntureCount';
        const params: any = {};
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => { if (data !== null && !data.isError) { this.pendingSignatureCount = Number(data.returnObject); } }, error => { this.notificationService.error(null); });
    }

    getPendingImageApprovalsCount() {
        this.isLoading = true;
        const actionUrl = this.configService.dashboardController + 'GetPendingImageApprovalsCount';
        const params: any = {};
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => { if (data !== null && !data.isError) { this.pendingImageApprovalCount = Number(data.returnObject); } }, error => { this.notificationService.error(null); });
    }


    navigateSignatureLanding() {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['./dashboard/form-builder-signature'])
        );
        window.open(url, '_blank');
    }

    navigateImageApprovalLanding() {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['./dashboard/administrator/profile-image-approvals'])
        );
        window.open(url, '_blank');
    }

}
