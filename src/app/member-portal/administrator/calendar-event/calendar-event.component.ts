import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DateChangeEvent, EditMode, EventClickEvent, EventStyleArgs, RemoveEvent, SchedulerComponent, SchedulerEvent, SlotClickEvent } from '@progress/kendo-angular-scheduler';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { ConfirmationDialogComponent } from "../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import * as _ from 'underscore';
import { MatDialog } from '@angular/material/dialog';
import moment from 'moment';
import { Constants } from 'src/shared/constants/constant';
import { CalendarEventManageComponent } from './calendar-event-manage/calendar-event-manage.component';

@Component({
    selector: 'app-calendar-event',
    templateUrl: './calendar-event.component.html',
    styleUrls: ['./calendar-event.component.scss']
})
export class CalendarEventComponent implements OnInit {

    calenderEvents: any = [];

    public selectedDate: Date = new Date();
    public events: SchedulerEvent[];
    public calenderViewFormGroup: UntypedFormGroup;

    public statesList: any[] = [{'name': 'All', 'value': '0'}];
    public eventStartDate: any;
    public eventEndDate: any;
    private languageFile: any;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public refernceData: any;

    constructor(private router: Router,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public formBuilder: UntypedFormBuilder,
        private cd: ChangeDetectorRef,
        private route: ActivatedRoute,
        private dialog: MatDialog,
    ) {
        this.languageFile = configService.languageFileObject;

    }

    ngOnInit(): void {
        
        this.setFormControls();
        this.getReferenceData();

    }

    setFormControls() {

        this.calenderViewFormGroup = new UntypedFormGroup({});
        this.calenderViewFormGroup.addControl('stateId', new UntypedFormControl());

    }
    public navigateToLink(id?: number) {
        this.router.navigate(['./dashboard/settings/calendar/manage', { id: id }]);

    }

    navigateToPreviousStage() {
        this.router.navigate(['./dashboard/landing']);
    }

    parseAdjust = (eventDate: string): Date => {
        const date = new Date(eventDate);
        date.setFullYear(date.getFullYear());
        return date;
    };

    public slotDblClickHandler({ sender, start, end, isAllDay }: SlotClickEvent): void {
        this.closeEditor(sender);
        this.openDialogCreateCalanderEvent({ id: 0, startDate: moment(start).format(Constants.DATE_FMT_MONTH_DAY_YEAR) });
    }

    public eventDblClickHandler({ sender, event }: EventClickEvent): void {
        this.closeEditor(sender);
        this.openDialogCreateCalanderEvent({ id: event.id });
    }

    public removeHandler({ sender, dataItem }: RemoveEvent): void {
        let modelObject = {
            message: this.languageFile.default.App.Dashboard.Settings.Calendar.UserConfirmationOnEventDeletion.Message,
            isEntryDeletion: true,
            buttonOne: this.languageFile.default.App.Dashboard.Settings.Calendar.UserConfirmationOnEventDeletion.Yes,
            buttonTwo: this.languageFile.default.App.Dashboard.Settings.Calendar.UserConfirmationOnEventDeletion.No,
        };
        const dialogRef = this.dialog.open(
            ConfirmationDialogComponent,
            {
                data: modelObject,
                disableClose: true,
                width: "500px",
                panelClass: "hcc-cd",
            }
        );
        dialogRef
            .afterClosed()
            .toPromise()
            .then((res) => {
                if (res) {                    
                    this.removeCalendarEvent(dataItem.id);   
                }
            });

    }

    private closeEditor(scheduler: SchedulerComponent): void {
        scheduler.closeEvent();

        // this.formGroup = undefined;
    }

    getCalendarEvents(startDate, endDate, stateId?) {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.calendarEventController + this.configService.getCalendarEvents;
        const state = this.calenderViewFormGroup.get('stateId').value;
        const params: any = {

            startDate: startDate,
            endDate: endDate,
            stateId: stateId ? stateId : (state? Number(state?.value): 0)

        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.calenderEvents = data.returnObject;
                        this.mapCalenderEvents();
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

    removeCalendarEvent(id) {

        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.calendarEventController + this.configService.removeEvent;
        const params: any = id;
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        // this.getCalendarEvents();
                        this.getCalendarEvents(this.eventStartDate, this.eventEndDate);
                        const msg = {
                            customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.DeleteSuccessMessage,
                            title: this.languageFile.default.Shared.ToastrMessages.Title.Success,
                        };
                        this.notificationService.sucess(msg);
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

    mapCalenderEvents() {

        const sampleData = this.calenderEvents.map(dataItem => (
            <SchedulerEvent>{
                id: dataItem.id,
                start: this.parseAdjust(dataItem.startDate),
                end: this.parseAdjust(dataItem.endDate),
                endTimezone: null,
                isAllDay: true,
                title: dataItem.displayName,
                description: dataItem.description,
                recurrenceRule: null,
                recurrenceId: null,
                recurrenceException: null,
                startTimezone: null,
                roomId: dataItem.RoomID,
                ownerID: dataItem.OwnerID,
                color: dataItem.colorCode

            }
        ));
        this.events = sampleData;
    }

    getEventStyles = (args: EventStyleArgs) => {
        return { backgroundColor: args.event.dataItem.color };
    }

    public onDateChange(args: DateChangeEvent): void {
        this.eventStartDate = args.dateRange.start;
        this.eventEndDate = args.dateRange.end;    
        this.getCalendarEvents(args.dateRange.start, args.dateRange.end);
        this.cd.detectChanges();
    }

    getReferenceData() {
        this.refernceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (this.refernceData && this.refernceData !== null) {
            this.statesList = this.statesList.concat(_.sortBy(_.where(this.refernceData, { typeId: ReferenceDataTypes.STATES }) as IReferenceData[], 'name'));
        }
        this.calenderViewFormGroup.get('stateId').setValue(this.statesList.filter(x => x.name == "All")[0]);
    }

    searchEventsByState(event?) {    
        const data = event?.value ?  Number(event.value) : null;
        this.getCalendarEvents(this.eventStartDate, this.eventEndDate, data);
    }

    openDialogCreateCalanderEvent(data): void {        
        const dialogRef = this.dialog.open(CalendarEventManageComponent, {
            data: {
                referenceData: this.refernceData,
                id: data.id,
                startDate: data.startDate
            },
            width: '48%',
            height: '100%',
            panelClass: 'responsive-dialog',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().subscribe((result) => {
            if(result.confirm) {  
                this.calenderViewFormGroup.get('stateId').setValue(this.statesList.filter(x => x.name == "All")[0]);              
                this.searchEventsByState();       
            }
        });
    }
}