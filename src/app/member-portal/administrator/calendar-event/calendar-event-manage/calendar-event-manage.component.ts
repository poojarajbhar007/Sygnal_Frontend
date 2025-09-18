import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { ActivatedRoute, Router } from '@angular/router';
import { parseDate } from '@progress/kendo-angular-intl';
import { finalize } from 'rxjs/operators';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import * as _lodash from 'lodash';
import moment from 'moment';
import { DateAdapter } from '@angular/material/core';
import { DateFormat, Constants } from '../../../../../shared/constants/constant';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../../../../../shared/components/confirmation-dialog/confirmation-dialog.component';


@Component({
    selector: 'app-calendar-event-manage',
    templateUrl: './calendar-event-manage.component.html',
    styleUrls: ['./calendar-event-manage.component.scss']
})
export class CalendarEventManageComponent implements OnInit {

    public calendarEventForm: UntypedFormGroup;
    private formControlNames = ['base', 'name', 'calendarEventTypeId', 'description', 'startDate', 'endDate', 'isActive', 'stateId'];
    calendarEventTypes: LookupDetails[];
    public calendarEventId: number = 0;
    startDate: Date;
    currentcalendarEvent: any = {};
    isEditView = false;
    public statesList: any[];
    public postcodeList: any[];
    public filteredPostcodeList: any[];
    public dateConstants = Constants;

    private languageFileObject: any;
    suburbs = [];
    allSuburbs = [];
    selectedSuburbs = [];
    isSuburbsAllSelected = false;
    defaultEventType = {
        name: "---------- Select Event Type ----------",
        value: null
    };
    defaultState = {
        name: "---------- Select State ----------",
        value: null
    };
    defaultPostalCode = {
        name: "---------- Select Zip/Postal Code ----------",
        value: null
    };

    constructor(private _dataService: DataService,
        private route: ActivatedRoute,
        private router: Router,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private formHandlerService: FormHandlerService,
        private dateAdapter: DateAdapter<Date>,
        private confirmationDialog: MatDialog,
        private _dialogRef: MatDialogRef<CalendarEventManageComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFileObject = this.configService.languageFileObject;
        this.dateAdapter.setLocale(DateFormat);
    }

    ngOnInit(): void {

        this.initializeFormControls();
        this.calendarEventId = this.data.id != null ? this.data.id : 0 ;
        this.startDate = parseDate(moment(this.data.startDate).toDate());
        if (this.startDate) {
            const endDate = new Date(this.startDate);
            this.calendarEventForm.get('startDate').patchValue(this.startDate);
            this.calendarEventForm.get('endDate').patchValue(endDate);
        }

        this.getReferenceData();

        if (this.calendarEventId && this.calendarEventId > 0) {
            this.editView(true);
            this.getCalendarEvent();
        }
    }

