import { ActivatedRoute, Router } from '@angular/router';
import { OnInit, Component, Input, EventEmitter, Output, ViewChild, AfterViewInit } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, UntypedFormBuilder } from '@angular/forms';
import * as _ from 'underscore';
import * as _s from 'underscore.string';
import { finalize, map, startWith } from 'rxjs/operators';
import '@progress/kendo-date-math/tz/regions/Europe';
import '@progress/kendo-date-math/tz/regions/NorthAmerica';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { MatDialog } from '@angular/material/dialog';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { FiltrationCategory, RosterViewTypes } from '../base-components/scheduler/constants';
import { Subject } from 'rxjs';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
// import { RosterViewDownloadDialogComponent } from './roster-view-download-dialog/roster-view-download-dialog.component';
import { RosterCreateShiftComponent } from '../base-components/scheduler/roster-create-shift/roster-create-shift.component';
import { SchedulerBaseComponent } from '../base-components/scheduler/scheduler-base.component';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';

@Component({
    selector: 'roster-view-resource',
    templateUrl: './roster-view-resource.component.html',
    styleUrls: ['./roster-view-resource.component.scss']
})

export class RosterViewByResourceComponent extends FormHandlerService implements AfterViewInit {

    public rosterViewFormGroup: UntypedFormGroup;
    public resourceList: any[] = [];
    public originalResourceList: any[] = [];
    public originalSubsidiryList: any[] = [];
    public originalClientTypeList: any[] = [];
    public subsidiryList: any[] = [];
    public originalClientList: any[] = [];
    public clientList: any[] = [];
    public clientTypeList: any[] = [];
    public filterCriterion: any = { resourceId: [-1], groupingId: [-1], clientId: [-1], subsidiaryId: [-1], clientTypeId: [-1] };
    public filterCriterionExposedData: Subject<any> = new Subject();
    public totalNoOfRecords: Subject<any> = new Subject();
    public rosterViewTypeTrackingProperty: Subject<any> = new Subject();
    public shiftCreateEventTrigger: Subject<any> = new Subject();
    public selectedSubsidiaries: any[] = [];
    public errorEvents: any[] = [];
    public selectedDocumentType: any[] = [];
    public rosterViewTypes: any = RosterViewTypes;
    public rosterViewType: number = RosterViewTypes.RosterByResources;
    public isFilterHeaderPanelExpanded: boolean = false;
    public originalCaseManagersList: any[] = [];
    public caseManagersList: any[] = [];
    isCaseManager:boolean;
    onAdd = new EventEmitter();
    public showDownloadBtn = true;
    @ViewChild(SchedulerBaseComponent) schedulerBase: SchedulerBaseComponent;

    constructor(private route: ActivatedRoute, private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private formHandlerService: FormHandlerService, private formBuilder: UntypedFormBuilder,
        private rosterDialogComponent: MatDialog, private paginationService: PaginationConfigService,
        private notificationService: NotificationHandlerService, private _dataService: DataService,
        private dowloadDialog: MatDialog, private storageService: StorageHandlerService
    ) {
        super()
    }

    public ngOnInit(): void {
        this.rosterViewTypeTrackingProperty.next(this.rosterViewTypes.RosterByResources);
        this.initializeFormControls();
        this.getReferenceData();
    }

    ngAfterViewInit(): void {
        this.route.queryParams.subscribe(params => {
          if (params['id'] &&  !this.storageService.getLocalStorage('is1stTimeComeFromRAppro')) {
            const id = params['id'];
            const event = { id: id };
            this.storageService.setLocalStorage('is1stTimeComeFromRAppro', id);
            this.schedulerBase.openEditPopup(event);
          }
        });
    }

    onRejectedEventScheduleSlideChange(value) {
        value = value.checked;
        if (value) {
            this.rosterViewFormGroup.get('isUnallocatedShifts').disable();
        }
        else {
            const rosterView = this.rosterViewFormGroup.get('rosterViewType').value;
            if (rosterView == RosterViewTypes.RosterByClients) {
                this.rosterViewFormGroup.get('isUnallocatedShifts').enable();
            }
        }
    }

