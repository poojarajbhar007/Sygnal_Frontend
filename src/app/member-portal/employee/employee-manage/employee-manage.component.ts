import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { STEPPER_GLOBAL_OPTIONS } from '@angular/cdk/stepper';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Employee } from './models/employee';
import { OverviewComponent } from './overview/overview.component';
import { Location } from '@angular/common';
import { TabPosition, TabStripScrollButtonsVisibility, TabStripScrollableSettings } from "@progress/kendo-angular-layout";
import { ReferenceDataTypes, IReferenceData } from 'src/shared/models/reference-data.model';
import * as _ from 'underscore';

@Component({
    selector: 'app-employee-manage',
    templateUrl: './employee-manage.component.html',
    styleUrls: ['./employee-manage.component.scss'],
    providers: [{
        provide: STEPPER_GLOBAL_OPTIONS, useValue: { showError: true }
    }]
})
export class EmployeeManageComponent implements OnInit {

    public employeeProfileSteps: Array<{ name: string, code: string, active: boolean, index: number }> = [
        { name: "Overview", code: "overview", active: true, index: 1 },
        { name: "Items", code: "items", active: false, index: 2 },
    ];
    employeeId: number;
    public selectedStep: string = this.employeeProfileSteps[0].code;
    public currentEmployee: Employee = new Employee();
    public scroll = true;
    public position: TabPosition = "top";
    public tabPositions = ["top", "bottom", "left", "right"];
    public employeeRefData: any;
    public countryData: any[] = [];

    firstFormGroup: UntypedFormGroup;
    secondFormGroup: UntypedFormGroup;
    overviewTabError: any;
    rfiTabError: boolean = false;
    selectedTab: number = 0;
    filterStatus: string | undefined; 
    @ViewChild('overview') overviewCmp: OverviewComponent;
    isRateValueChanged: boolean = false;
    public tabIndex = 0;
    public employmentTypeId:number;
    public leaveType : any;
    public teamMemberTypeId:number;
    constructor(private _dataService: DataService,
        private route: ActivatedRoute,
        private router: Router,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private _formBuilder: UntypedFormBuilder,
        private location: Location) {
            this.employeeRefData = this.route.snapshot.data['referenceData']['returnObject'];
            this.tabIndex = this.route.snapshot.params['tab'] === undefined ? 0 : parseInt(this.route.snapshot.params['tab']);
        }

    ngOnInit(): void {
        this.getReferenceData();
        this.route.params.subscribe(params => {
            this.employeeId = typeof params['id'] == "number" ? params['id'] : parseInt(params['id']);
            this.selectedTab = typeof params['tab'] == "number" ? params['tab'] : parseInt(params['tab']);
            this.filterStatus = params['status'];
        })
        this.getEmployee();


        this.firstFormGroup = this._formBuilder.group({
            firstCtrl: ['', Validators.required]
        });
        this.secondFormGroup = this._formBuilder.group({
            secondCtrl: ['', Validators.required]
        });
    }

    public getReferenceData() {
        this.countryData = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.COUNTRIES_DATA }) as IReferenceData[];
        this.leaveType = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.EMPLOYEE_LEAVE_TYPES }) as IReferenceData[];
    }

    rateChanged() {
        this.isRateValueChanged = true;
    }

    getEmployee() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.employeeController + this.configService.getEmployee;
        const params: any = {
            "id": this.employeeId
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.currentEmployee = data.returnObject;
                        this.teamMemberTypeId = data.returnObject.workInfo.teamMemberTypeId;
                        this.employmentTypeId = data.returnObject.workInfo.employeeTypeId;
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

    isPageActive(pageName: string) {
        if (pageName == this.selectedStep)
            return true;
        else
            return false;
    }

    displayInfo(item: any) {
        this.selectedStep = item;
    }

    navigateToPreviousStage() {
   
        this.location.back();
    }

    setTabStatus(errObj: { "componentName": string, "errorStatus": boolean }) {
        if (errObj.componentName === "OverviewComponent") {
            this.overviewTabError = errObj.errorStatus;
        }
        if (errObj.componentName === "RfiFormsComponent") {
            this.rfiTabError = errObj.errorStatus;
        }
    }


    public tabs = [
        {
          title: "Status Summary",
          selected: true,
        },
        {
          title: "Overview",
          selected: false,
        },
        {
          title: "Items",
          selected: false,
        },
        {
          title: "RFI Forms",
          selected: false,
        },
        {
          title: "Availability",
          selected: false,
        },
        {
          title: "Timeoff",
          selected: false,
        },
        {
            title: "Employment Mapping",
            selected: false,
        }
          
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

    getTeamMemberTypeId(teamMemberTypeId: number): void {
        this.teamMemberTypeId = teamMemberTypeId;
    }
 

}