    private initializeFormControls() {

        this.calendarEventForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName == 'isActive')
                this.calendarEventForm.addControl(controlName, new UntypedFormControl(true));
            else
                this.calendarEventForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
        }, this);

        this.calendarEventForm.get('base').patchValue("1");


        this.enableControlls(this.calendarEventId && this.calendarEventId > 0 ? false : true);

    }

    getReferenceData() {
        const referenceData = this.data.referenceData;
        if (referenceData && referenceData !== null) {
            const refCalendarEventTypes = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CALENDER_EVENT_TYPES }) as IReferenceData[], 'name');
            const refStates = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.STATES }) as IReferenceData[], 'name');
            this.calendarEventTypes = refCalendarEventTypes;
            this.statesList = refStates;

        }
    }

    changeBase(suburbId = null) {

        if (this.calendarEventForm.get('base').value == 2) {
            this.calendarEventForm.addControl('suburbId', new UntypedFormControl({ value: '' }, [Validators.required]));
            this.calendarEventForm.addControl('zipCode', new UntypedFormControl({ value: '' }));

            if (this.calendarEventId>0) {
                this.calendarEventForm.get('suburbId').disable();
                this.calendarEventForm.get('zipCode').disable();
            }

            this.getSuburbsByStateId(suburbId);
            this.getPostCodesByStateId();
        }
        else {
            this.calendarEventForm.removeControl('suburbId');
            this.calendarEventForm.removeControl('zipCode');
        }
    }

    changeState(){

        this.getSuburbsByStateId();
        this.getPostCodesByStateId();
    }

    getSuburbsByStateId(suburbId = null) {

        this.calendarEventForm.get('zipCode').reset();
        this.calendarEventForm.get('zipCode').updateValueAndValidity();
        this.calendarEventForm.get('zipCode').markAsUntouched();

        const stateId = this.calendarEventForm.get('stateId').value;
        this.calendarEventForm.get('suburbId').reset();
        this.calendarEventForm.get('suburbId').updateValueAndValidity();
        this.calendarEventForm.get('suburbId').markAsUntouched();
        this.isSuburbsAllSelected=false;

        this.suburbs = [];

        if (stateId > 0) {
            this.blockUIService.startBlockUILoader();
            const endpointUrl: string = this.configService.restServerURL + this.configService.referenceData;
            this._dataService.getAllByGetWithJson<any>(endpointUrl, [{ TypeId: ReferenceDataTypes.SUBURB, FilterId: stateId }])
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.allSuburbs = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.SUBURB }) as IReferenceData[], 'name');
                            this.suburbs = this.allSuburbs;
                            if (suburbId !== null) {
                                this.calendarEventForm.get('suburbId').patchValue(suburbId);
                                if (!this.isEditView) {
                                    this.calendarEventForm.get('suburbId').disable();
                                    this.calendarEventForm.get('zipCode').disable();
                                }
                            }
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
    }

    getPostCodesByStateId(suburbId = null) {

        const stateId = this.calendarEventForm.get('stateId').value;       

        if (stateId > 0) {
            this.blockUIService.startBlockUILoader();

            const url = this.configService.stateController + this.configService.getPostcodesByState;
            const params: any = { stateId: stateId };

            this._dataService.getAllByGet<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.postcodeList = _.sortBy(_.where(data.returnObject) as IReferenceData[], 'name');
                            this.filteredPostcodeList=this.postcodeList;

                            if(this.calendarEventId>0 ){                            
                                this.calendarEventForm.get('zipCode').patchValue(this.currentcalendarEvent.postCode != null? this.currentcalendarEvent.postCode : '');
                            }
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
    }

    getSuburbsByPostCode(suburbId = null) {
        this.isSuburbsAllSelected=false;
        const stateId = this.calendarEventForm.get('stateId').value;
        const postcode = this.calendarEventForm.get('zipCode').value;

        this.calendarEventForm.get('suburbId').reset();
        this.calendarEventForm.get('suburbId').updateValueAndValidity();
        this.calendarEventForm.get('suburbId').markAsUntouched();

        if (stateId > 0 && postcode!='') {
            this.blockUIService.startBlockUILoader();

            const url = this.configService.stateController + this.configService.getSuburbsByPostCode;
            const params: any = { stateId: stateId, postCode: postcode };


            this._dataService.getAllByGet<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.allSuburbs = _.sortBy(_.where(data.returnObject) as IReferenceData[], 'name');
                            this.suburbs = this.allSuburbs;
                            if (suburbId !== null) {
                                this.calendarEventForm.get('suburbId').patchValue(suburbId);
                                
                            }
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }

        if(postcode==''){

            this.getSuburbsByStateId();
        }
    }
    handleFilterSuburb(value) {
        this.suburbs = this.allSuburbs.filter((s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1);
    }

    handleFilterPostcodes(value) {
        this.filteredPostcodeList = this.postcodeList.filter((s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1);
    }

    getCalendarEvent() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.calendarEventController + this.configService.getCalendarEvent;
        const params = { 'id': this.calendarEventId };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) { this.bindData(data.returnObject); }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

    bindData(data) {
        data.base = data.base.toString();
        if (data.suburbId !== null) { data.suburbId = data.suburbId.toString(); }
        this.currentcalendarEvent = data;

        this.calendarEventForm.patchValue({
            base: this.currentcalendarEvent.base,
            name: this.currentcalendarEvent.name,
            calendarEventTypeId: (this.currentcalendarEvent.calendarEventTypeId).toString(),
            description: this.currentcalendarEvent.description,
            startDate: new Date(moment(this.currentcalendarEvent.startDate).format()),
            endDate: new Date(moment(this.currentcalendarEvent.endDate).format()),
            isActive: this.currentcalendarEvent.isActive,
            stateId: (this.currentcalendarEvent.stateId).toString()
        });

        this.changeBase(data.suburbId);
    }

    startDateChange(date) {
        this.calendarEventForm.get('endDate').patchValue(date);
    }

    showConfirmation(isCanCreateHoliday: boolean = false){
        const modelObject = {
            message: this.calendarEventId && this.calendarEventId > 0 ? 
                this.languageFileObject.default.App.Dashboard.Settings.Calendar.ConfirmationDialog.MessageEdit :
                (isCanCreateHoliday ? this.languageFileObject.default.App.Dashboard.Settings.Calendar.ConfirmationDialog.MessageCreateFirst : 
                this.languageFileObject.default.App.Dashboard.Settings.Calendar.ConfirmationDialog.MessageCreateFirst + ' ' + this.languageFileObject.default.App.Dashboard.Settings.Calendar.ConfirmationDialog.MessageCreateSecond),
            buttonOne: this.languageFileObject.default.App.Dashboard.Settings.Calendar.ConfirmationDialog.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.Settings.Calendar.ConfirmationDialog.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: '500px', panelClass: 'hcc-cd' });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.save(); } });
    }
    
    saveCalendarEvent() {
        this.formHandlerService.formValidation(this.calendarEventForm);
        if (this.calendarEventForm.valid) { 
            this.calendarEventForm.get('base').value == 2 ? 
                this.checkEventsAlreadyCreated() : this.showConfirmation();
        } else {
            this.notificationService.error("Invalid Form Values");
        }
    }

    save() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.calendarEventController;
        const formValues: any = this.calendarEventForm.getRawValue();
        const calendarEvent: any = JSON.parse(JSON.stringify(this.currentcalendarEvent));

        calendarEvent.name = formValues.name;
        calendarEvent.description = formValues.description;
        calendarEvent.calendarEventTypeId = Number(formValues.calendarEventTypeId);
        calendarEvent.isActive = formValues.isActive;
        calendarEvent.stateId = Number(formValues.stateId);
        calendarEvent.startDateString = new Date(formValues.startDate).toDateString();
        calendarEvent.endDateString = new Date(formValues.endDate).toDateString();
        calendarEvent.startDate = (moment(formValues.startDate).startOf('day')).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
        calendarEvent.endDate = (moment(formValues.endDate).startOf('day')).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
        calendarEvent.base = formValues.base;
        calendarEvent.suburbIds = formValues.suburbId ? formValues.suburbId : null;

        if (formValues.base == 2) { 
            calendarEvent.postCode=this.calendarEventForm.get('zipCode').value;
        }  

        if (this.calendarEventId > 0 && this.calendarEventForm.get('base').value == 2) {
            calendarEvent.suburbIds = [Number(this.calendarEventForm.get('suburbId').value)];
        }

        this._dataService.getAllByPost<any>(actionUrl, calendarEvent)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if(this.calendarEventId > 0){
                            this.notificationService.sucess({customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: ""});
                        }else{
                            this.notificationService.sucess(null);
                        }                        
                        this._dialogRef.close({confirm: true});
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

    checkEventsAlreadyCreated() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.calendarEventController + 'IsCanCreateHoliday';
        const formValues = this.calendarEventForm.getRawValue();

        if (this.calendarEventId > 0 && this.calendarEventForm.get('base').value == 2) {

            formValues.suburbId = [Number(this.calendarEventForm.get('suburbId').value)];

        }

        this._dataService.getAllByPost<any>(actionUrl, formValues)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null && !data.isError) {
                    this.showConfirmation(data?.returnObject);
                }
                else { this.notificationService.error(null); }
            }, error => { this.notificationService.error(null); });
    }

    editView(setEditView: boolean) {
        this.isEditView = setEditView;
        this.enableControlls(setEditView);
    }

    enableControlls(isEnable: boolean) {

        isEnable ? this.calendarEventForm.enable() : this.calendarEventForm.disable();
        this.calendarEventForm.get('endDate').disable();
        if (this.calendarEventId > 0) {
            this.calendarEventForm.get('base').disable();
            this.calendarEventForm.get('calendarEventTypeId').disable();
            this.calendarEventForm.get('startDate').disable();
            this.calendarEventForm.get('stateId').disable();

            if (this.calendarEventForm.get('base').value == 2) {
                this.calendarEventForm.get('suburbId').disable();
                this.calendarEventForm.get('zipCode').disable();
            }
        }
    }

    navigateToPreviousStage() {

        if (this.isEditView) {
            this.editView(false);
        }
        else {
            this.router.navigate(['./dashboard/settings/calendar']);
        }
    }

    public toggleSuburbSelection(event): void {
        this.isSuburbsAllSelected = event.target.checked;
        if (event.target.checked) {
            const selectAll = this.suburbs.map(a => a.value);
            this.calendarEventForm.get('suburbId').setValue(selectAll);
        }
        else {
            this.isSuburbsAllSelected = false;
            this.calendarEventForm.get('suburbId').setValue(null);
        }
    }

    suburbValueChange(value: any) {

        this.isSuburbsAllSelected = value.length != this.allSuburbs.length ? false : true;

    }

    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }

}
