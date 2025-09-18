import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { GridDataResult } from '@progress/kendo-angular-grid';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { TabPosition, TabStripScrollButtonsVisibility, TabStripScrollableSettings } from "@progress/kendo-angular-layout";
import { ClientOverviewComponent } from './client-overview/client-overview.component';
import { GlobalSharedService } from "src/shared/services/global/global-shared.service";
import { ClientHeaderComponent } from './client-header/client-header.component';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';

@Component({
    selector: 'client-manage',
    templateUrl: './client-manage.component.html',
    styleUrls: ["./client-manage.component.scss"]
})
export class ClientManageComponent implements OnInit {
    @ViewChild('multiselectRole') public multiselect: MultiSelectComponent;
    @ViewChild('multiselectSubsidiary') public multiselectSubsidary: MultiSelectComponent;
    @ViewChild('overviewRef') overviewRef: ClientOverviewComponent;
    @ViewChild('clientHeader') clientHeader: ClientHeaderComponent;
    public clientId: number = 0;
    public tabIndex = 0;
    public debtorTypes = [];

    public gridDataEmployees: GridDataResult;
    public clientType: any;
    clientData: any;
    public isBack:any;

    constructor(private router: Router
        , private route: ActivatedRoute
        , private blockUIService: UILoaderService
        , private configs: Configuration
        , private dataService: DataService
        , private notificationService: NotificationHandlerService
        , private globalSharedService: GlobalSharedService
        , private permissionsService: NgxPermissionsService) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.tabIndex = this.route.snapshot.params['tabIndex'] === undefined ? 0 : parseInt(this.route.snapshot.params['tabIndex']);
        this.isBack = this.route.snapshot.params['isBack'] === undefined ? false : this.route.snapshot.params['isBack'];
        this.debtorTypes = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CUSTOM_FLAGS }) as IReferenceData[];
    }

    ngOnInit(): void {
        if (!this.isBack) {
            const availablePermissions = Object.keys(this.permissionsService.getPermissions());

            const aboveTabsPermissions = [
                PermissionList.ViewAllClient,
                PermissionList.ViewAllInSubsidiaries,
                PermissionList.ViewSpecificClients,
                PermissionList.ViewAsCaseManager,
                PermissionList.DebtorList,
                PermissionList.ManageSelfDebtor,
                PermissionList.ViewExpenses,
                PermissionList.ViewShiftNotes,
                PermissionList.ManageShiftNotes,
                PermissionList.EditClientNote,
                PermissionList.ViewClientLocation,
                PermissionList.ViewClientFile
            ];

            const documentTabPermission = PermissionList.ViewClientDocument;

            const anyAboveTabVisible = aboveTabsPermissions.some(p => availablePermissions.includes(p));
            const documentVisible = availablePermissions.includes(documentTabPermission);

            if (!anyAboveTabVisible && documentVisible) {
                this.tabIndex = 7;
            } else {
                this.tabIndex = 0;
            }
        }
    }

    getClientTypeId(clientTypeId: number): void {
        this.clientType = clientTypeId;
    }
    receivedObject(clientData: any): void {
        this.clientData = clientData;
    }

    public clientEdited(event: boolean){
        this.overviewRef.getTransactions();
    }

    isClientEdited(event: boolean){
        this.clientHeader.getClientDetails();
    }

    public tabs = [
        {
            title: "Overview",
            selected: true,
        },
        {
            title: "Notes",
            selected: false,
        },
        {
            title: "Files",
            selected: false,
        },
        {
            title: "Agreements",
            selected: false,
        },
        {
            title: "Roster",
            selected: false,
        },
        {
            title: "Adjustments",
            selected: false,
        },
        {
            title: "Agreements",
            selected: false,
        },
        {
            title: "Roster",
            selected: false,
        },
        {
            title: "Adjustments",
            selected: false,
        },

    ];


    tabstripWidth = "";

    public modes: Array<TabStripScrollButtonsVisibility> = [
        "auto",
        "hidden",
        "visible",
    ];

    public settings: TabStripScrollableSettings = {
        prevButtonIcon: 'fa fa-arrow-circle-left', // FontAwesome icon
        nextButtonIcon: 'fa fa-arrow-circle-right' // Kendo UI icon
    };

    public scroll = true;

    public position: TabPosition = "top";
    public tabPositions = ["top", "bottom", "left", "right"];

    onSelect(event) {
        if(event.index == 0) {
            this.globalSharedService.triggerScrollTopEvent(true);
        }
    }
}