    onUnallocatedEventScheduleSlideChange(value) {
        value = value.checked;
        if (value) {
            this.rosterViewFormGroup.get('resourceId').setValue([-1]);
            this.rosterViewFormGroup.get('resourceId').disable();
            this.rosterViewFormGroup.get('isRejectedShifts').setValue(false);
            this.rosterViewFormGroup.get('isRejectedShifts').disable();
        }
        else {
            this.rosterViewFormGroup.get('resourceId').enable();
            this.rosterViewFormGroup.get('isRejectedShifts').enable();
        }
    }

    initializeFormControls() {
        this.rosterViewFormGroup = this.formBuilder.group({
            resourceId: new UntypedFormControl([-1]),
            clientId: new UntypedFormControl([-1]),
            subsidiaryId: new UntypedFormControl([-1]),
            clientTypeId: new UntypedFormControl([-1]),
            caseManagerId: new UntypedFormControl([-1]),
            errorEventId: new UntypedFormControl(''),
            rosterViewType: new UntypedFormControl(RosterViewTypes.RosterByResources),
            isUnallocatedShifts: new UntypedFormControl({ value: false, disabled: true }),
            isRejectedShifts: new UntypedFormControl(false)
        });
    }

    getReferenceData() {
        var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (referenceData && referenceData !== null) {
            this.errorEvents = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.ERROR_EVENTS }) as IReferenceData[], 'name');
        }
    }

    resourceDisplayFn(value: any) {
        return value && typeof value === 'object' ? value.userName : value;
    }

    subsidiaryDisplayFn(value: any) {
        return value && typeof value === 'object' ? value.name : value;
    }

    getSelectedOption(data: any, optionType: number) {
        if (optionType == 1) {
            this.filterCriterion.groupingId = data.option.value.userId;
        }
        else if (optionType == 2) {
            this.filterCriterion.subsidiaryId = data.option.value.subsidiaryId;
        }
        else {
            this.filterCriterion.clientId = data.option.value.userId;
        }
    }

    formFilterCliteria() {
        let filteredValues = this.rosterViewFormGroup.getRawValue();
        if (filteredValues) {
            let filteredValueGroupinDetails = _.filter(filteredValues['resourceId'], function (option) {
                return option === -1;
            });

            if (filteredValueGroupinDetails && filteredValueGroupinDetails.length > 0) {
                filteredValues['resourceId'] = [];
            }

            let filteredValueClientDetails = _.filter(filteredValues['clientId'], function (option) {
                return option === -1;
            });

            if (filteredValueClientDetails && filteredValueClientDetails.length > 0) {
                filteredValues['clientId'] = [];
            }

            let filteredValueSubsidiaryDetails = _.filter(filteredValues['subsidiaryId'], function (option) {
                return option === -1;
            });

            if (filteredValueSubsidiaryDetails && filteredValueSubsidiaryDetails.length > 0) {
                filteredValues['subsidiaryId'] = [];
            }

            let filteredValueClientTypeDetails = _.filter(filteredValues['clientTypeId'], function (option) {
                return option === -1;
            });

            if (filteredValueClientTypeDetails && filteredValueClientTypeDetails.length > 0) {
                filteredValues['clientTypeId'] = [];
            }

            let filteredValueCaseManagerDetails = _.filter(filteredValues['caseManagerId'], function (option) {
                return option === -1;
            });

            if (filteredValueCaseManagerDetails && filteredValueCaseManagerDetails.length > 0) {
                filteredValues['caseManagerId'] = [];
            }

            if (filteredValues['rosterViewType'] == RosterViewTypes.RosterByClients) {
                filteredValues['groupingId'] = filteredValues['clientId'];
                filteredValues['clientId'] = [];
            }
            else if (filteredValues['rosterViewType'] == RosterViewTypes.RosterByResources) {
                filteredValues['groupingId'] = filteredValues['resourceId'];
                filteredValues['resourceId'] = [];
            }
            else if (filteredValues['rosterViewType'] == RosterViewTypes.RosterBySubsidiaries) {
                filteredValues['groupingId'] = filteredValues['subsidiaryId'];
                filteredValues['subsidiaryId'] = [];
            }
        }
        return filteredValues;
    }

    getFilteredEvents() {
        var filterCriteria = this.formFilterCliteria();
        this.filterCriterionExposedData.next(filterCriteria);
    }

    resetFiltrationParams() {
        this.rosterViewFormGroup.get('resourceId').setValue([-1]);
        this.rosterViewFormGroup.get('subsidiaryId').setValue([-1]);
        this.rosterViewFormGroup.get('clientId').setValue([-1]);
        this.rosterViewFormGroup.get('caseManagerId').setValue([-1]);
        this.rosterViewFormGroup.get('clientTypeId').setValue([-1]);
        this.rosterViewFormGroup.get('errorEventId').setValue('');
        this.rosterViewFormGroup.get('isUnallocatedShifts').setValue(false);
        this.rosterViewFormGroup.get('isRejectedShifts').setValue(false);
        this.filterCriterion = { resourceId: [], groupingId: [], clientId: [], subsidiaryId: [], clientTypeId: [], isUnallocatedShifts: false, isRejectedShifts: false, caseManagerId: [] };

        this.filterCriterionExposedData.next(this.filterCriterion);
    }

    clientChangeEvent(data: any) {
        let rosterGroup = this.rosterViewFormGroup.getRawValue();
    }

    isActiveAndAllChecked(checked: boolean) {
        if(checked) {
            this.clientList = this.originalClientList.filter(val => val?.isActive === true);
            this.resourceList = this.originalResourceList.filter(val => val?.isActive === true);
        } else {
            this.clientList = JSON.parse(JSON.stringify(this.originalClientList));
            this.resourceList = JSON.parse(JSON.stringify(this.originalResourceList));
        }
        
        if(this.clientList?.every(val => val.userId !== -1)) {
            this.clientList.unshift({ userName: FiltrationCategory.all, userId: -1 });
        }
        if(this.resourceList?.every(val => val.userId !== -1)) {
            this.resourceList.unshift({ userName: FiltrationCategory.all, userId: -1 });
        }
    }

    public isChecked = false;

    public get isIndet() {
        return this.subsidiryList.length !== 0 && this.subsidiryList.length !== this.subsidiryList.length;
    }

    public get toggleAllText() {
        return this.isChecked ? 'Deselect All' : 'Select All';
    }

    public isItemSelected(item) {
        return this.rosterViewFormGroup.get('subsidiaryId').value?.some(item => item.subsidiaryId === item);
    }

    public onClick() {
        this.isChecked = !this.isChecked;
    }

    public onValueChange() {
        this.isChecked = this.rosterViewFormGroup.get('subsidiaryId').value.length === this.subsidiryList.length;
    }

    public onRosterViewChange(value) {
        if (value) {
            this.showDownloadBtn = true;
            if (value == RosterViewTypes.RosterByResources) {
                this.rosterViewFormGroup.get('isUnallocatedShifts').setValue(false);
                this.rosterViewFormGroup.get('isUnallocatedShifts').disable();

                this.rosterViewFormGroup.get('resourceId').enable();
                this.rosterViewFormGroup.get('isRejectedShifts').enable();
            }
            if (value == RosterViewTypes.RosterByClients || value == RosterViewTypes.RosterBySubsidiaries) {
                this.rosterViewFormGroup.get('isUnallocatedShifts').enable();
            }
            if (value == RosterViewTypes.RosterBySubsidiaries) {
                this.showDownloadBtn = false;
            }
        }
        var filterCriteria = this.formFilterCliteria();
        this.rosterViewType = value;
        this.rosterViewTypeTrackingProperty.next({ 'rosterViewType': value, 'filterCriteria': filterCriteria });
    }

    onSliderEvent() {
        this.isFilterHeaderPanelExpanded = !this.isFilterHeaderPanelExpanded;
    }

    createShift() {
        // this.shiftCreateEventTrigger.next();
        this.rosterDialogComponent.open(RosterCreateShiftComponent, {
            data: {
                title: "Create Client",
            },
            width: '680px',
            height: '100%',
            disableClose: true,
            position: { right: '0', top: '0' }
        });
    }
}
