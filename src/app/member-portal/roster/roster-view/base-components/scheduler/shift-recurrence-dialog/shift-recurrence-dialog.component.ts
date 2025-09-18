import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import moment from 'moment';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Constants } from '../../../../../../../shared/constants/constant'
import { MatRadioChange } from '@angular/material/radio';

@Component({
    selector: 'app-shift-recurrence-dialog',
    templateUrl: './shift-recurrence-dialog.component.html',
    styleUrls: ['./shift-recurrence-dialog.component.scss']
})
export class ShiftRecurrenceDialogComponent implements OnInit {

    public recurrenceFormGroup: UntypedFormGroup;
    public eventId: number;
    public recurrenceData: any;
    public isWeekly: boolean;
    public weekDays: any[];
    public selectedWeekDays: number[];
    public showRecurrenceSelection = false;
    public warningMessage = "";
    private languageFileObject: any;
    public startDate: Date;
    public endDate: Date;
    public shiftRecursMessege = "";
    onRecur = new EventEmitter();
    public isStaturdayOrSunday = false;
    public isOvernightShift = false;
    public minDate = new Date();
    public maxDate = new Date();
    public isEdit = false;
    public errorMsg: string = "";

    constructor(public formBuilder: UntypedFormBuilder,
        private formHandlerService: FormHandlerService,
        private _dataService: DataService,
        private configService: Configuration,
        private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService,
        private dialogRef: MatDialogRef<ShiftRecurrenceDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any) {

        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {
        this.getDays();
        this.initializeFormControls();
        this.checkForWeekendStartEnd();
        this.generateShiftRecursMessege();
        if (this.isEdit) { this.retrieveRecurrenceData(); }
    }

    public retrieveRecurrenceData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.rosterController + 'GetRecurrenceConfigurationByEventId';
        const params: any = { eventId: Number(this.eventId) };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null && !data.isError) { this.bindData(data.returnObject); }
                else { this.notificationService.error(null); }
            }, error => { this.notificationService.error(null); });
    }

    private initializeFormControls() {
        this.recurrenceFormGroup = this.formBuilder.group({
            'recurrenceOption': [{ value: '1', disabled: this.isEdit }, Validators.required],
            'recurrenceFrequency': new UntypedFormControl({ value: '', disabled: this.isEdit }, [Validators.required, Validators.min(1)]),
            'startDate': [{ value: this.startDate, disabled: true }, Validators.required],
            'endDate': [{ value: '', disabled: false }, Validators.required],
            'isRecurrenceSeriesExtension': this.isEdit
        })

        this.minDate = moment(this.startDate).add(1, 'days').toDate();
        this.maxDate = moment(this.startDate).add(1, 'years').toDate();

        this.errorMsg = this.languageFileObject.default.Shared.CommonErrorMessage.InvalidDate;

        this.isWeekly = true;
        this.selectedWeekDays = [];
    }

    bindData(data) {
        this.recurrenceFormGroup.enable();
        data.startDate = new Date(data.startDate);
        data.endDate = new Date(data.endDate);

        if (data.recurrenceOption === 1) {
            this.isWeekly = true;
            this.isStaturdayOrSunday = false;
            data.recurrenceOption = '1';
        }
        else {
            this.isWeekly = false;
            this.isStaturdayOrSunday = true;
            data.recurrenceOption = '2';
        }

        this.recurrenceFormGroup.patchValue(data);
        this.recurrenceFormGroup.disable();
        this.minDate =  this.isEdit ? moment(data.endDate).toDate() : moment(this.minDate).toDate();
        this.maxDate = this.isEdit ? moment(data.endDate).add(1, 'years').toDate() : moment(this.minDate).add(1, 'years').toDate();
        this.errorMsg = this.isEdit ? this.languageFileObject.default.Shared.CommonErrorMessage.InvalidEndDate : this.languageFileObject.default.Shared.CommonErrorMessage.InvalidDate,
        this.recurrenceFormGroup.get('endDate').enable();
        this.selectedWeekDays = data.daysSelection;
        data.daysSelection.forEach(day => { this.setToggleValue(day) });
        this.generateShiftRecursMessege();
    }

    setToggleValue(id: number): boolean { return this.selectedWeekDays.some(item => item === id); }

    checkForWeekendStartEnd() {
        //const weekday = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

        const start = new Date(this.startDate);
        const end = new Date(this.endDate);

        const minutesFromMidnight = moment(end).diff(moment(end).startOf('day'), 'minutes')

        if (start.getDay() == 0 || start.getDay() == 6 || end.getDay() == 0 || (end.getDay() == 6 && minutesFromMidnight > 0))
            this.isStaturdayOrSunday = true;
        else {
            this.isStaturdayOrSunday = false;
            if (this.weekDays !== undefined) {
                if (start.getDate() != end.getDate() && minutesFromMidnight > 0)//Overnight to weekday remove friday
                {
                    this.isOvernightShift = true;
                    this.weekDays.find(x => x.id == 5).isOvernightToWeekend = true;
                }
                else {
                    this.isOvernightShift = false;
                    this.weekDays.find(x => x.id == 5).isOvernightToWeekend = false;
                }
            }
        }
    }

    daySelection(day: number) {
        if (!this.isEdit) {
            this.selectedWeekDays.indexOf(day) === -1 ? this.selectedWeekDays.push(day) : this.selectedWeekDays.splice(this.selectedWeekDays.indexOf(day), 1);
            this.generateShiftRecursMessege();
        }
    }

    generateShiftRecursMessege() {

        let dayNames = "";
        this.shiftRecursMessege = "";

        this.selectedWeekDays.forEach(element => {
            dayNames = dayNames + this.weekDays.find(x => x.id == element).name + (this.selectedWeekDays.indexOf(element) == this.selectedWeekDays.length - 1 ? "" : ", ");
        });

        if (this.isWeekly && !this.isStaturdayOrSunday)
            this.shiftRecursMessege = "every " + dayNames + " from " + moment(new Date(this.recurrenceFormGroup.get('startDate').value)).format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT) + (this.recurrenceFormGroup.get('endDate').value ? (" to " + moment(new Date(this.recurrenceFormGroup.get('endDate').value)).format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT)) : "");
        else if (this.isWeekly && this.isStaturdayOrSunday)
            this.shiftRecursMessege = "every " + moment(this.startDate).format('dddd') + " from " + moment(new Date(this.recurrenceFormGroup.get('startDate').value)).format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT) + (this.recurrenceFormGroup.get('endDate').value ? (" to " + moment(new Date(this.recurrenceFormGroup.get('endDate').value)).format(Constants.DATE_FMT_SHIFT_RECURRENCE_COMPONENT)) : "");
        else
            this.shiftRecursMessege = "on corresponding " + moment(this.startDate).format('dddd') + " of every " + (this.recurrenceFormGroup.get('recurrenceFrequency').value ?? "") + " month/s";
    }

    recurrencePatternChange(event: MatRadioChange) {
        this.isWeekly = event.value == 1;
        this.selectedWeekDays = [];
        this.generateShiftRecursMessege();
    }

    recurEveryChange(event) {
        this.generateShiftRecursMessege();
    }

    addRecurrence() {
        this.formHandlerService.formValidation(this.recurrenceFormGroup);
        if (this.recurrenceFormGroup.valid) {
            this.blockUIService.startBlockUILoader();

            const actionUrl = this.configService.rosterController + "CreateRecurrentShifts";
            const dataToBeSaved: any = this.bindFormData();
            this._dataService.getAllByPost<any>(actionUrl, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            if (response.isShiftsCreatedOnPublicHolidays) {
                                const msg = {
                                    customDisplayMsg: this.languageFileObject.default.App.Dashboard.Roster.RecurrenceCreationMsgIfPublicHoliday,
                                    title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success,
                                };
                                this.notificationService.sucess(msg);
                            } else {
                                this.notificationService.sucess({customDisplayMsg: this.isEdit ? this.languageFileObject.default.Shared.ToastrMessages.Message.UpdateMessage 
                                                                    : this.languageFileObject.default.Shared.ToastrMessages.Message.SuccessMessage, title: ""});
                            }
                            this.onRecur.emit(true);
                            this.dialogRef.close({ event: 'Cancel' });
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
    }

    onChange(data: any, dateType: number) {
        let formData = this.recurrenceFormGroup.getRawValue();
        if (dateType == 1) {
            formData['startDate'] = data;
        }
        else {
            formData['endDate'] = data;
        }
        formData['startDate'] = new Date(formData['startDate']);
        formData['endDate'] = new Date(formData['endDate']);

        this.generateShiftRecursMessege();
    }

    getDays() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.masterDataController + this.configService.getDays;
        const params: any = {};

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.weekDays = data.returnObject.filter(x => !x.isWeekEnd);
                        this.checkForWeekendStartEnd();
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

    bindFormData() {
        let saveObj = {};
        saveObj = this.recurrenceFormGroup.getRawValue();
        saveObj['startDate'] = moment(saveObj['startDate']).utcOffset(0, true).format();
        saveObj['endDate'] = moment(saveObj['endDate']).utcOffset(0, true).format();
        saveObj['daysSelection'] = this.selectedWeekDays;
        saveObj['primaryShiftId'] = this.eventId;
        saveObj['isRecurrenceSeriesExtension'] = this.isEdit ? this.isEdit : false;
        return saveObj;
    }

    setShiftRecursMessage() { this.shiftRecursMessege = ""; }

    recurrenceSelection(selection: number) {
        if (selection == 1) {
            this.warningMessage = this.languageFileObject.default.App.Dashboard.Roster.EventCreateFormLabels.RecurrenceWarning1;
        }
        else if (selection == 2) {
            this.warningMessage = this.languageFileObject.default.App.Dashboard.Roster.EventCreateFormLabels.RecurrenceWarning2;
        }
        else if (selection == 3) {
            this.warningMessage = this.languageFileObject.default.App.Dashboard.Roster.EventCreateFormLabels.RecurrenceWarning3;
        }
        else {
            this.warningMessage = "";
        }
    }

    getNameFromString(name) { return name.substring(0, 2); }
}
