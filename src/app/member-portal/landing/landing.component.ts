import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import * as _ from 'underscore';

@Component({
    selector: 'app-dashboard-landing',
    templateUrl: './landing.component.html',
    styleUrls: ['./landing.component.scss']
})
export class DashBoardLandingComponent implements OnInit {

    public readonly defaultDashboardType = 'HR'
    public readonly franchiseeDashboardType = 'Franchisee'
    public readonly executiveDashboardType = 'Executive'
    public hasFranchiseDashboardPermission = false;
    public hasExecutiveDashboardPermission = false;
    public hasHRDashboardPermission = false;
    public userName: string;
    public companyName: string;
    public selectedDashBoardType = this.defaultDashboardType;
    public subsidiaryList = [];
    public selectedSubsidiaryType = "";

    constructor(private loggedInUserDetails: StorageUserDetailsHandlerService, private route: ActivatedRoute, private permissionsService: NgxPermissionsService) {
    }

    ngOnInit(): void {
        //get ref data
        this.getReferenceData();
        this.userName = this.loggedInUserDetails.getLoggedInDisplayName();
        this.companyName = this.loggedInUserDetails.getLoggedInCompanyName();
        this.permissionsService.hasPermission(PermissionList.ExecutiveDashboard).then((success) => {
            this.hasExecutiveDashboardPermission = success;
            if (success) {
                this.selectedDashBoardType = this.executiveDashboardType;
            }
        });
        this.permissionsService.hasPermission(PermissionList.FranchiseeDashboard).then((success) => {
            this.hasFranchiseDashboardPermission = success;
            if (success) {
                this.selectedDashBoardType = this.franchiseeDashboardType;
            }
        });
        this.permissionsService.hasPermission(PermissionList.DashboardView).then((success) => {
            this.hasHRDashboardPermission = success;
        });
    }

    getReferenceData() {
        var referenceData = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[];
        if (referenceData && referenceData !== null) {
            this.subsidiaryList = referenceData as IReferenceData[];
            if (this.subsidiaryList.length > 0) {
                this.subsidiaryList.sort((a, b) => {
                    return a.name.toLowerCase() >= b.name.toLowerCase() ? 1 : -1
                });
                this.selectedSubsidiaryType = this.subsidiaryList[0]['value'];
            }
        }
    }

    getDashBoardTitle(): string {
        switch (this.selectedDashBoardType) {
            case this.defaultDashboardType:
                return 'App.Dashboard.HRDashboard';
            case this.executiveDashboardType:
                return 'App.Dashboard.ExecutiveDashboard';
            case this.franchiseeDashboardType:
                return 'App.Dashboard.FranchiseeDashboard';
            default:
                return '';
        }
    }

}
