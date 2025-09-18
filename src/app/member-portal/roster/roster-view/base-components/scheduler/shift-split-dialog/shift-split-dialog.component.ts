import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as _ from 'underscore';
import { DataService } from '../../../../../../../shared/services/global/data.service';
import { PaginationConfigService } from '../../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';
import * as _lodash from 'lodash';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { FormHandlerService } from '../../../../../../../shared/services/global/form-handler.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import moment from 'moment';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { Constants } from '../../../../../../../shared/constants/constant'

@Component({
    selector: 'shift-split-dialog',
    templateUrl: './shift-split-dialog.component.html',
    styleUrls: ['./shift-split-dialog.component.scss']
})

export class ShiftSplitDialogComponent implements OnInit {

    private languageFile: any;
    onAdd = new EventEmitter();
    public shiftSplitFormGroup: UntypedFormGroup;
    public rosterStart: any;
    public rosterFinish: any;
    public shiftTypeId: number;
    public eventScheduleClientId: number;
    public debtor: string;
    public debtorId: number;
    public agreementPaymentMethodId: number;
    public agreementPaymentMethod: string;
    public clientId: number;
    public baseRate: number;
    public unit: any;
    public itemNumber: string;
    public itemDescription: string;
    public gridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    public splitShiftDetails: any[] = [];
    public formGroup: UntypedFormGroup;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    editColumnIndex: Number;

