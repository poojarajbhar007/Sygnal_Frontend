import { Component, OnInit, Input } from '@angular/core';
import { UntypedFormBuilder, UntypedFormArray, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Constants } from 'src/shared/constants/constant';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import moment from 'moment';

@Component({
    selector: 'app-availability',
    templateUrl: './availability.component.html',
    styleUrls: ['./availability.component.scss']
})
export class AvailabilityComponent implements OnInit {

    public availabilityForm: UntypedFormGroup;
    public availableDays: any[] = [];
    public selectedWeekDays: number[] = [];
    public editEnabled: boolean = false;
    
    @Input() employeeId: number;

    get availabilityDaysFormArray() {
        return this.availabilityForm.get('availabilityDays') as UntypedFormArray;
    }

    constructor(
        private fb: UntypedFormBuilder,
        private _dataService: DataService,
        private configService: Configuration,
        private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService,
        public dialog: MatDialog
    ) { }

    ngOnInit(): void {
        this.getEmolyeeAvailability();
        this.initializeFormControls();
    }

    getDays(): void {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.masterDataController + this.configService.getDays;
        const params: any = {};

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.availableDays = data.returnObject.map(x => x);
                        this.addDefaultFormControls();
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

    initializeFormControls(): void {
        this.availabilityForm = this.fb.group({
            availabilityDays: this.fb.array([])
        });
    }

    buildDay(availableDay: any): UntypedFormGroup {
        return this.fb.group({
            dayId: [availableDay.dayId ? availableDay.dayId : availableDay.id],
            day: [availableDay.day ? availableDay.day : availableDay.name],
            startTime: [{value: availableDay.startTime ? new Date("2023, 1, 1," + availableDay.startTime) : new Date(2023, 1, 1, 0, 0, 0), disabled: true}, [Validators.required]],
            endTime: [{value: availableDay.endTime ? new Date("2023, 1, 1," + availableDay.endTime) : new Date(2023, 1, 1, 23, 59, 0), disabled: true}, [Validators.required]],
            isAllDay: [{value: availableDay.dayId ? availableDay.isAllDay : true, disabled: true}],
            isActive: [availableDay.isActive]
        });
    }

    addDefaultFormControls(): void {
        this.clearFormArray();
        this.availableDays.map(availableDay => {
            this.availabilityDaysFormArray.push(this.buildDay(availableDay));
        });
    }

    clearFormArray() {
        while (this.availabilityDaysFormArray.length !== 0) {
            this.availabilityDaysFormArray.removeAt(0)
        }
    }

    openConfirmationDialog(): void {
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: "Are you sure you want to Update the Availability? Resource shifts will be impacted.",
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result && result !== "") {
                this.submitEmployeeAvailability();
            }
        });
    }

    setToggleValue(id: number): boolean { return this.selectedWeekDays.indexOf(id) === -1 ? false : true; }

    getNameFromString(name: string): string { return name.substring(0, 3); }

    setAllDay(event, index: number): void {
        const ctrl = this.availabilityDaysFormArray.controls[index];
        if(event) {
            ctrl.patchValue({
                startTime: new Date(2023, 1, 1, 0, 0, 0),
                endTime: new Date(2023, 1, 1, 23, 59, 0)
            });
            ctrl.get('startTime').disable();
            ctrl.get('endTime').disable();
        } else {
            ctrl.patchValue({
                startTime: null,
                endTime: null
            });
            ctrl.get('startTime').enable();
            ctrl.get('endTime').enable();
        }
    }

    toggleDay(id: number, index: number): void {
        this.setToggleValue(id) ? this.addDay(id, index) : this.removeDay(id, index);
    }

    addDay(id: number, index: number): void {
        this.selectedWeekDays.splice(this.selectedWeekDays.indexOf(id), 1);
        this.availabilityDaysFormArray.controls[index].patchValue({
            startTime: new Date(2023, 1, 1, 0, 0, 0),
            endTime: new Date(2023, 1, 1, 23, 59, 0),
            isActive: true,
            isAllDay: true 
        });
    }

    removeDay(id: number, index: number): void {
        this.selectedWeekDays.push(id);
        this.availabilityDaysFormArray.controls[index].patchValue({
            startTime: new Date(2023, 1, 1, 0, 0, 0),
            endTime: new Date(2023, 1, 1, 23, 59, 0),
            isActive: false,
            isAllDay: false
        });
    }

    isAvailableDaySelected(day: string): boolean {
        return this.availableDays.some(availableDay => availableDay.day === day);
    }

    getEmolyeeAvailability(): void {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.employeeAvailabilityController + this.configService.getEmployeeAvailability;
        const params: any = {
            "employeeId": this.employeeId
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (data.returnObject === null || data.returnObject?.length <= 0) {
                        this.getDays();
                    } 
                    else {
                        this.availableDays = data.returnObject;
                        let result = data.returnObject.filter(availableDay => availableDay.isActive === false);
                        this.selectedWeekDays = result.map(res => res.dayId);
                        this.addDefaultFormControls();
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

    saveEmolyeeAvailability(days): void {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.employeeAvailabilityController + this.configService.saveEmployeeAvailability;
        const params: any = {
            employeeId: this.employeeId,
            employeeAvailablityEntities: days
        };
        this._dataService.add<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.editEnabled = false;
                    } else {
                        this.notificationService.error(data.messages[0].description);
                    }
                } else {
                    this.notificationService.error(null);
                }
            },
            error => {
                this.notificationService.error(null);
            });
    }

    submitEmployeeAvailability(): void {
        let days = [];
        this.availabilityDaysFormArray.controls.map(group => {
            group.get('startTime').markAsTouched();
            group.get('endTime').markAsTouched();
            days.push({
                dayId: group.get("dayId").value,
                day: group.get("day").value,
                startTime: group.get('startTime').value ? moment(new Date(group.get('startTime').value)).format(Constants.TIME_FMT_HOURS_MINUTES_SECONDS) : null,
                endTime: group.get('endTime').value ? moment(new Date(group.get('endTime').value)).format(Constants.TIME_FMT_HOURS_MINUTES_SECONDS) : null,
                isAllDay: group.get("isAllDay").value,
                isActive: group.get("isActive").value
            });
        });
        if (this.availabilityDaysFormArray.valid) {
            this.saveEmolyeeAvailability(days)
        }
    }

    isDayChecked(id: number): boolean {
        let isActive = true;
        if(this.availableDays.length > 0){
            this.availableDays.map(day => {
                if(day.dayId === id){
                    isActive = day.isActive;
                }
            });
        }
        return isActive;
    }

    validateTime(data) {
        if (data.startTime.value && data.endTime.value && (moment(data.startTime.value).format("HH:mm A") >= moment(data.endTime.value).format("HH:mm A"))) {
            return true
        }
    }

    toggleEdit() {
        this.editEnabled = !this.editEnabled;
        if(!this.editEnabled) {
            this.addDefaultFormControls();
        }
    }
}
