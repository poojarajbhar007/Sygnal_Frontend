import { Component, OnInit } from '@angular/core';
import { GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { MatDialog } from '@angular/material/dialog';
import * as _ from 'underscore';
import { RosterAddAddressComponent } from '../roster-add-address/roster-add-address.component';
import { RosterAddLineItemComponent } from '../roster-add-line-item/roster-add-line-item.component';
import { ShiftSplitDialogComponent } from '../shift-split-dialog/shift-split-dialog.component';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-roster-create-shift',
  templateUrl: './roster-create-shift.component.html',
  styleUrls: ['./roster-create-shift.component.scss']
})
export class RosterCreateShiftComponent implements OnInit {

    public tabIndex: number = 0;
    public selectedClients = [];
    public selectedStaffs = [];
    public gridData: GridDataResult;
    public financialGridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public isNotBillable: boolean = false;
    public isMealBreakDisabled: boolean = true;
    public staffManagersList = [];
    public clientList: any[] = [{name: 'Meagan J Hearns', email: 'meaganjhearns1@gmail.com', status: 'Completed', billing: 'Active with Evening', value: 1 }, {name: 'Maggie Burwell', email: 'maggieburwell2@gmail.com', status: 'Pending', billing: 'Sleepover', value: 2}, 
        {name: 'Donald Wega', email: 'donaldwega3@gmail.com', status: 'Completed', billing: 'Active with Evening', value: 3}];
    public debtorData: any[] = [{ 'name': 'Test User', 'value': '1' }, { 'name': 'Demo User', 'value': '2' }];
    eventSubsidiaries = [{"subsidiaryId":6,"name":"Abc","timeZoneId":"8","timeZoneName":"Tasmania Standard Time","currentUtcOffset":"+10:00","currentUtcOffsetMinutes":600,"id":6,"isActive":false,"createdBy":"c531d942-510e-4fdd-a5c1-3d06a5bd1e30","createdDate":"2021-07-09T11:11:15.1222242","updatedBy":"26ce06a8-bebd-49e7-9831-e4fbf42af986","updatedDate":"2023-03-02T04:21:52.867412"}]
    public defaultDebtor = {
        name: "----- Select Debtor -----",
        value: 0
    };
    public resourceList = [];

    constructor(private blockUIService: UILoaderService, private notificationService: NotificationHandlerService, private _dataService: DataService, 
        public paginationService: PaginationConfigService, private addressDialog: MatDialog, private configs: Configuration) {
        this.state = paginationService.state;
        this.paginationConfig = paginationService.paginationConfig;
    }

    ngOnInit(): void {
        this.getGridData();
        this.getStaffManagersList();
        this.getClientsList();
        this.getResourcesList();
    }

    getGridData() {
        this.gridData = {
            data: [
                {
                    shiftType: 'Active With Evening',
                    rosterStart: '13/03/2023 04:00 PM',
                    rosterFinish: '13/03/2023 08:00 PM'
                },
                {
                    shiftType: 'SleepOver',
                    rosterStart: '13/03/2023 04:00 PM',
                    rosterFinish: '13/03/2023 08:00 PM'
                }
            ],
            total: 2
        };

        this.financialGridData = {
            data: [
                {
                    itemId: '1125',
                    itemDescription: 'Work Rights',
                    debtor: '13/03/2023 08:00 PM',
                    itemRate: '$200'
                }, {
                    itemId: '1225',
                    itemDescription: 'Driver License',
                    debtor: '13/03/2023 08:00 PM',
                    itemRate: '$200'
                }, {
                    itemId: '1433',
                    itemDescription: 'Work Rights',
                    debtor: '13/03/2023 08:00 PM',
                    itemRate: '$200'
                }, {
                    itemId: '1522',
                    itemDescription: 'Driver License',
                    debtor: '13/03/2023 08:00 PM',
                    itemRate: '$200'
                },
            ],
            total: 4
        }
    }