    constructor(private blockUIService: UILoaderService, public dialogRef: MatDialogRef<ShiftSplitDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any,
        private configs: Configuration, private _dataService: DataService, public formBuilder: UntypedFormBuilder, private formHandlerService: FormHandlerService,
        private paginationService: PaginationConfigService, private notificationService: NotificationHandlerService
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this.paginationService.state);
    }

    ngOnInit(): void {
        this.shiftSplitFormGroup = this.formBuilder.group({
            'numberOfSplits': ['', Validators.required],
        })
        this.formGridData();
    }

    formGridData() {
        if (this.splitShiftDetails && this.splitShiftDetails.length > 0) {
            this.gridData = process(this.splitShiftDetails, this.state);
            this.shiftSplitFormGroup.get('numberOfSplits').patchValue(this.splitShiftDetails.length);
        }
    }

    getShiftSplitTimeSlots() {
        const noOfSplits: number = this.shiftSplitFormGroup.get('numberOfSplits').value;
        let finish = moment(this.rosterFinish);
        let start = moment(this.rosterStart);
        let duration: number = moment.duration(finish.diff(start)).asHours();
        const intervalLength = duration / noOfSplits;
        let shiftSplits: any[] = [];
        let splitStartDate = _lodash.cloneDeep(start);
        for (let i = 1; i <= noOfSplits; i++) {
            let shiftStart = _lodash.cloneDeep(start);
            let intervalStartDate = shiftStart.add(i * intervalLength, 'hours');
            shiftSplits.push({
                rosterStart: _lodash.cloneDeep(splitStartDate),
                rosterFinish: _lodash.cloneDeep(intervalStartDate),
                quantity: moment.duration(intervalStartDate.diff(splitStartDate)).asHours(),
                shiftTypeId: this.shiftTypeId,
                clientId: this.clientId,
                eventScheduleClientId: this.eventScheduleClientId,
                userId: this.clientId,
                baseRate: this.baseRate,
                itemNumber: this.itemNumber,
                itemDescription: this.itemDescription
            });
            splitStartDate = _lodash.cloneDeep(intervalStartDate);
        }
        return shiftSplits;
    }

    private getTimeSlotBreakdown() {
        this.splitShiftDetails = _lodash.cloneDeep(this.getShiftSplitTimeSlots());
        this.gridData = process(this.splitShiftDetails, this.state);
    }

    public splitShift() {
        this.formHandlerService.formValidation(this.shiftSplitFormGroup);
        if (this.shiftSplitFormGroup.valid) {
            this.splitShiftDetails = [];
            this.getTimeSlotBreakdown();
        }
    }

    public removeSplitTimeSlot(data: any) {
        this.splitShiftDetails = _.reject(this.splitShiftDetails, function (s) {
            return s.rosterFinish === data.rosterFinish && s.rosterStart === data.rosterStart;
        });
        this.gridData = process(this.splitShiftDetails, this.state);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.splitShiftDetails, this.state);
    }

    createFormGroup(dataItem) {
        let start = moment(dataItem.rosterStart).parseZone().format(Constants.DATE_TIME_FMT_SHIFT_SPLIT);
        let startDate = new Date(start);

        let end = moment(dataItem.rosterFinish).parseZone().format(Constants.DATE_TIME_FMT_SHIFT_SPLIT);
        let endDate = new Date(end);

        this.formGroup = new UntypedFormGroup({
            rosterStart: new UntypedFormControl(startDate),
            rosterFinish: new UntypedFormControl(endDate)
        });

        return this.formGroup;
    }

    public cellClickHandler({ sender, rowIndex, columnIndex, dataItem, isEdited }): void {
        this.editColumnIndex = columnIndex;
        if (!isEdited) {
            dataItem.billingAmount = dataItem.baseRate * dataItem.quantity;
            sender.editCell(rowIndex, columnIndex, this.createFormGroup(dataItem));
        }
    }

    public cellCloseHandler(args: any) {
        const { rowIndex, formGroup, dataItem } = args;
        if (!formGroup.valid) {
            // prevent closing the edited cell if there are invalid values.
            args.preventDefault();
        } else if (formGroup.dirty && !(rowIndex == 0 && this.editColumnIndex == 0) && !(rowIndex == this.splitShiftDetails.length - 1 && this.editColumnIndex == 1)) {
            let start = moment(formGroup.value['rosterStart']).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) + '+00:00';
            let end = moment(formGroup.value['rosterFinish']).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) + '+00:00';

            if (new Date(start)>=new Date(this.rosterStart) && new Date(start)<new Date(this.rosterFinish) && new Date(end)<=new Date(this.rosterFinish) && new Date(end)>new Date(this.rosterStart)) {
                formGroup.value['rosterStart'] = start;
                formGroup.value['rosterFinish'] = end;
                this.ammendDateTimes(this.editColumnIndex == 0 ? rowIndex - 1 : rowIndex + 1, this.editColumnIndex == 0 ? start : end, !(this.editColumnIndex == 0));
                //sets quantity upon update of shift dates
                const diffStart = moment(_lodash.cloneDeep(start));
                const diffEnd = moment(_lodash.cloneDeep(end));
                let duration = moment.duration(diffEnd.diff(diffStart));
                let formattedDurationInHours = Math.floor(duration.hours());
                let formattedDurationInMinutes = duration.get("minutes");
                let totalDuration = formattedDurationInHours + (formattedDurationInMinutes / 60);
                dataItem.quantity = totalDuration;

                //updates billing amount upon update of shift dates
                if (dataItem['baseRate'] != null) {
                    dataItem.billingAmount = dataItem.quantity * (dataItem.baseRate || 0);
                }

                this.assignValues(dataItem, formGroup.value);
            }
        }

        this.formGroup = null;
    }

    ammendDateTimes(index: number, date: any, isEnd: boolean) {
        if (index >= 0 && index <= this.splitShiftDetails.length - 1) {
            if (isEnd) {
                this.splitShiftDetails[index].rosterStart = date;
            } else {
                this.splitShiftDetails[index].rosterFinish = date;
            }
            const diffStart = moment(_lodash.cloneDeep(this.splitShiftDetails[index].rosterStart));
            const diffEnd = moment(_lodash.cloneDeep(this.splitShiftDetails[index].rosterFinish));
            let duration = moment.duration(diffEnd.diff(diffStart));
            let formattedDurationInHours = Math.floor(duration.hours());

            let formattedDurationInMinutes = duration.get("minutes");
            let totalDuration = formattedDurationInHours + (formattedDurationInMinutes / 60);
            this.splitShiftDetails[index].quantity = totalDuration;

            //updates billing amount upon update of shift dates
            if (this.splitShiftDetails[index].baseRate != null) {
                this.splitShiftDetails[index].billingAmount = this.splitShiftDetails[index].quantity * (this.splitShiftDetails[index].baseRate || 0);
            }
        }
    }

    public assignValues(target: any, source: any): void {
        Object.assign(target, source);
    }

    public addSpliShifts() {
        //if (this.splitShiftDetails && this.splitShiftDetails.length > 0) {
        const isValid = this.isSplitShiftsValid();
        if (isValid) {
            this.splitShiftDetails.forEach(val => {
                if (this.debtor && this.debtorId) {
                    val.debtor = this.debtor ? this.debtor : null;
                    val.debtorId = this.debtorId ? this.debtorId : null;
                }
                if (this.agreementPaymentMethodId) {
                    val.agreementPaymentMethodId = this.agreementPaymentMethodId;
                    val.agreementPaymentMethod = this.agreementPaymentMethod;
                }
            });
            this.onAdd.emit(_lodash.cloneDeep(this.splitShiftDetails));
            this.dialogRef.close({ event: 'Cancel' });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShiftSplitDialog.InvalidShiftSplitErrorMsg);
        }
        //}
        //else {
        //    this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ShiftSplitDialog.ShiftSplitAddErrorMsg);
        //}
    }

    private isSplitShiftsValid(): boolean {
        let isValid = true;

        if (this.splitShiftDetails && this.splitShiftDetails.length > 0) {
            var sortedSplits = _.sortBy(this.splitShiftDetails, function (split) {
                return split.rosterStart;
            });

            var ms1 = moment(sortedSplits[0].rosterStart).isSame(moment(this.rosterStart));
            var ms2 = moment(sortedSplits[sortedSplits.length - 1].rosterFinish).isSame(moment(this.rosterFinish));

            if (!ms1 || !ms2) {
                return isValid = false;
            }

            let i: any = 1;
            let previousShiftFinish = sortedSplits[0].rosterFinish;
            while (i < this.splitShiftDetails.length) {

                let shiftStart = sortedSplits[i].rosterStart;

                var ms3 = moment(previousShiftFinish).isSame(moment(shiftStart));
                if (!ms3) {
                    return isValid = false;
                }

                previousShiftFinish = sortedSplits[i].rosterFinish;
                i++;
            }
        }

        return isValid;
    }

}