    tabClick(tab) {
        this.tabIndex = tab.index;
        if (this.tabIndex == 1) {
        }
    }

    toggleAddressModal() {
        this.addressDialog.open(RosterAddAddressComponent, {
            data: 'Add New',
            disableClose: true,
            width: '720px',
            height: '450px'
        });
    }

    toggleClientAddressModal() {
        this.addressDialog.open(RosterAddAddressComponent, {
            data: 'Add Existing',
            disableClose: true,
            width: '720px',
            height: '450px'
        });
    }

    toggleLineModal() {
        this.addressDialog.open(RosterAddLineItemComponent, {
            disableClose: true,
            width: '800px',
            height: '450px'
        });
    }

    notBillableToggle(event): void {
        this.isNotBillable = event.checked;
    }

    mealBreakToggle(event): void {
        this.isMealBreakDisabled = !event.checked;
    }

    public openShiftSplitDialog(data: any) {
        const dialogRef = this.addressDialog.open(
            ShiftSplitDialogComponent,
            {
                data: {},
                width: '680px',
                height: '100%',
            }
        );
        // dialogRef.componentInstance.clientId = data.userId;
        // dialogRef.componentInstance.eventScheduleClientId =
        //     data.eventScheduleClientId;
        // dialogRef.componentInstance.rosterStart = data.rosterStart;
        // dialogRef.componentInstance.rosterFinish = data.rosterFinish;
        // dialogRef.componentInstance.shiftTypeId = data.shiftTypeId;
        // dialogRef.componentInstance.splitShiftDetails = _lodash.cloneDeep(
        //     data.splitShiftDetails
        // );
        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
            data.splitShiftDetails = result;
            data.billingAmount = 0;
            data.agreementHeaderPricingDetailId = null;
            data.priceListPriceHeaderDetailId = null;
            data.agedCarePriceDetailId = null;
            data.iCarePriceDetailId = null;
            data.debtorId = null;
            data.agreementPaymentMethodId = null;
            data.itemNumber = "";
            data.itemDescription = "";
            data.lineItemName = "";
            data.isHaveConflict = false;

            // this.bindClientGrid();
        });
    }

    selectClient(value): void {
        if(value && !this.selectedClients.some(val => val.value === value)) {
            let selectedClient = this.clientList.find(data => data.value === value);
            this.selectedClients.push(selectedClient);
        }
    }

    removeClient(value): void {
        if(value) {
            let index = this.selectedClients.findIndex(data => data.value === value);
            if(index > -1) {
                this.selectedClients.splice(index, 1);
            }
        }
    }

    selectStaff(value): void {
        if(value && !this.selectedStaffs.some(val => val.empId === value)) {
            let selectedStaff = this.resourceList.find(data => data.empId === value);
            this.selectedStaffs.push(selectedStaff);
        }
    }

    removeStaff(value): void {
        if(value) {
            let index = this.selectedStaffs.findIndex(data => data.empId === value);
            if(index > -1) {
                this.selectedStaffs.splice(index, 1);
            }
        }
    }

    getStaffManagersList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.getReferenceDetails;
        const params = {referenceType: 2, eventSubsidiaries: this.eventSubsidiaries, clientTypeId: 1};
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.staffManagersList = response;
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                this.notificationService.error(null);
            });
    }

    getClientsList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.getReferenceDetails;
        const params = {referenceType: 1, eventSubsidiaries: this.eventSubsidiaries, clientTypeId: 1};
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            // this.clientList = response;
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                this.notificationService.error(null);
            });
    }

    getResourcesList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.employeeController + this.configs.getRosterAvailableEmployees;
        const params = {"subsidiaryId":11,"startDateTime":"2023-06-26T16:00:00+00:00","endDateTime":"2023-06-27T07:00:00+00:00"};
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.resourceList = response;
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                this.notificationService.error(null);
            });
    }
}
